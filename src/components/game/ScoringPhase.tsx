import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trophy, Crown, ArrowRight, Image as ImageIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
interface Player {
  id: string;
  name: string;
  score: number;
  isHost: boolean;
  isAi: boolean;
}
interface GameRoom {
  id: string;
  status: string;
  game_phase: string;
  current_round: number;
  current_vip_id: string | null;
  total_rounds: number;
  vips_completed: number;
}
interface GuessResult {
  player_name: string;
  score: number;
  guessed_order: string[];
  isVip?: boolean;
}
interface Props {
  roomId: string;
  gameRoom: GameRoom;
  players: Player[];
  isHost: boolean;
}
export function ScoringPhase({
  roomId,
  gameRoom,
  players,
  isHost
}: Props) {
  const {
    toast
  } = useToast();
  const [roundResults, setRoundResults] = useState<GuessResult[]>([]);
  const [vipSelection, setVipSelection] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [currentPlayers, setCurrentPlayers] = useState<Player[]>(players);
  const [allVIPsDone, setAllVIPsDone] = useState(false);
  
  useEffect(() => {
    loadRoundResults();
    loadCurrentPlayers();
    checkAllVIPsDone();

    // Set up real-time subscription for player score updates
    const playersChannel = supabase
      .channel(`players-${roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'players',
          filter: `room_id=eq.${roomId}`
        },
        () => {
          console.log('Player scores updated, reloading standings');
          loadCurrentPlayers();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(playersChannel);
    };
  }, [roomId]);

  const loadCurrentPlayers = async () => {
    const { data, error } = await supabase
      .from('players')
      .select('*')
      .eq('room_id', roomId)
      .order('score', { ascending: false });

    if (error) {
      console.error('Error loading players:', error);
      return;
    }

    const playersList = data.map(p => ({
      id: p.id,
      name: p.name,
      score: p.score,
      isHost: p.is_host,
      isAi: p.is_ai || false
    }));
    
    setCurrentPlayers(playersList);
  };

  const checkAllVIPsDone = async () => {
    // Check who has already been VIP this round
    const { data: previousVIPs } = await supabase
      .from('player_guesses')
      .select('vip_player_id')
      .eq('room_id', roomId)
      .eq('round', gameRoom.current_round);
    
    const vipIds = previousVIPs?.map(g => g.vip_player_id) || [];
    vipIds.push(gameRoom.current_vip_id!);
    const uniqueVipIds = [...new Set(vipIds)];
    
    // All VIPs are done if unique VIP count equals player count
    setAllVIPsDone(uniqueVipIds.length >= players.length);
  };
  const loadRoundResults = async () => {
    try {
      // Load VIP's selection
      const {
        data: vipData,
        error: vipError
      } = await supabase.from('player_selections').select('*').eq('player_id', gameRoom.current_vip_id).eq('room_id', roomId).eq('round', gameRoom.current_round).maybeSingle();
      if (vipError) throw vipError;

      // Fetch topic name from either topics or custom_topics
      let topicName = "Unknown Topic";
      if (vipData) {
        const { data: knowsyTopic } = await supabase
          .from('topics')
          .select('name')
          .eq('id', vipData.topic_id)
          .maybeSingle();
        
        if (knowsyTopic) {
          topicName = knowsyTopic.name;
        } else {
          const { data: customTopic } = await supabase
            .from('custom_topics')
            .select('name')
            .eq('id', vipData.topic_id)
            .maybeSingle();
          
          if (customTopic) {
            topicName = customTopic.name;
          }
        }
      }

      // Load items for VIP's selection
      // ordered_items now contains full objects with {id, name, isCustom}
      const orderedItems = vipData.ordered_items as any[];
      
      setVipSelection({
        ...vipData,
        items: orderedItems,
        topicName: topicName
      });

      // Load all guesses for this round
      const {
        data: guesses,
        error: guessError
      } = await supabase.from('player_guesses').select(`
          *,
          players!player_guesses_player_id_fkey (name)
        `).eq('room_id', roomId).eq('round', gameRoom.current_round).eq('vip_player_id', gameRoom.current_vip_id).order('score', {
        ascending: false
      });
      if (guessError) {
        console.error('Error loading guesses:', guessError);
        throw guessError;
      }
      const results = guesses.map(g => ({
        player_name: (g.players as any).name,
        score: g.score,
        guessed_order: g.guessed_order as string[],
        isVip: false
      }));
      
      // Add the VIP to results with 0 points
      const vipPlayerData = players.find(p => p.id === gameRoom.current_vip_id);
      if (vipPlayerData) {
        results.push({
          player_name: vipPlayerData.name,
          score: 0,
          guessed_order: [],
          isVip: true
        });
      }
      
      setRoundResults(results);
      setLoading(false);
    } catch (error: any) {
      toast({
        title: "Error loading results",
        description: error.message,
        variant: "destructive"
      });
    }
  };
  const handleNextVIP = async () => {
    console.log('Next VIP button clicked!');
    console.log('Current game state:', { 
      vipsCompleted: gameRoom.vips_completed, 
      currentRound: gameRoom.current_round,
      totalRounds: gameRoom.total_rounds,
      currentVipId: gameRoom.current_vip_id
    });
    
    try {
      // Fetch fresh player data from database
      const { data: freshPlayers, error: playersError } = await supabase
        .from('players')
        .select('*')
        .eq('room_id', roomId);

      if (playersError) throw playersError;

      console.log('Fresh players loaded:', freshPlayers.length);

      const allPlayers = freshPlayers.map(p => ({
        id: p.id,
        name: p.name,
        score: p.score,
        isHost: p.is_host,
        isAi: p.is_ai || false
      }));

      // Check who has already been VIP this round by looking at actual history
      const { data: previousVIPs, error: vipsError } = await supabase
        .from('player_guesses')
        .select('vip_player_id')
        .eq('room_id', roomId)
        .eq('round', gameRoom.current_round);
      
      if (vipsError) {
        console.error('Error fetching previous VIPs:', vipsError);
        throw vipsError;
      }
      
      const vipIds = previousVIPs?.map(g => g.vip_player_id) || [];
      vipIds.push(gameRoom.current_vip_id!); // Add current VIP
      const uniqueVipIds = [...new Set(vipIds)]; // Remove duplicates
      
      console.log('Unique VIPs this round:', uniqueVipIds.length, 'out of', allPlayers.length);
      console.log('All players:', allPlayers.map(p => ({ id: p.id, name: p.name })));
      console.log('Players who have been VIP:', uniqueVipIds);

      const vipsCompleted = uniqueVipIds.length;

      // Check if all players have been VIP by comparing actual history
      if (vipsCompleted >= allPlayers.length) {
        console.log('All players have been VIP this round');
        // Check if we should start a new round or end the game
        if (gameRoom.current_round >= gameRoom.total_rounds) {
          // Game over
          console.log('Game over! Transitioning to finished phase');
          
          // Get the winner (player with highest score)
          const sortedPlayers = [...allPlayers].sort((a, b) => b.score - a.score);
          const winner = sortedPlayers[0];
          
          // Get game room details for history
          const { data: roomData } = await supabase
            .from('game_rooms')
            .select('join_code, host_name, created_at')
            .eq('id', roomId)
            .maybeSingle();
          
          // Save game to history
          if (roomData) {
            await supabase.from('game_history').insert({
              join_code: roomData.join_code,
              host_name: roomData.host_name,
              winner_name: winner.name,
              total_rounds: gameRoom.total_rounds,
              started_at: roomData.created_at,
              finished_at: new Date().toISOString()
            });
          }
          
          const { error: updateError } = await supabase.from('game_rooms').update({
            game_phase: 'finished'
          }).eq('id', roomId);
          
          if (updateError) {
            console.error('Error updating game phase to finished:', updateError);
            throw updateError;
          }
          
          toast({
            title: "Game Complete!",
            description: "Check out the final scores!"
          });
        } else {
          // Start new round
          console.log('Starting new round:', gameRoom.current_round + 1);
          const { error: updateError } = await supabase.from('game_rooms').update({
            game_phase: 'topic_selection',
            current_round: gameRoom.current_round + 1,
            current_vip_id: null,
            vips_completed: 0
          }).eq('id', roomId);
          
          if (updateError) {
            console.error('Error starting new round:', updateError);
            throw updateError;
          }
          
          toast({
            title: "New Round Starting!",
            description: `Round ${gameRoom.current_round + 1} begins now!`
          });
        }
      } else {
        // Select next VIP (someone who hasn't been VIP yet this round)
        console.log('Selecting next VIP...');
        
        const nextVIP = allPlayers.find(p => !uniqueVipIds.includes(p.id));
        console.log('Next VIP found:', nextVIP);
        
        if (nextVIP) {
          console.log('Updating game room with next VIP:', nextVIP.name);
          const { error: updateError } = await supabase.from('game_rooms').update({
            game_phase: 'guessing',
            current_vip_id: nextVIP.id,
            vips_completed: vipsCompleted
          }).eq('id', roomId);
          
          if (updateError) {
            console.error('Error updating game room:', updateError);
            throw updateError;
          }
          
          console.log('Successfully transitioned to guessing phase');
          toast({
            title: "Next VIP Selected!",
            description: `${nextVIP.name} is now the VIP!`
          });
        } else {
          console.error('No next VIP found!');
          throw new Error('Could not find next VIP');
        }
      }
    } catch (error: any) {
      toast({
        title: "Error progressing game",
        description: error.message,
        variant: "destructive"
      });
    }
  };
  if (loading) {
    return <div className="min-h-screen bg-gradient-to-br from-background via-background to-[hsl(var(--knowsy-purple)/.1)] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[hsl(var(--knowsy-blue))] mx-auto mb-4"></div>
          <p className="font-body text-muted-foreground">Loading results...</p>
        </div>
      </div>;
  }
  const vipPlayer = players.find(p => p.id === gameRoom.current_vip_id);
  return <div className="min-h-screen bg-gradient-to-br from-background via-[hsl(var(--knowsy-yellow)/.1)] to-[hsl(var(--knowsy-purple)/.1)]">
      <Header />
      <main className="container mx-auto px-4 pt-32 pb-20">
        <div className="max-w-4xl mx-auto space-y-6">
          {/* VIP's Actual Order */}
          <Card className="border-2 border-[hsl(var(--knowsy-yellow))]">
            <CardHeader>
              <CardTitle className="font-heading text-2xl flex items-center gap-2">
                <Crown className="w-6 h-6 text-[hsl(var(--knowsy-yellow))]" />
                {vipPlayer?.name}'s Actual Order
              </CardTitle>
              <CardDescription className="font-body">
                Topic: {vipSelection?.topicName}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {vipSelection?.items?.map((item: any, idx: number) => (
                  <div key={item.id} className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                    <span className="font-heading text-xl text-[hsl(var(--knowsy-yellow))] w-8">
                      {idx + 1}.
                    </span>
                    {item.image_url ? (
                      <img 
                        src={item.image_url} 
                        alt={item.name}
                        className="w-10 h-10 sm:w-12 sm:h-12 object-cover rounded shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 sm:w-12 sm:h-12 bg-muted-foreground/10 rounded flex items-center justify-center shrink-0">
                        <ImageIcon className="w-5 h-5 sm:w-6 sm:h-6 text-muted-foreground/40" />
                      </div>
                    )}
                    <span className="font-body">{item.name}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Player Results */}
          <Card>
            <CardHeader>
              <CardTitle className="font-heading text-2xl flex items-center gap-2">
                <Trophy className="w-6 h-6 text-[hsl(var(--knowsy-blue))]" />
                Round Results
              </CardTitle>
              <CardDescription className="font-body">Points earned this round</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {roundResults.map((result, idx) => <div key={idx} className="flex items-center justify-between p-4 bg-muted rounded-lg">
                  <div className="flex items-center gap-3">
                    <span className="font-heading text-2xl text-muted-foreground w-8">
                      {idx + 1}.
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-body font-medium">{result.player_name}</span>
                      {result.isVip && <span className="text-xs bg-[hsl(var(--knowsy-yellow)/.2)] text-[hsl(var(--knowsy-yellow))] px-2 py-1 rounded-full flex items-center gap-1">
                        <Crown className="w-3 h-3" />
                        VIP
                      </span>}
                    </div>
                  </div>
                  <span className="font-heading text-xl text-[hsl(var(--knowsy-blue))]">
                    {result.isVip ? '0 pts (VIP)' : `${result.score > 0 ? '+' : ''}${result.score} pts`}
                  </span>
                </div>)}
            </CardContent>
          </Card>

          {/* Current Standings */}
          <Card>
            <CardHeader>
              <CardTitle className="font-heading text-xl">Current Standings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {currentPlayers.map((player, idx) => <div key={player.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div className="flex items-center gap-3">
                      <span className="font-heading text-lg text-muted-foreground w-6">
                        {idx + 1}.
                      </span>
                      <span className="font-body">{player.name}</span>
                    </div>
                    <span className="font-heading text-lg text-[hsl(var(--knowsy-purple))]">
                      {player.score} pts
                    </span>
                  </div>)}
            </CardContent>
          </Card>

          {isHost && <Button variant="hero" size="lg" className="w-full" onClick={handleNextVIP}>
              {allVIPsDone ? gameRoom.current_round >= gameRoom.total_rounds ? "View Final Results" : "Next Round" : "Next VIP"}
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>}

          {!isHost && <div className="text-center font-body text-muted-foreground">
              Waiting for host to continue...
            </div>}
        </div>
      </main>
    </div>;
}