import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Crown, Target, Check, GripVertical, Image as ImageIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import { PlayerList } from "./PlayerList";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface Player {
  id: string;
  name: string;
  score: number;
  isHost: boolean;
  isAi: boolean;
}

interface TopicItem {
  id: string;
  name: string;
  image_url?: string | null;
}

interface Props {
  roomId: string;
  currentPlayer: Player | null;
  vipPlayer: Player | null;
  players: Player[];
  currentRound: number;
  isHost: boolean;
}

function SortableItem({ id, name, imageUrl }: { id: string; name: string; imageUrl?: string | null }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className="flex items-center gap-3 p-4 bg-muted rounded-lg border-2 border-transparent hover:border-[hsl(var(--knowsy-purple))] cursor-move"
    >
      <GripVertical className="w-5 h-5 text-muted-foreground shrink-0" />
      {imageUrl ? (
        <img 
          src={imageUrl} 
          alt={name}
          className="w-10 h-10 sm:w-12 sm:h-12 object-cover rounded shrink-0"
        />
      ) : (
        <div className="w-10 h-10 sm:w-12 sm:h-12 bg-muted-foreground/10 rounded flex items-center justify-center shrink-0">
          <ImageIcon className="w-5 h-5 sm:w-6 sm:h-6 text-muted-foreground/40" />
        </div>
      )}
      <span className="font-body flex-1">{name}</span>
    </div>
  );
}

export function GuessingPhase({ roomId, currentPlayer, vipPlayer, players, currentRound, isHost }: Props) {
  const { toast } = useToast();
  
  // Guard against null currentPlayer or vipPlayer
  if (!currentPlayer || !vipPlayer) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-[hsl(var(--knowsy-blue)/.1)] to-[hsl(var(--knowsy-purple)/.1)]">
        <Header />
        <main className="container mx-auto px-4 pt-32 pb-20">
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-muted-foreground">Loading game data...</p>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }
  
  const [vipTopic, setVipTopic] = useState<string>("");
  const [vipItems, setVipItems] = useState<TopicItem[]>([]);
  const [guessedOrder, setGuessedOrder] = useState<TopicItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [playersReady, setPlayersReady] = useState<string[]>([]);
  const [timeRemaining, setTimeRemaining] = useState(60); // 1:00 in seconds

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 200,
        tolerance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const isVIP = currentPlayer.id === vipPlayer.id;

  useEffect(() => {
    loadVIPSelection();
    checkGuessStatus();
    
    const channel = supabase
      .channel(`guesses-${roomId}-${currentRound}-${vipPlayer.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'player_guesses',
          filter: `room_id=eq.${roomId}`
        },
        async (payload) => {
          console.log('New guess inserted:', payload);
          await checkGuessStatus();
          await checkIfAllGuessed();
        }
      )
      .subscribe((status) => {
        console.log('Guess channel status:', status);
      });

    // Add polling as a fallback to check guess status every 2 seconds
    const pollInterval = setInterval(async () => {
      await checkGuessStatus();
      await checkIfAllGuessed();
    }, 2000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(pollInterval);
    };
  }, [roomId, currentRound, vipPlayer.id]);

  // Timer countdown effect (only for non-VIP players)
  useEffect(() => {
    if (hasSubmitted || isVIP) return;

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [hasSubmitted, isVIP]);

  // Separate effect to trigger auto-submit when timer reaches 0
  useEffect(() => {
    if (timeRemaining === 0 && !hasSubmitted && !submitting && !isVIP) {
      console.log('Guessing timer reached 0, triggering auto-submit');
      handleAutoSubmitGuess();
    }
  }, [timeRemaining, hasSubmitted, submitting, isVIP]);

  const loadVIPSelection = async () => {
    console.log('Loading VIP selection for:', { vipPlayerId: vipPlayer.id, roomId, currentRound });
    
    const { data: selection, error } = await supabase
      .from('player_selections')
      .select('*')
      .eq('player_id', vipPlayer.id)
      .eq('room_id', roomId)
      .eq('round', currentRound)
      .maybeSingle();

    console.log('VIP selection loaded:', selection, 'error:', error);

    if (error || !selection) {
      console.error('Error loading VIP selection:', error);
      toast({
        title: "Error loading VIP selection",
        description: error?.message || "Selection not found",
        variant: "destructive"
      });
      return;
    }

    // Fetch topic name from either topics or custom_topics
    let topicName = "Unknown Topic";
    const { data: knowsyTopic } = await supabase
      .from('topics')
      .select('name')
      .eq('id', selection.topic_id)
      .maybeSingle();
    
    if (knowsyTopic) {
      topicName = knowsyTopic.name;
    } else {
      const { data: customTopic } = await supabase
        .from('custom_topics')
        .select('name')
        .eq('id', selection.topic_id)
        .maybeSingle();
      
      if (customTopic) {
        topicName = customTopic.name;
      }
    }

    setVipTopic(topicName);

    // Handle ordered items which can be strings (old format) or objects with id/name/isCustom
    const orderedItems = selection.ordered_items as any[];
    console.log('Ordered items from selection:', orderedItems);
    
    if (!orderedItems || orderedItems.length === 0) {
      console.error('No item data found in selection');
      toast({
        title: "Error",
        description: "No items found for this topic",
        variant: "destructive"
      });
      return;
    }

    // Separate custom items from database items
    const customItems: TopicItem[] = [];
    const dbItemIds: string[] = [];
    const customDbItemIds: string[] = [];
    
    orderedItems.forEach(item => {
      if (typeof item === 'string') {
        // Old format - just IDs
        dbItemIds.push(item);
      } else if (item.isCustom) {
        // Custom item - check if it has a real DB ID or is a text-only custom item
        if (item.id.startsWith('custom-')) {
          // Text-only custom item (no DB record)
          customItems.push({
            id: item.id,
            name: item.name,
            image_url: item.image_url || null
          });
        } else {
          // Custom item with DB record in custom_topic_items
          customDbItemIds.push(item.id);
        }
      } else {
        // Database item from topic_items
        dbItemIds.push(item.id);
      }
    });

    console.log('Custom items:', customItems, 'DB item IDs:', dbItemIds, 'Custom DB item IDs:', customDbItemIds);

    // Load database items (Knowsy topics)
    let dbItems: TopicItem[] = [];
    if (dbItemIds.length > 0) {
      const { data: items, error: itemsError } = await supabase
        .from('topic_items')
        .select('*')
        .in('id', dbItemIds);

      if (itemsError) {
        console.error('Error loading items:', itemsError);
        toast({
          title: "Error loading items",
          description: itemsError.message,
          variant: "destructive"
        });
        return;
      }

      dbItems = items || [];
    }

    // Load custom database items (organization custom topics)
    let customDbItems: TopicItem[] = [];
    if (customDbItemIds.length > 0) {
      const { data: items, error: itemsError } = await supabase
        .from('custom_topic_items')
        .select('id, name, image_url')
        .in('id', customDbItemIds);

      if (itemsError) {
        console.error('Error loading custom items:', itemsError);
        toast({
          title: "Error loading custom items",
          description: itemsError.message,
          variant: "destructive"
        });
        return;
      }

      customDbItems = items?.map(item => ({
        id: item.id,
        name: item.name,
        image_url: item.image_url
      })) || [];
    }

    // Combine all items
    const allItems = [...customItems, ...dbItems, ...customDbItems];
    console.log('All items combined:', allItems);

    if (allItems.length === 0) {
      toast({
        title: "Error",
        description: "No items found",
        variant: "destructive"
      });
      return;
    }

    // Shuffle items for non-VIP players
    const shuffled = [...allItems].sort(() => Math.random() - 0.5);
    console.log('Setting shuffled items:', shuffled);
    setVipItems(shuffled);
    setGuessedOrder(shuffled);
  };

  const checkGuessStatus = async () => {
    const { data, error } = await supabase
      .from('player_guesses')
      .select('player_id, players!player_guesses_player_id_fkey(name)')
      .eq('room_id', roomId)
      .eq('round', currentRound)
      .eq('vip_player_id', vipPlayer.id);

    console.log('Checking guess status:', data, error);

    if (data) {
      const ready = data.map(g => (g.players as any).name);
      setPlayersReady(ready);
      
      const hasPlayerGuessed = data.some(g => g.player_id === currentPlayer.id);
      setHasSubmitted(hasPlayerGuessed);
      
      // Check if all players have guessed
      await checkIfAllGuessed();
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setGuessedOrder((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleAutoSubmitGuess = async () => {
    if (hasSubmitted || submitting || isVIP) {
      console.log('Auto-submit guess cancelled: already submitted, submitting, or is VIP');
      return;
    }

    console.log('Auto-submitting guess due to timeout');
    await handleSubmitGuess();
  };

  const handleSubmitGuess = async () => {
    // Safety check: VIP should never be able to guess
    if (currentPlayer.id === vipPlayer.id) {
      toast({
        title: "Cannot submit guess",
        description: "You are the VIP and cannot guess your own order",
        variant: "destructive"
      });
      return;
    }

    if (guessedOrder.length !== 5) {
      toast({
        title: "Incomplete guess",
        description: "Please order all 5 items",
        variant: "destructive"
      });
      return;
    }

    setSubmitting(true);

    try {
      // Get VIP's actual order
      const { data: vipSelection } = await supabase
        .from('player_selections')
        .select('ordered_items')
        .eq('player_id', vipPlayer.id)
        .eq('room_id', roomId)
        .eq('round', currentRound)
        .maybeSingle();

      if (!vipSelection) throw new Error("VIP selection not found");

      // Extract IDs from ordered_items (could be objects or strings)
      const orderedItems = vipSelection.ordered_items as any[];
      const vipOrder = orderedItems.map(item => typeof item === 'string' ? item : item.id);
      const playerGuess = guessedOrder.map(i => i.id);

      // Calculate score based on new scoring mechanism
      let score = 0;
      let correctCount = 0;
      
      for (let i = 0; i < 5; i++) {
        if (vipOrder[i] === playerGuess[i]) {
          correctCount++;
          if (i === 0) {
            score += 2; // Favorite (1st position)
          } else if (i === 4) {
            score += 2; // Least favorite (5th position)
          } else {
            score += 1; // 2nd, 3rd, 4th positions
          }
        }
      }
      
      // Bonus for all correct
      if (correctCount === 5) {
        score += 3;
      }
      
      // Penalty for none correct
      if (correctCount === 0) {
        score -= 1;
      }

      const { error } = await supabase
        .from('player_guesses')
        .insert({
          player_id: currentPlayer.id,
          room_id: roomId,
          round: currentRound,
          vip_player_id: vipPlayer.id,
          guessed_order: playerGuess,
          score: score
        });

      if (error) throw error;

      // Update player score - fetch current score first to avoid stale data
      const { data: playerData } = await supabase
        .from('players')
        .select('score')
        .eq('id', currentPlayer.id)
        .maybeSingle();
      
      const currentScore = playerData?.score || 0;
      
      await supabase
        .from('players')
        .update({ score: currentScore + score })
        .eq('id', currentPlayer.id);

      setHasSubmitted(true);
      toast({
        title: "Guess submitted!",
        description: `You earned ${score} points!`,
      });

      // Trigger check after submission
      await checkIfAllGuessed();
    } catch (error: any) {
      toast({
        title: "Error submitting guess",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setSubmitting(false);
    }
  };

  const checkIfAllGuessed = async () => {
    const guessingPlayers = players.filter(p => p.id !== vipPlayer.id);
    const { count, error } = await supabase
      .from('player_guesses')
      .select('player_id', { count: 'exact', head: true })
      .eq('room_id', roomId)
      .eq('round', currentRound)
      .eq('vip_player_id', vipPlayer.id);
    
    console.log(`Guess check: ${count} of ${guessingPlayers.length} players guessed, isHost: ${isHost}`, error);

    if (count !== null && guessingPlayers.length > 0 && count >= guessingPlayers.length) {
      console.log('All players have guessed!');
      if (isHost) {
        console.log('Host transitioning to scoring phase');
        // Move to scoring phase
        await supabase
          .from('game_rooms')
          .update({ game_phase: 'scoring' })
          .eq('id', roomId);
      } else {
        console.log('Waiting for host to transition to scoring');
      }
    }
  };

  if (isVIP) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-[hsl(var(--knowsy-yellow)/.1)] to-[hsl(var(--knowsy-purple)/.1)]">
        <Header />
        <main className="container mx-auto px-4 pt-32 pb-20">
          <div className="max-w-2xl mx-auto">
            <Card className="border-2 border-[hsl(var(--knowsy-yellow))]">
              <CardHeader className="text-center">
                <div className="w-16 h-16 rounded-full bg-gradient-to-r from-[hsl(var(--knowsy-yellow))] to-[hsl(var(--knowsy-red))] flex items-center justify-center mx-auto mb-4">
                  <Crown className="w-8 h-8 text-white" />
                </div>
                <CardTitle className="font-heading text-3xl">You're the VIP!</CardTitle>
                <CardDescription className="font-body text-lg">
                  Other players are guessing your <span className="font-semibold text-[hsl(var(--knowsy-purple))]">{vipTopic}</span> preferences
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <p className="font-body text-muted-foreground mb-6">
                    {playersReady.length} of {players.filter(p => p.id !== vipPlayer.id).length} players have guessed
                  </p>
                  
                  <div className="flex justify-center mb-6">
                    <PlayerList 
                      players={players} 
                      readyPlayers={playersReady}
                      vipPlayerId={vipPlayer.id}
                      currentPlayerId={currentPlayer.id}
                    />
                  </div>

                  <div className="animate-pulse text-4xl">⏳</div>
                  <p className="font-body text-sm text-muted-foreground mt-4">
                    Waiting for others to guess your preferences...
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-[hsl(var(--knowsy-purple)/.1)] to-[hsl(var(--knowsy-blue)/.1)]">
      <Header />
      <main className="container mx-auto px-4 pt-32 pb-20">
        <div className="max-w-3xl mx-auto">
          {/* VIP Info */}
          <Card className="mb-6 border-2 border-[hsl(var(--knowsy-yellow))]">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-r from-[hsl(var(--knowsy-yellow))] to-[hsl(var(--knowsy-red))] flex items-center justify-center">
                    <Crown className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-heading text-lg">Current VIP: {vipPlayer.name}</h3>
                    <p className="font-body text-sm text-muted-foreground">Topic: {vipTopic}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`font-heading text-2xl mb-1 ${timeRemaining <= 20 ? 'text-[hsl(var(--knowsy-red))] animate-pulse' : 'text-[hsl(var(--knowsy-blue))]'}`}>
                    {Math.floor(timeRemaining / 60)}:{String(timeRemaining % 60).padStart(2, '0')}
                  </div>
                  <p className="font-body text-xs text-muted-foreground">
                    {playersReady.length} / {players.filter(p => p.id !== vipPlayer.id).length} guessed
                  </p>
                </div>
              </div>
              
              <div className="flex justify-center pt-4 border-t">
                <PlayerList 
                  players={players} 
                  readyPlayers={playersReady}
                  vipPlayerId={vipPlayer.id}
                  currentPlayerId={currentPlayer.id}
                />
              </div>
            </CardContent>
          </Card>

          {hasSubmitted ? (
            <Card className="border-2 border-[hsl(var(--knowsy-blue))]">
              <CardHeader className="text-center">
                <div className="w-16 h-16 rounded-full bg-gradient-to-r from-[hsl(var(--knowsy-blue))] to-[hsl(var(--knowsy-purple))] flex items-center justify-center mx-auto mb-4">
                  <Check className="w-8 h-8 text-white" />
                </div>
                <CardTitle className="font-heading text-3xl">Guess Submitted!</CardTitle>
                <CardDescription className="font-body">
                  Waiting for other players to submit their guesses...
                </CardDescription>
              </CardHeader>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="font-heading flex items-center gap-2">
                  <Target className="w-6 h-6" />
                  Guess {vipPlayer.name}'s Order
                </CardTitle>
                <CardDescription className="font-body">
                  Drag items to match what you think is {vipPlayer.name}'s preference order
                  <br />
                  <span className="text-xs">(Top = Most Liked)</span>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext
                    items={guessedOrder.map(i => i.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    {guessedOrder.map((item, idx) => (
                      <div key={item.id} className="flex items-center gap-2">
                        <span className="font-heading text-xl text-muted-foreground w-8">
                          {idx + 1}.
                        </span>
                        <div className="flex-1">
                          <SortableItem id={item.id} name={item.name} imageUrl={item.image_url} />
                        </div>
                      </div>
                    ))}
                  </SortableContext>
                </DndContext>

                <Button
                  variant="hero"
                  size="lg"
                  className="w-full mt-6"
                  onClick={handleSubmitGuess}
                  disabled={submitting}
                >
                  {submitting ? "Submitting..." : "Submit Guess"}
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
