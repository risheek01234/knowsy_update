import { Link, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

interface OrganizationHeaderProps {
  organization: {
    name: string;
    logo_url?: string;
    slug: string;
    font_family?: string;
    primary_color?: string;
  };
  showStoreLinks?: boolean;
}

const OrganizationHeader = ({ organization, showStoreLinks = true }: OrganizationHeaderProps) => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Check current auth state
    supabase.auth.getSession().then(({ data: { session } }) => {
      setIsLoggedIn(!!session);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsLoggedIn(!!session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate(`/org/${organization.slug}`);
  };

  return (
    <header 
      className="fixed top-0 left-0 right-0 z-50 border-b backdrop-blur-sm"
      style={{ 
        backgroundColor: organization.primary_color ? `${organization.primary_color}15` : 'rgba(255, 255, 255, 0.05)',
        borderBottomColor: organization.primary_color || 'hsl(var(--border))'
      }}
    >
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link 
          to={`/org/${organization.slug}`}
          className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity"
        >
          {organization.logo_url && (
            <img 
              src={organization.logo_url} 
              alt={`${organization.name} logo`}
              className="h-10 w-10 object-contain"
            />
          )}
          <h1 
            className="text-xl font-bold"
            style={{ 
              fontFamily: organization.font_family || 'inherit',
              color: organization.primary_color || 'inherit'
            }}
          >
            {organization.name}
          </h1>
        </Link>
        {showStoreLinks && (
          <nav className="flex items-center gap-6">
            <Link 
              to={`/org/${organization.slug}/store`}
              className="text-foreground/80 hover:text-foreground transition-colors"
            >
              Store
            </Link>
            <Link 
              to={`/org/${organization.slug}/cart`}
              className="text-foreground/80 hover:text-foreground transition-colors"
            >
              Cart
            </Link>
            {isLoggedIn ? (
              <Button 
                variant="ghost"
                onClick={handleLogout}
                className="text-foreground/80 hover:text-foreground"
              >
                Logout
              </Button>
            ) : (
              <Link 
                to={`/org/${organization.slug}/login`}
                className="text-foreground/80 hover:text-foreground transition-colors"
              >
                Login
              </Link>
            )}
          </nav>
        )}
      </div>
    </header>
  );
};

export default OrganizationHeader;
