import { useState, useEffect } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Copy, Play, Trophy, Star, Bot, X, Crown, List, Target, QrCode } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { TopicSelectionPhase } from "@/components/game/TopicSelectionPhase";
import { GuessingPhase } from "@/components/game/GuessingPhase";
import { ScoringPhase } from "@/components/game/ScoringPhase";
import { useAnonymousAuth } from "@/hooks/use-anonymous-auth";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { QRCodeSVG } from "qrcode.react";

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

const GameRoom = () => {
  const { roomCode } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, loading: authLoading } = useAnonymousAuth();
  
  const playerName = searchParams.get("name") || "Player";
  const isHost = searchParams.get("host") === "true";
  
  const [players, setPlayers] = useState<Player[]>([]);
  const [currentPlayer, setCurrentPlayer] = useState<Player | null>(null);
  const [gameRoom, setGameRoom] = useState<GameRoom | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAddingAI, setIsAddingAI] = useState(false);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [showQRCode, setShowQRCode] = useState(false);

  const loadPlayers = async (currentRoomId: string) => {
    const { data, error } = await supabase
      .from('players')
      .select('*')
      .eq('room_id', currentRoomId)
      .order('joined_at', { ascending: true });

    if (error) {
      toast({
        title: "Error loading players",
        description: error.message,
        variant: "destructive"
      });
      return;
    }

    const playersList = data.map(p => ({
      id: p.id,
      name: p.name,
      score: p.score,
      isHost: p.is_host,
      isAi: p.is_ai || false
    }));
    
    setPlayers(playersList);
    
    // Set current player by user_id (more reliable than name)
    if (user) {
      const current = playersList.find(p => 
        data.find(d => d.id === p.id)?.user_id === user.id
      );
      if (current) {
        setCurrentPlayer(current);
      } else {
        // Fallback: try to find by name if user_id doesn't match
        const fallback = playersList.find(p => p.name === playerName);
        if (fallback) {
          setCurrentPlayer(fallback);
        }
      }
    }
    
    setLoading(false);
  };

  const loadGameRoom = async (currentRoomId: string) => {
    const { data, error } = await supabase
      .from('game_rooms')
      .select('*')
      .eq('id', currentRoomId)
      .maybeSingle();

    if (error) {
      console.error("Error loading game room:", error);
      return;
    }

    if (!data) {
      // Room no longer exists, navigate away
      navigate('/play');
      return;
    }

    setGameRoom(data);
  };

  useEffect(() => {
    if (!roomCode) return;

    let playersChannel: RealtimeChannel;
    let roomChannel: RealtimeChannel;
    let pollInterval: NodeJS.Timeout;

    const setupRealtimeAndLoadRoom = async () => {
      // Wait for auth to be ready
      if (authLoading) {
        return;
      }
      
      if (!user) {
        navigate('/play');
        return;
      }
      const { data: room, error: roomError } = await supabase
        .from('game_rooms')
        .select('id')
        .ilike('join_code', roomCode)
        .maybeSingle();

      if (roomError || !room) {
        toast({
          title: "Room not found",
          description: "This game room doesn't exist",
          variant: "destructive"
        });
        navigate('/play');
        return;
      }

      const currentRoomId = room.id;
      setRoomId(currentRoomId);
      
      await loadPlayers(currentRoomId);
      await loadGameRoom(currentRoomId);

      // Subscribe to player changes
      playersChannel = supabase
        .channel(`players-${currentRoomId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'players',
            filter: `room_id=eq.${currentRoomId}`
          },
          () => {
            loadPlayers(currentRoomId);
          }
        )
        .subscribe();

      // Subscribe to game room changes with better error handling
      roomChannel = supabase
        .channel(`room-updates-${currentRoomId}`, {
          config: {
            broadcast: { self: true }
          }
        })
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'game_rooms',
            filter: `id=eq.${currentRoomId}`
          },
          (payload) => {
            console.log('Game room updated via realtime:', payload);
            if (payload.new) {
              setGameRoom(payload.new as GameRoom);
            }
            loadGameRoom(currentRoomId);
          }
        )
        .subscribe((status, err) => {
          console.log('Room channel status:', status, err ? 'Error:' : '', err);
          if (status === 'CHANNEL_ERROR') {
            console.error('Realtime channel error, reloading room data');
            loadGameRoom(currentRoomId);
          }
        });

      // Polling fallback - check for updates every 2 seconds
      pollInterval = setInterval(() => {
        loadPlayers(currentRoomId);
        loadGameRoom(currentRoomId);
      }, 2000);
    };

    setupRealtimeAndLoadRoom();

    return () => {
      if (playersChannel) supabase.removeChannel(playersChannel);
      if (roomChannel) supabase.removeChannel(roomChannel);
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [roomCode, toast, navigate, user, authLoading]);

  // Handle AI player topic selections when phase changes to topic_selection
  useEffect(() => {
    if (!gameRoom || gameRoom.game_phase !== 'topic_selection') return;

    const handleAITopicSelection = async () => {
      const aiPlayers = players.filter(p => p.isAi);
      
      // Process all AI topic selections in parallel for speed
      await Promise.all(
        aiPlayers.map(async (aiPlayer) => {
          try {
            await supabase.functions.invoke('ai-player-topic-selection', {
              body: {
                playerId: aiPlayer.id,
                roomId: gameRoom.id,
                round: gameRoom.current_round
              }
            });
          } catch (error) {
            console.error('Error handling AI topic selection:', error);
          }
        })
      );
    };

    handleAITopicSelection();
  }, [gameRoom?.game_phase, gameRoom?.current_round]);

  // Handle AI player guesses when phase changes to guessing
  useEffect(() => {
    if (!gameRoom || gameRoom.game_phase !== 'guessing' || !gameRoom.current_vip_id) return;

    const handleAIGuesses = async () => {
      const aiPlayers = players.filter(p => p.isAi && p.id !== gameRoom.current_vip_id);
      
      if (aiPlayers.length === 0) return;

      // Process all AI guesses in parallel for speed
      await Promise.all(
        aiPlayers.map(async (aiPlayer) => {
          try {
            await supabase.functions.invoke('ai-player-guess', {
              body: {
                playerId: aiPlayer.id,
                roomId: gameRoom.id,
                round: gameRoom.current_round,
                vipPlayerId: gameRoom.current_vip_id
              }
            });
          } catch (error) {
            console.error('Error handling AI guess:', error);
          }
        })
      );
    };

    // Only trigger once per phase/vip/round combination
    handleAIGuesses();
  }, [gameRoom?.game_phase, gameRoom?.current_vip_id, gameRoom?.current_round]);

  // Reload players when game finishes to ensure we have latest scores
  useEffect(() => {
    if (gameRoom?.game_phase === 'finished' && roomId) {
      loadPlayers(roomId);
    }
  }, [gameRoom?.game_phase, roomId]);

  const copyRoomCode = () => {
    const joinUrl = `${window.location.origin}/play?code=${roomCode}`;
    navigator.clipboard.writeText(joinUrl);
    toast({
      title: "Join link copied!",
      description: "Share this link with your friends to join",
    });
  };

  const getJoinUrl = () => {
    return `${window.location.origin}/play?code=${roomCode}`;
  };

  const startGame = async () => {
    if (!roomId || !roomCode) return;
    
    try {
      // Reset all player scores to 0 for the new game
      const { error: scoreResetError } = await supabase
        .from('players')
        .update({ score: 0 })
        .eq('room_id', roomId);

      if (scoreResetError) throw scoreResetError;

      // Update game room status
      const { error } = await supabase
        .from('game_rooms')
        .update({ 
          status: 'playing',
          game_phase: 'topic_selection',
          current_round: 1
        })
        .eq('id', roomId);

      if (error) throw error;
      
      // Immediately reload the game room to update UI
      await loadGameRoom(roomId);
      
      toast({
        title: "Game Started!",
        description: "Everyone, select your topic and order your like list!"
      });
    } catch (error: any) {
      toast({
        title: "Error starting game",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const addAiPlayer = async () => {
    if (!roomCode || !roomId) return;
    setIsAddingAI(true);

    try {
      const { count } = await supabase
        .from('players')
        .select('*', { count: 'exact', head: true })
        .eq('room_id', roomId);

      if (count && count >= 6) {
        throw new Error("Room is full (maximum 6 players)");
      }

      const aiCount = players.filter(p => p.isAi).length;
      if (aiCount >= 5) {
        throw new Error("Maximum 5 AI players allowed");
      }

      const aiNames = ["Bot Alice", "Bot Bob", "Bot Charlie", "Bot Diana", "Bot Eve"];
      const usedNames = players.map(p => p.name);
      const availableNames = aiNames.filter(name => !usedNames.includes(name));
      
      if (availableNames.length === 0) {
        throw new Error("All AI player slots are taken");
      }

      const aiName = availableNames[0];

      const { error: playerError } = await supabase
        .from('players')
        .insert({
          room_id: roomId,
          name: aiName,
          is_host: false,
          is_ai: true,
          user_id: null,
          score: 0
        });

      if (playerError) throw playerError;

      await loadPlayers(roomId);

      toast({
        title: "AI Player Added!",
        description: `${aiName} has joined the game`,
      });
    } catch (error: any) {
      toast({
        title: "Error adding AI player",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsAddingAI(false);
    }
  };

  const removeAiPlayer = async (playerId: string, playerName: string) => {
    if (!roomId) return;

    try {
      const { error: deleteError } = await supabase
        .from('players')
        .delete()
        .eq('id', playerId)
        .eq('is_ai', true);

      if (deleteError) throw deleteError;

      await loadPlayers(roomId);

      toast({
        title: "AI Player Removed",
        description: `${playerName} has left the game`,
      });
    } catch (error: any) {
      toast({
        title: "Error removing AI player",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  if (loading || authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-[hsl(var(--knowsy-purple)/.1)] flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[hsl(var(--knowsy-blue))] mx-auto mb-4"></div>
          <p className="font-body text-muted-foreground">Loading game...</p>
        </div>
      </div>
    );
  }

  // Waiting lobby
  if (!gameRoom || gameRoom.game_phase === 'waiting') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-[hsl(var(--knowsy-purple)/.1)]">
        <Header />
        <main className="container mx-auto px-4 pt-24 md:pt-32 pb-12 md:pb-20">
          <div className="max-w-3xl mx-auto">
            <Card className="border-2">
              <CardHeader className="text-center space-y-6">
                <div>
                  <p className="font-body text-sm text-muted-foreground mb-3">
                    Share this code with friends to join
                  </p>
                  <div className="inline-flex items-center gap-2 sm:gap-3 bg-gradient-to-r from-[hsl(var(--knowsy-blue)/.1)] to-[hsl(var(--knowsy-purple)/.1)] px-3 sm:px-6 md:px-8 py-3 md:py-4 rounded-xl border-2 border-[hsl(var(--knowsy-blue))] max-w-full">
                    <span className="font-heading text-xl sm:text-2xl md:text-3xl lg:text-4xl tracking-wide sm:tracking-wider bg-gradient-to-r from-[hsl(var(--knowsy-blue))] to-[hsl(var(--knowsy-purple))] bg-clip-text text-transparent break-all">
                      {roomCode}
                    </span>
                    <div className="flex gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={copyRoomCode}
                        className="hover:bg-[hsl(var(--knowsy-blue)/.2)]"
                      >
                        <Copy className="w-4 h-4 sm:w-5 sm:h-5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowQRCode(true)}
                        className="hover:bg-[hsl(var(--knowsy-blue)/.2)]"
                      >
                        <QrCode className="w-4 h-4 sm:w-5 sm:h-5" />
                      </Button>
                    </div>
                  </div>
                </div>
                <div>
                  <CardTitle className="font-heading text-2xl sm:text-3xl mb-2">Waiting for Players</CardTitle>
                  <p className="font-body text-sm sm:text-base text-muted-foreground">
                    Minimum 2 players needed to start
                  </p>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 mb-4">
                    <Users className="w-5 h-5 text-[hsl(var(--knowsy-blue))]" />
                    <h3 className="font-heading text-xl">Players ({players.length}/6)</h3>
                  </div>
                  {players.map((player) => (
                    <div 
                      key={player.id}
                      className="flex items-center justify-between p-4 bg-muted rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-r from-[hsl(var(--knowsy-blue))] to-[hsl(var(--knowsy-purple))] flex items-center justify-center">
                          {player.isAi ? (
                            <Bot className="w-5 h-5 text-white" />
                          ) : (
                            <span className="text-white font-heading">{player.name[0]}</span>
                          )}
                        </div>
                        <span className="font-body font-medium">{player.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {player.isHost && (
                          <Badge variant="secondary" className="font-body">Host</Badge>
                        )}
                        {player.isAi && (
                          <Badge variant="outline" className="font-body flex items-center gap-1">
                            <Bot className="w-3 h-3" />
                            AI
                          </Badge>
                        )}
                        {isHost && player.isAi && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeAiPlayer(player.id, player.name)}
                            className="h-8 w-8 p-0 hover:bg-destructive/10 hover:text-destructive"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {isHost && (
                  <div className="space-y-3">
                    <Button
                      variant="outline"
                      size="lg"
                      className="w-full"
                      onClick={addAiPlayer}
                      disabled={players.length >= 6 || players.filter(p => p.isAi).length >= 5 || isAddingAI}
                    >
                      <Bot className="w-5 h-5" />
                      {isAddingAI ? "Adding..." : "Add AI Player"}
                    </Button>
                    <Button
                      variant="hero"
                      size="lg"
                      className="w-full"
                      onClick={startGame}
                      disabled={players.length < 2}
                    >
                      <Play className="w-5 h-5" />
                      Start Game
                    </Button>
                  </div>
                )}

                {!isHost && (
                  <div className="text-center font-body text-muted-foreground">
                    Waiting for host to start the game...
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </main>

        <Dialog open={showQRCode} onOpenChange={setShowQRCode}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="font-heading text-center">Scan to Join Game</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col items-center gap-4 py-4">
              <div className="bg-white p-4 rounded-lg">
                <QRCodeSVG value={getJoinUrl()} size={256} level="H" />
              </div>
              <p className="font-body text-sm text-muted-foreground text-center">
                Scan this QR code to join the game
              </p>
              <p className="font-body text-xs text-muted-foreground text-center max-w-xs">
                Room Code: <span className="font-semibold">{roomCode}</span>
              </p>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // Topic Selection Phase
  if (gameRoom.game_phase === 'topic_selection') {
    return (
      <TopicSelectionPhase 
        roomId={roomId!}
        currentPlayer={currentPlayer}
        players={players}
        currentRound={gameRoom.current_round}
        isHost={isHost}
      />
    );
  }

  // Guessing Phase
  if (gameRoom.game_phase === 'guessing') {
    const vipPlayer = players.find(p => p.id === gameRoom.current_vip_id);
    
    return (
      <GuessingPhase
        roomId={roomId!}
        currentPlayer={currentPlayer}
        vipPlayer={vipPlayer ?? null}
        players={players}
        currentRound={gameRoom.current_round}
        isHost={isHost}
      />
    );
  }

  // Scoring Phase
  if (gameRoom.game_phase === 'scoring') {
    return (
      <ScoringPhase
        roomId={roomId!}
        gameRoom={gameRoom}
        players={players}
        isHost={isHost}
      />
    );
  }

  // Game finished
  if (gameRoom.game_phase === 'finished') {
    const sortedPlayers = [...players].sort((a, b) => b.score - a.score);
    const winner = sortedPlayers[0];
    
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-[hsl(var(--knowsy-yellow)/.1)] to-[hsl(var(--knowsy-purple)/.1)]">
        <Header />
        <main className="container mx-auto px-4 pt-32 pb-20">
          <div className="max-w-2xl mx-auto text-center">
            <Card className="border-2 border-[hsl(var(--knowsy-yellow))]">
              <CardHeader>
                <div className="w-24 h-24 rounded-full bg-gradient-to-r from-[hsl(var(--knowsy-yellow))] to-[hsl(var(--knowsy-red))] flex items-center justify-center mx-auto mb-6">
                  <Trophy className="w-12 h-12 text-white" />
                </div>
                <CardTitle className="font-heading text-4xl mb-4">Game Over!</CardTitle>
                <CardDescription className="text-xl">
                  <span className="font-heading text-[hsl(var(--knowsy-blue))] text-2xl">{winner.name}</span>
                  <br />
                  wins with {winner.score} points!
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-3">
                  <h3 className="font-heading text-xl mb-4">Final Scores</h3>
                  {sortedPlayers.map((player, idx) => (
                    <div 
                      key={player.id}
                      className="flex items-center justify-between p-4 bg-muted rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-heading text-2xl text-muted-foreground w-8">
                          {idx + 1}.
                        </span>
                        <span className="font-body font-medium">{player.name}</span>
                      </div>
                      <span className="font-heading text-xl text-[hsl(var(--knowsy-blue))]">
                        {player.score} pts
                      </span>
                    </div>
                  ))}
                </div>
                
                <Button
                  variant="hero"
                  size="lg"
                  className="w-full"
                  onClick={() => navigate('/play')}
                >
                  Back to Lobby
                </Button>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  return null;
};

export default GameRoom;
