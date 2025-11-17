import { useState, useEffect } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Plus, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAnonymousAuth } from "@/hooks/use-anonymous-auth";
import OrganizationHeader from "@/components/organization/OrganizationHeader";
import OrganizationFooter from "@/components/organization/OrganizationFooter";

interface Organization {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  primary_color: string;
  secondary_color: string;
  font_family: string;
  custom_content: string | null;
  require_login: boolean;
}

const OrganizationPlay = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, loading: authLoading } = useAnonymousAuth();
  const [searchParams] = useSearchParams();
  
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);
  const [playerName, setPlayerName] = useState("");
  const [roomCode, setRoomCode] = useState(searchParams.get("code") || "");
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);

  useEffect(() => {
    const loadOrganization = async () => {
      if (!slug) {
        navigate('/');
        return;
      }

      const { data, error } = await supabase
        .from('organizations')
        .select('*')
        .eq('slug', slug)
        .eq('status', 'approved')
        .single();

      if (error || !data) {
        toast({
          title: "Organization not found",
          description: "This organization page doesn't exist or isn't approved yet.",
          variant: "destructive"
        });
        navigate('/');
        return;
      }

      setOrganization(data);
      
      // Apply custom branding
      document.documentElement.style.setProperty('--org-primary', data.primary_color);
      document.documentElement.style.setProperty('--org-secondary', data.secondary_color);
      
      setLoading(false);
    };

    loadOrganization();
  }, [slug, navigate, toast]);


  const createRoom = async () => {
    if (!playerName.trim() || !organization || !user) return;

    // Check if login is required (not anonymous)
    if (organization.require_login && user.is_anonymous) {
      toast({
        title: "Login required",
        description: "This organization requires you to be logged in to play.",
        variant: "destructive"
      });
      navigate(`/auth?redirect=/org/${slug}`);
      return;
    }

    setIsCreating(true);
    
    try {
      // Create room linked to organization
      const { data: room, error: roomError } = await supabase
        .from('game_rooms')
        .insert({
          host_name: playerName.trim(),
          status: 'waiting',
          organization_id: organization.id
        })
        .select()
        .single();

      if (roomError || !room) throw roomError || new Error("Failed to create room");

      // Add host as first player with user_id
      const { error: playerError } = await supabase
        .from('players')
        .insert({
          room_id: room.id,
          name: playerName.trim(),
          is_host: true,
          user_id: user.id,
          organization_id: organization.id
        });

      if (playerError) throw playerError;

      navigate(`/org/${slug}/game/${room.join_code}?name=${encodeURIComponent(playerName)}&host=true`);
    } catch (error: any) {
      toast({
        title: "Error creating room",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsCreating(false);
    }
  };

  const joinRoom = async () => {
    if (!playerName.trim() || !roomCode.trim() || !organization || !user) return;

    // Check if login is required (not anonymous)
    if (organization.require_login && user.is_anonymous) {
      toast({
        title: "Login required",
        description: "This organization requires you to be logged in to play.",
        variant: "destructive"
      });
      navigate(`/auth?redirect=/org/${slug}`);
      return;
    }

    setIsJoining(true);
    
    try {
      const normalizedCode = roomCode.trim();
      
      // Use the validation function
      const { data: validation, error: validationError } = await supabase
        .rpc('validate_join_code', { _join_code: normalizedCode });

      if (validationError) throw validationError;
      
      if (!validation || !validation.room_exists) {
        throw new Error("Room not found");
      }

      // Check organization match
      if (validation.organization_id !== organization.id) {
        throw new Error("Room not found for this organization");
      }

      if (validation.user_already_joined) {
        // User already in this room, just navigate
        navigate(`/org/${slug}/game/${normalizedCode}?name=${encodeURIComponent(playerName)}`);
        return;
      }

      if (validation.room_status !== 'waiting') {
        throw new Error("Game already started");
      }

      if ((validation.player_count as number) >= 6) {
        throw new Error("Room is full");
      }

      // Add player with user_id
      const { error: playerError } = await supabase
        .from('players')
        .insert([{
          room_id: validation.room_id as string,
          name: playerName.trim(),
          is_host: false,
          user_id: user.id,
          organization_id: organization.id
        }]);

      if (playerError) {
        // Handle unique constraint violation (user already in room)
        if (playerError.code === '23505') {
          navigate(`/org/${slug}/game/${normalizedCode}?name=${encodeURIComponent(playerName)}`);
          return;
        }
        throw playerError;
      }

      navigate(`/org/${slug}/game/${normalizedCode}?name=${encodeURIComponent(playerName)}`);
    } catch (error: any) {
      toast({
        title: "Error joining room",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsJoining(false);
    }
  };

  if (loading || authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/10">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="font-body text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!organization) {
    return null;
  }

  return (
    <div 
      className="min-h-screen flex flex-col"
      style={{ fontFamily: organization.font_family }}
    >
      <OrganizationHeader organization={organization} />

      <main className="flex-1 container mx-auto px-4 pt-24 pb-12">
        <div className="max-w-4xl mx-auto text-center mb-12">
          <h2 
            className="text-5xl md:text-6xl font-bold mb-4"
            style={{ color: organization.primary_color }}
          >
            Play Knowsy!
          </h2>
          {organization.description && (
            <p className="text-xl text-muted-foreground mb-4">
              {organization.description}
            </p>
          )}
          {organization.custom_content && (
            <div className="text-lg text-muted-foreground mt-4">
              {organization.custom_content}
            </div>
          )}
          {organization.require_login && !user && (
            <p className="text-sm text-yellow-600 dark:text-yellow-500 mt-4">
              Note: This organization requires you to sign in to play
            </p>
          )}
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          <Card className="border-2 hover:border-primary transition-all duration-300 hover:shadow-xl">
            <CardHeader>
              <div 
                className="w-12 h-12 rounded-full flex items-center justify-center mb-4 mx-auto"
                style={{ backgroundColor: organization.primary_color }}
              >
                <Plus className="w-6 h-6 text-white" />
              </div>
              <CardTitle className="text-2xl text-center">Create Room</CardTitle>
              <CardDescription className="text-center">
                Start a new game and invite your friends
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Your Name</label>
                <Input
                  placeholder="Enter your name"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && createRoom()}
                />
              </div>
              <Button 
                size="lg" 
                className="w-full"
                onClick={createRoom}
                disabled={!playerName.trim() || isCreating}
                style={{ 
                  backgroundColor: organization.primary_color,
                  color: 'white'
                }}
              >
                {isCreating ? "Creating..." : "Create Game Room"}
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </CardContent>
          </Card>

          <Card className="border-2 hover:border-primary transition-all duration-300 hover:shadow-xl">
            <CardHeader>
              <div 
                className="w-12 h-12 rounded-full flex items-center justify-center mb-4 mx-auto"
                style={{ backgroundColor: organization.secondary_color }}
              >
                <Users className="w-6 h-6 text-white" />
              </div>
              <CardTitle className="text-2xl text-center">Join Room</CardTitle>
              <CardDescription className="text-center">
                Enter a room code to join your friends
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Your Name</label>
                <Input
                  placeholder="Enter your name"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-2 block">Room Code</label>
                <Input
                  placeholder="e.g., Success5Win3"
                  value={roomCode}
                  onChange={(e) => setRoomCode(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && joinRoom()}
                />
              </div>
              <Button 
                size="lg" 
                className="w-full"
                onClick={joinRoom}
                disabled={!playerName.trim() || !roomCode.trim() || isJoining}
                style={{ 
                  backgroundColor: organization.secondary_color,
                  color: 'white'
                }}
              >
                {isJoining ? "Joining..." : "Join Game Room"}
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
      <OrganizationFooter primaryColor={organization.primary_color} />
    </div>
  );
};

export default OrganizationPlay;
