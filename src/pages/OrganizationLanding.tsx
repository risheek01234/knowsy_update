import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Users, Sparkles, Trophy, Heart } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import OrganizationHeader from "@/components/organization/OrganizationHeader";
import OrganizationFooter from "@/components/organization/OrganizationFooter";
import heroImage from "@/assets/hero-banner.jpg";

interface Organization {
  id: string;
  name: string;
  slug: string;
  description?: string;
  logo_url?: string;
  primary_color?: string;
  secondary_color?: string;
  font_family?: string;
  custom_content?: string;
  status: string;
}

const OrganizationLanding = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadOrganization = async () => {
      if (!slug) return;

      const { data, error } = await supabase
        .from('organizations')
        .select('*')
        .eq('slug', slug)
        .maybeSingle();

      if (error || !data) {
        toast({
          title: "Organization not found",
          variant: "destructive"
        });
        navigate('/');
        return;
      }

      if (data.status !== 'approved') {
        toast({
          title: "Organization not available",
          variant: "destructive"
        });
        navigate('/');
        return;
      }

      setOrganization(data);

      // Apply custom branding
      if (data.primary_color) {
        document.documentElement.style.setProperty('--org-primary', data.primary_color);
      }
      if (data.secondary_color) {
        document.documentElement.style.setProperty('--org-secondary', data.secondary_color);
      }
      if (data.font_family) {
        document.documentElement.style.setProperty('--org-font', data.font_family);
      }

      setLoading(false);
    };

    loadOrganization();
  }, [slug, navigate, toast]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!organization) return null;

  return (
    <div className="min-h-screen" style={{ fontFamily: organization.font_family || 'inherit' }}>
      <OrganizationHeader organization={organization} />
      
      <div className="pt-16">
        {/* Hero Section */}
        <section className="relative py-20 md:py-32 overflow-hidden">
          <div 
            className="absolute inset-0 bg-cover bg-center opacity-20"
            style={{ backgroundImage: `url(${heroImage})` }}
          />
          <div className="container mx-auto px-4 relative z-10">
            <div className="max-w-3xl mx-auto text-center space-y-6">
              {organization.logo_url && (
                <img 
                  src={organization.logo_url} 
                  alt={organization.name}
                  className="h-24 w-auto mx-auto mb-6"
                />
              )}
              <h1 
                className="text-5xl md:text-6xl font-bold mb-6"
                style={{ 
                  fontFamily: organization.font_family || 'inherit',
                  color: organization.primary_color || 'inherit'
                }}
              >
                {organization.name}
              </h1>
              {organization.description && (
                <p className="text-xl text-muted-foreground mb-8">
                  {organization.description}
                </p>
              )}
              {organization.custom_content && (
                <div className="prose max-w-none mb-8 text-muted-foreground">
                  {organization.custom_content}
                </div>
              )}
              <Button 
                size="lg"
                onClick={() => navigate(`/org/${slug}/play`)}
                className="text-lg px-8 py-6"
                style={{ 
                  backgroundColor: organization.primary_color,
                  color: 'white'
                }}
              >
                Play Now
              </Button>
            </div>
          </div>
        </section>

        {/* Game Overview Section */}
        <section className="py-16 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 
                className="text-4xl md:text-5xl font-bold mb-4"
                style={{ 
                  fontFamily: organization.font_family || 'inherit',
                  color: organization.primary_color || 'inherit'
                }}
              >
                How It Works
              </h2>
              <p className="text-xl text-muted-foreground">
                A fun game to discover what you really know about each other
              </p>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto">
              <Card className="text-center">
                <CardContent className="pt-6 space-y-3">
                  <div 
                    className="w-16 h-16 mx-auto rounded-full flex items-center justify-center"
                    style={{ backgroundColor: `${organization.primary_color || '#1EAEDB'}20` }}
                  >
                    <Users className="w-8 h-8" style={{ color: organization.primary_color }} />
                  </div>
                  <h3 className="font-bold text-xl">2-6 Players</h3>
                  <p className="text-muted-foreground text-sm">
                    Perfect for small groups and teams
                  </p>
                </CardContent>
              </Card>

              <Card className="text-center">
                <CardContent className="pt-6 space-y-3">
                  <div 
                    className="w-16 h-16 mx-auto rounded-full flex items-center justify-center"
                    style={{ backgroundColor: `${organization.secondary_color || '#33C3F0'}20` }}
                  >
                    <Sparkles className="w-8 h-8" style={{ color: organization.secondary_color }} />
                  </div>
                  <h3 className="font-bold text-xl">Fun Topics</h3>
                  <p className="text-muted-foreground text-sm">
                    Choose from various engaging categories
                  </p>
                </CardContent>
              </Card>

              <Card className="text-center">
                <CardContent className="pt-6 space-y-3">
                  <div 
                    className="w-16 h-16 mx-auto rounded-full flex items-center justify-center"
                    style={{ backgroundColor: `${organization.primary_color || '#1EAEDB'}20` }}
                  >
                    <Trophy className="w-8 h-8" style={{ color: organization.primary_color }} />
                  </div>
                  <h3 className="font-bold text-xl">Score Points</h3>
                  <p className="text-muted-foreground text-sm">
                    Earn points by guessing correctly
                  </p>
                </CardContent>
              </Card>

              <Card className="text-center">
                <CardContent className="pt-6 space-y-3">
                  <div 
                    className="w-16 h-16 mx-auto rounded-full flex items-center justify-center"
                    style={{ backgroundColor: `${organization.secondary_color || '#33C3F0'}20` }}
                  >
                    <Heart className="w-8 h-8" style={{ color: organization.secondary_color }} />
                  </div>
                  <h3 className="font-bold text-xl">Easy Setup</h3>
                  <p className="text-muted-foreground text-sm">
                    Start playing in seconds
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20">
          <div className="container mx-auto px-4 text-center">
            <h2 
              className="text-4xl md:text-5xl font-bold mb-6"
              style={{ 
                fontFamily: organization.font_family || 'inherit',
                color: organization.primary_color || 'inherit'
              }}
            >
              Ready to Play?
            </h2>
            <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Join your friends and discover how well you really know each other!
            </p>
            <Button 
              size="lg"
              onClick={() => navigate(`/org/${slug}/play`)}
              className="text-lg px-8 py-6"
              style={{ 
                backgroundColor: organization.primary_color,
                color: 'white'
              }}
            >
              Get Started
            </Button>
          </div>
        </section>

        <OrganizationFooter primaryColor={organization.primary_color} />
      </div>
    </div>
  );
};

export default OrganizationLanding;
