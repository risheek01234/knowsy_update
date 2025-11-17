import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { List, GripVertical, Check, Bot, Plus, Image as ImageIcon, Upload, X } from "lucide-react";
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

interface Topic {
  id: string;
  name: string;
  category: string;
  isCustom?: boolean;
  organizationName?: string;
}

interface TopicItem {
  id: string;
  name: string;
  topic_id: string;
  image_url?: string | null;
}

interface Player {
  id: string;
  name: string;
  score: number;
  isHost: boolean;
  isAi: boolean;
}

interface Props {
  roomId: string;
  currentPlayer: Player | null;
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
      className="flex items-center gap-2 sm:gap-3 p-3 sm:p-4 bg-muted rounded-lg border-2 border-transparent hover:border-[hsl(var(--knowsy-blue))] cursor-move"
    >
      <GripVertical className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground shrink-0" />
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
      <span className="font-body text-sm sm:text-base flex-1 break-words min-w-0">{name}</span>
    </div>
  );
}

export function TopicSelectionPhase({ roomId, currentPlayer, players, currentRound, isHost }: Props) {
  const { toast } = useToast();
  
  // Guard against null currentPlayer
  if (!currentPlayer) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-[hsl(var(--knowsy-blue)/.1)] to-[hsl(var(--knowsy-purple)/.1)]">
        <Header />
        <main className="container mx-auto px-4 pt-32 pb-20">
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-muted-foreground">Loading player data...</p>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<Topic | null>(null);
  const [availableItems, setAvailableItems] = useState<TopicItem[]>([]);
  const [selectedItems, setSelectedItems] = useState<TopicItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [playersReady, setPlayersReady] = useState<string[]>([]);
  const [customItemInput, setCustomItemInput] = useState("");
  const [customItemImage, setCustomItemImage] = useState<File | null>(null);
  const [customItemImagePreview, setCustomItemImagePreview] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const [useKnowsyTopics, setUseKnowsyTopics] = useState(true);
  const [timeRemaining, setTimeRemaining] = useState(150); // 2:30 in seconds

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

  useEffect(() => {
    const initialize = async () => {
      const orgSettings = await loadOrganizationSettings();
      await loadTopics(orgSettings.organizationId, orgSettings.useKnowsyTopics);
      checkSubmissionStatus();
    };
    
    initialize();
    
    const channel = supabase
      .channel(`selections-${roomId}-${currentRound}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'player_selections',
          filter: `room_id=eq.${roomId}`
        },
        (payload) => {
          console.log('New selection inserted:', payload);
          checkSubmissionStatus();
        }
      )
      .subscribe((status) => {
        console.log('Selection channel status:', status);
      });

    // Polling fallback - check selection status every 2 seconds
    const pollInterval = setInterval(() => {
      checkSubmissionStatus();
    }, 2000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(pollInterval);
    };
  }, [roomId, currentRound]);

  // Timer countdown effect
  useEffect(() => {
    if (hasSubmitted) return;

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [hasSubmitted]);

  // Separate effect to trigger auto-submit when timer reaches 0
  useEffect(() => {
    if (timeRemaining === 0 && !hasSubmitted && !submitting) {
      console.log('Timer reached 0, triggering auto-submit');
      handleAutoSubmit();
    }
  }, [timeRemaining, hasSubmitted, submitting]);

  const loadOrganizationSettings = async () => {
    const { data: roomData } = await supabase
      .from('game_rooms')
      .select('organization_id, organizations(use_knowsy_topics, name)')
      .eq('id', roomId)
      .maybeSingle();

    let orgId = null;
    let useKnowsy = true;

    if (roomData?.organization_id) {
      orgId = roomData.organization_id;
      const orgData = roomData.organizations as any;
      useKnowsy = orgData?.use_knowsy_topics ?? true;
      
      setOrganizationId(orgId);
      setUseKnowsyTopics(useKnowsy);
    }

    return { organizationId: orgId, useKnowsyTopics: useKnowsy };
  };

  const loadTopics = async (orgId: string | null = organizationId, useKnowsy: boolean = useKnowsyTopics) => {
    let allTopics: Topic[] = [];

    // Load Knowsy topics if enabled or no organization
    if (!orgId || useKnowsy) {
      const { data: knowsyTopics, error: knowsyError } = await supabase
        .from('topics')
        .select('*')
        .order('category', { ascending: true });

      if (knowsyError) {
        toast({
          title: "Error loading Knowsy topics",
          description: knowsyError.message,
          variant: "destructive"
        });
      } else if (knowsyTopics) {
        allTopics = [...knowsyTopics.map(t => ({ ...t, isCustom: false }))];
      }
    }

    // Load custom topics if organization exists
    if (orgId) {
      const { data: customTopics, error: customError } = await supabase
        .from('custom_topics')
        .select('*, organizations(name)')
        .eq('organization_id', orgId)
        .order('category', { ascending: true });

      if (customError) {
        toast({
          title: "Error loading custom topics",
          description: customError.message,
          variant: "destructive"
        });
      } else if (customTopics) {
        const customTopicsFormatted = customTopics.map(t => ({
          id: t.id,
          name: t.name,
          category: t.category,
          isCustom: true,
          organizationName: (t.organizations as any)?.name
        }));
        allTopics = [...allTopics, ...customTopicsFormatted];
      }
    }

    setTopics(allTopics);
  };

  const checkSubmissionStatus = async () => {
    const { data } = await supabase
      .from('player_selections')
      .select('player_id, players(name)')
      .eq('room_id', roomId)
      .eq('round', currentRound);

    console.log('Checking submission status:', data);

    if (data) {
      const ready = data.map(s => (s.players as any).name);
      setPlayersReady(ready);
      
      const hasPlayerSubmitted = data.some(s => s.player_id === currentPlayer.id);
      setHasSubmitted(hasPlayerSubmitted);
      
      // Check if all players are ready
      await checkIfAllReady();
    }
  };

  const handleTopicSelect = async (topic: Topic) => {
    setSelectedTopic(topic);
    
    if (topic.isCustom) {
      // Load custom topic items
      const { data, error } = await supabase
        .from('custom_topic_items')
        .select('id, name, custom_topic_id, image_url')
        .eq('custom_topic_id', topic.id);

      if (error) {
        toast({
          title: "Error loading items",
          description: error.message,
          variant: "destructive"
        });
        return;
      }

      // Format to match TopicItem interface
      const formattedItems = data.map(item => ({
        id: item.id,
        name: item.name,
        topic_id: item.custom_topic_id,
        image_url: item.image_url
      }));

      setAvailableItems(formattedItems);
    } else {
      // Load Knowsy topic items
      const { data, error } = await supabase
        .from('topic_items')
        .select('*')
        .eq('topic_id', topic.id);

      if (error) {
        toast({
          title: "Error loading items",
          description: error.message,
          variant: "destructive"
        });
        return;
      }

      setAvailableItems(data);
    }
    
    setSelectedItems([]);
  };

  const handleItemToggle = (item: TopicItem) => {
    if (selectedItems.find(i => i.id === item.id)) {
      setSelectedItems(selectedItems.filter(i => i.id !== item.id));
    } else if (selectedItems.length < 5) {
      setSelectedItems([...selectedItems, item]);
    } else {
      toast({
        title: "Maximum reached",
        description: "You can only select 5 items",
        variant: "destructive"
      });
    }
  };

  const handleCustomItemImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCustomItemImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setCustomItemImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveCustomItemImage = () => {
    setCustomItemImage(null);
    setCustomItemImagePreview(null);
  };

  const handleAddCustomItem = async () => {
    const trimmedInput = customItemInput.trim();
    
    if (!trimmedInput) {
      toast({
        title: "Empty input",
        description: "Please enter an item name",
        variant: "destructive"
      });
      return;
    }

    if (selectedItems.length >= 5) {
      toast({
        title: "Maximum reached",
        description: "You can only select 5 items",
        variant: "destructive"
      });
      return;
    }

    setUploadingImage(true);
    let imageUrl: string | null = null;

    try {
      // Upload image if provided
      if (customItemImage) {
        const fileExt = customItemImage.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random()}.${fileExt}`;
        const filePath = `game-custom-items/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('topic-images')
          .upload(filePath, customItemImage);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('topic-images')
          .getPublicUrl(filePath);

        imageUrl = publicUrl;
      }

      // Create a custom item with a unique ID
      const customItem: TopicItem = {
        id: `custom-${Date.now()}-${Math.random()}`,
        name: trimmedInput,
        topic_id: selectedTopic?.id || '',
        image_url: imageUrl
      };

      setSelectedItems([...selectedItems, customItem]);
      setCustomItemInput("");
      setCustomItemImage(null);
      setCustomItemImagePreview(null);
      
      toast({
        title: "Custom item added",
        description: `"${trimmedInput}" has been added to your selection`,
      });
    } catch (error: any) {
      toast({
        title: "Error uploading image",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setSelectedItems((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleAutoSubmit = async () => {
    if (hasSubmitted || submitting) {
      console.log('Auto-submit cancelled: already submitted or submitting');
      return;
    }

    console.log('Auto-submitting due to timeout');
    setSubmitting(true);
    
    try {
      let topicToSubmit = selectedTopic;
      let itemsToSubmit = selectedItems;

      // If no topic selected or not enough items, make random selection
      if (!topicToSubmit || itemsToSubmit.length < 5) {
        // Randomly select a topic
        const availableTopics = topics.length > 0 ? topics : [];
        if (availableTopics.length === 0) {
          console.error('No topics available for auto-submit');
          setSubmitting(false);
          return;
        }

        topicToSubmit = availableTopics[Math.floor(Math.random() * availableTopics.length)];

        // Load items for this topic
        let items: TopicItem[] = [];
        if (topicToSubmit.isCustom) {
          const { data } = await supabase
            .from('custom_topic_items')
            .select('id, name, custom_topic_id')
            .eq('custom_topic_id', topicToSubmit.id);
          
          items = data?.map(item => ({
            id: item.id,
            name: item.name,
            topic_id: item.custom_topic_id
          })) || [];
        } else {
          const { data } = await supabase
            .from('topic_items')
            .select('*')
            .eq('topic_id', topicToSubmit.id);
          
          items = data || [];
        }

        // Randomly select and shuffle 5 items
        const shuffled = [...items].sort(() => Math.random() - 0.5);
        itemsToSubmit = shuffled.slice(0, 5);
      }

      if (itemsToSubmit.length < 5) {
        console.error('Not enough items for auto-submit');
        setSubmitting(false);
        return;
      }

      // Submit the selection
      const orderedItemsData = itemsToSubmit.map(item => ({
        id: item.id,
        name: item.name,
        image_url: item.image_url || null,
        isCustom: item.id.startsWith('custom-')
      }));

      const { error } = await supabase
        .from('player_selections')
        .insert({
          player_id: currentPlayer.id,
          room_id: roomId,
          round: currentRound,
          topic_id: topicToSubmit.id,
          ordered_items: orderedItemsData
        });

      if (error) throw error;

      setHasSubmitted(true);
      toast({
        title: "Time's up!",
        description: "A random selection was made for you",
      });

      await checkSubmissionStatus();
    } catch (error: any) {
      console.error('Error in auto-submit:', error);
      toast({
        title: "Error submitting",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedTopic || selectedItems.length !== 5) {
      toast({
        title: "Incomplete selection",
        description: "Please select a topic and order exactly 5 items",
        variant: "destructive"
      });
      return;
    }

    setSubmitting(true);

    try {
      // For ordered_items, store both ID and name for custom items
      const orderedItemsData = selectedItems.map(item => ({
        id: item.id,
        name: item.name,
        image_url: item.image_url || null,
        isCustom: item.id.startsWith('custom-')
      }));

      const { error } = await supabase
        .from('player_selections')
        .insert({
          player_id: currentPlayer.id,
          room_id: roomId,
          round: currentRound,
          topic_id: selectedTopic.id,
          ordered_items: orderedItemsData
        });

      if (error) throw error;

      setHasSubmitted(true);
      toast({
        title: "Selection submitted!",
        description: "Waiting for other players...",
      });

      // Re-check status after submission
      await checkSubmissionStatus();
    } catch (error: any) {
      toast({
        title: "Error submitting selection",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setSubmitting(false);
    }
  };

  const checkIfAllReady = async () => {
    console.log('checkIfAllReady called, isHost:', isHost, 'players.length:', players.length);
    
    const { count, error: countError } = await supabase
      .from('player_selections')
      .select('player_id', { count: 'exact', head: true })
      .eq('room_id', roomId)
      .eq('round', currentRound);

    if (countError) {
      console.error('Error checking selection count:', countError);
      return;
    }

    console.log(`Selection check: ${count} of ${players.length} players ready, isHost: ${isHost}`);

    if (count !== null && players.length > 0 && count >= players.length) {
      // All players have submitted their selections
      console.log('All players ready condition met!');
      if (isHost) {
        console.log('Host is selecting VIP and transitioning...');
        // Move to guessing phase and select random VIP
        await selectRandomVIP();
      } else {
        console.log('Current player is not host, waiting for host to transition');
      }
    } else {
      console.log('Not all ready yet:', { count, playersLength: players.length, hasPlayers: players.length > 0 });
    }
  };

  const selectRandomVIP = async () => {
    try {
      // Include all players (human + AI) for VIP selection
      const allPlayers = players;
      const randomVIP = allPlayers[Math.floor(Math.random() * allPlayers.length)];

      console.log('Selecting VIP:', randomVIP.name, 'and transitioning to guessing phase');

      const { error } = await supabase
        .from('game_rooms')
        .update({
          game_phase: 'guessing',
          current_vip_id: randomVIP.id
        })
        .eq('id', roomId);

      if (error) {
        console.error('Error updating game phase:', error);
        throw error;
      }

      console.log('Successfully updated to guessing phase');
    } catch (error: any) {
      console.error('Error in selectRandomVIP:', error);
      toast({
        title: "Error transitioning to guessing phase",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const categoryColors: Record<string, string> = {
    'Food': 'hsl(var(--knowsy-red))',
    'Travel': 'hsl(var(--knowsy-blue))',
    'Entertainment': 'hsl(var(--knowsy-purple))',
    'Technology': 'hsl(var(--knowsy-yellow))',
    'Sports': 'hsl(var(--knowsy-blue))',
    'Lifestyle': 'hsl(var(--knowsy-purple))'
  };

  const groupedTopics = topics.reduce((acc, topic) => {
    if (!acc[topic.category]) {
      acc[topic.category] = [];
    }
    acc[topic.category].push(topic);
    return acc;
  }, {} as Record<string, Topic[]>);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-[hsl(var(--knowsy-blue)/.1)] to-[hsl(var(--knowsy-purple)/.1)]">
      <Header />
      <main className="container mx-auto px-3 sm:px-4 pt-24 md:pt-32 pb-12 md:pb-20">
        <div className="max-w-5xl mx-auto">
          {/* Progress indicator */}
          <Card className="mb-4 sm:mb-6">
            <CardContent className="pt-4 sm:pt-6">
              <div className="flex items-center justify-between mb-3 sm:mb-4">
                <div>
                  <h3 className="font-heading text-base sm:text-lg mb-1 sm:mb-2">Round {currentRound} - Topic Selection</h3>
                  <p className="font-body text-xs sm:text-sm text-muted-foreground">
                    {playersReady.length} of {players.length} players ready
                  </p>
                </div>
                <div className="text-right">
                  <div className={`font-heading text-xl sm:text-2xl ${timeRemaining <= 30 ? 'text-[hsl(var(--knowsy-red))] animate-pulse' : 'text-[hsl(var(--knowsy-blue))]'}`}>
                    {Math.floor(timeRemaining / 60)}:{String(timeRemaining % 60).padStart(2, '0')}
                  </div>
                  <p className="font-body text-xs text-muted-foreground">Time left</p>
                </div>
              </div>
              
              <div className="flex justify-center pt-4 border-t">
                <PlayerList 
                  players={players} 
                  readyPlayers={playersReady}
                  currentPlayerId={currentPlayer.id}
                />
              </div>
            </CardContent>
          </Card>

          {hasSubmitted ? (
            <Card className="border-2 border-[hsl(var(--knowsy-blue))]">
              <CardHeader className="text-center">
                <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-gradient-to-r from-[hsl(var(--knowsy-blue))] to-[hsl(var(--knowsy-purple))] flex items-center justify-center mx-auto mb-3 sm:mb-4">
                  <Check className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
                </div>
                <CardTitle className="font-heading text-xl sm:text-2xl md:text-3xl">Selection Complete!</CardTitle>
                <CardDescription className="font-body text-sm sm:text-base">
                  Waiting for other players to finish their selections...
                </CardDescription>
              </CardHeader>
            </Card>
          ) : (
            <div className="grid lg:grid-cols-2 gap-4 sm:gap-6">
              {/* Topic Selection */}
              <Card className="overflow-hidden">
                <CardHeader className="pb-3 sm:pb-4">
                  <CardTitle className="font-heading flex items-center gap-2 text-base sm:text-lg md:text-xl">
                    <List className="w-4 h-4 sm:w-5 sm:h-5" />
                    Select a Topic
                  </CardTitle>
                  <CardDescription className="font-body text-xs sm:text-sm">
                    Choose a topic that interests you
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 sm:space-y-4">
                  {Object.entries(groupedTopics).map(([category, categoryTopics]) => (
                    <div key={category}>
                      <Badge 
                        className="mb-2 sm:mb-3 text-xs"
                        style={{ backgroundColor: categoryColors[category] || 'hsl(var(--primary))' }}
                      >
                        {category}
                      </Badge>
                      <div className="space-y-2">
                        {categoryTopics.map(topic => (
                          <Button
                            key={topic.id}
                            variant={selectedTopic?.id === topic.id ? "default" : "outline"}
                            className="w-full justify-start font-body text-sm sm:text-base h-auto py-2 sm:py-2.5 px-3 sm:px-4"
                            onClick={() => handleTopicSelect(topic)}
                          >
                            <span className="flex-1 text-left break-words">{topic.name}</span>
                            {topic.isCustom && (
                              <Badge variant="secondary" className="ml-2 text-xs shrink-0">
                                Custom
                              </Badge>
                            )}
                          </Button>
                        ))}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Item Selection and Ordering */}
              <Card className="overflow-hidden">
                <CardHeader className="pb-3 sm:pb-4">
                  <CardTitle className="font-heading text-base sm:text-lg md:text-xl">Order Your Like List</CardTitle>
                  <CardDescription className="font-body text-xs sm:text-sm">
                    {!selectedTopic 
                      ? "Select a topic first"
                      : selectedItems.length < 5
                        ? `Select ${5 - selectedItems.length} more item${5 - selectedItems.length !== 1 ? 's' : ''}, then drag to order`
                        : "Drag items to order your preference (top = most liked)"
                    }
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 sm:space-y-4">
                  {!selectedTopic ? (
                    <div className="text-center py-8 sm:py-12 text-muted-foreground font-body text-sm sm:text-base">
                      Please select a topic from above
                    </div>
                  ) : (
                    <>
                      {selectedItems.length === 5 ? (
                        <div className="space-y-2 sm:space-y-3">
                          <h4 className="font-body font-medium text-xs sm:text-sm text-muted-foreground">
                            Your ordered list (drag to reorder):
                          </h4>
                          <DndContext
                            sensors={sensors}
                            collisionDetection={closestCenter}
                            onDragEnd={handleDragEnd}
                          >
                            <SortableContext
                              items={selectedItems.map(i => i.id)}
                              strategy={verticalListSortingStrategy}
                            >
                              {selectedItems.map((item, idx) => (
                                <div key={item.id} className="flex items-center gap-2">
                                  <span className="font-heading text-base sm:text-lg text-muted-foreground w-5 sm:w-6 shrink-0">
                                    {idx + 1}.
                                  </span>
                                  <div className="flex-1 min-w-0">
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
                            onClick={handleSubmit}
                            disabled={submitting}
                          >
                            {submitting ? "Submitting..." : "Submit Selection"}
                          </Button>
                        </div>
                      ) : (
                        <div className="space-y-3 sm:space-y-4">
                          <h4 className="font-body font-medium text-xs sm:text-sm text-muted-foreground">
                            Select 5 items ({selectedItems.length}/5 selected):
                          </h4>
                          
                          {/* Custom item input */}
                          <div className="p-3 sm:p-4 bg-muted/50 rounded-lg border-2 border-dashed border-muted-foreground/20">
                            <p className="font-body text-xs sm:text-sm text-muted-foreground mb-2 sm:mb-3">
                              Add your own custom item:
                            </p>
                            <div className="space-y-2">
                              <div className="flex gap-2">
                                <Input
                                  placeholder="Type custom item name..."
                                  value={customItemInput}
                                  onChange={(e) => setCustomItemInput(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                      e.preventDefault();
                                      if (!uploadingImage) {
                                        handleAddCustomItem();
                                      }
                                    }
                                  }}
                                  className="font-body text-sm"
                                  maxLength={50}
                                />
                                <Button
                                  onClick={handleAddCustomItem}
                                  disabled={!customItemInput.trim() || selectedItems.length >= 5 || uploadingImage}
                                  size="icon"
                                  className="shrink-0"
                                >
                                  {uploadingImage ? (
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                  ) : (
                                    <Plus className="w-4 h-4" />
                                  )}
                                </Button>
                              </div>
                              
                              {/* Image upload */}
                              <div className="flex items-center gap-2">
                                {customItemImagePreview ? (
                                  <div className="relative">
                                    <img 
                                      src={customItemImagePreview} 
                                      alt="Preview"
                                      className="w-16 h-16 object-cover rounded border-2 border-border"
                                    />
                                    <Button
                                      size="icon"
                                      variant="destructive"
                                      className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
                                      onClick={handleRemoveCustomItemImage}
                                    >
                                      <X className="w-3 h-3" />
                                    </Button>
                                  </div>
                                ) : (
                                  <label className="cursor-pointer">
                                    <input
                                      type="file"
                                      accept="image/*"
                                      onChange={handleCustomItemImageChange}
                                      className="hidden"
                                    />
                                    <div className="flex items-center gap-2 px-3 py-2 bg-background border-2 border-muted-foreground/20 rounded hover:border-[hsl(var(--knowsy-blue))] transition-colors">
                                      <Upload className="w-4 h-4" />
                                      <span className="font-body text-xs">Add image (optional)</span>
                                    </div>
                                  </label>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* All items (predefined + custom) with selection indicators */}
                          <div className="space-y-2">
                            {/* Show custom items first if any are selected */}
                            {selectedItems.filter(item => item.id.startsWith('custom-')).map(item => {
                              const isSelected = true; // Already in selectedItems
                              return (
                                <Button
                                  key={item.id}
                                  variant="default"
                                  className="w-full justify-between font-body text-sm sm:text-base h-auto py-2 sm:py-2.5 px-3 sm:px-4"
                                  onClick={() => handleItemToggle(item)}
                                >
                                  <div className="flex items-center gap-2 flex-1 min-w-0">
                                    <Check className="w-4 h-4 shrink-0" />
                                    {item.image_url ? (
                                      <img 
                                        src={item.image_url} 
                                        alt={item.name}
                                        className="w-8 h-8 sm:w-10 sm:h-10 object-cover rounded shrink-0"
                                      />
                                    ) : (
                                      <div className="w-8 h-8 sm:w-10 sm:h-10 bg-muted-foreground/10 rounded flex items-center justify-center shrink-0">
                                        <ImageIcon className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground/40" />
                                      </div>
                                    )}
                                    <span className="break-words text-left flex-1">{item.name}</span>
                                  </div>
                                  <Badge variant="secondary" className="ml-2 text-xs shrink-0">
                                    Custom
                                  </Badge>
                                </Button>
                              );
                            })}
                            
                            {/* Predefined items */}
                            {availableItems.map(item => {
                              const isSelected = selectedItems.find(i => i.id === item.id);
                              return (
                                <Button
                                  key={item.id}
                                  variant={isSelected ? "default" : "outline"}
                                  className="w-full justify-start font-body text-sm sm:text-base h-auto py-2 sm:py-2.5 px-3 sm:px-4 gap-2"
                                  onClick={() => handleItemToggle(item)}
                                  disabled={!isSelected && selectedItems.length >= 5}
                                >
                                  {isSelected && <Check className="w-4 h-4 shrink-0" />}
                                  {item.image_url ? (
                                    <img 
                                      src={item.image_url} 
                                      alt={item.name}
                                      className="w-8 h-8 sm:w-10 sm:h-10 object-cover rounded shrink-0"
                                    />
                                  ) : (
                                    <div className="w-8 h-8 sm:w-10 sm:h-10 bg-muted-foreground/10 rounded flex items-center justify-center shrink-0">
                                      <ImageIcon className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground/40" />
                                    </div>
                                  )}
                                  <span className="break-words text-left flex-1">{item.name}</span>
                                </Button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
