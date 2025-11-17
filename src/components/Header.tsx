import { Link, useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import knowsyLogo from "@/assets/knowsy-logo.png";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { User } from "@supabase/supabase-js";
import { useTranslation } from "react-i18next";
import { LanguageSelector } from "./LanguageSelector";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Menu, ShoppingCart } from "lucide-react";
import { useCart } from "@/contexts/CartContext";

const Header = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [isOrgAdmin, setIsOrgAdmin] = useState(false);
  const [applicationStatus, setApplicationStatus] = useState<string | null>(null);
  const navigate = useNavigate();
  const { totalItems } = useCart();
  
  const isGamePage = location.pathname.startsWith('/play') || 
                     location.pathname.startsWith('/game') || 
                     location.pathname.startsWith('/org');

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser(session.user);
        checkRoles(session.user.id);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser(session.user);
        checkRoles(session.user.id);
      } else {
        setUser(null);
        setUserRole(null);
        setIsOrgAdmin(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const checkRoles = async (userId: string) => {
    // Check for super_admin role
    const { data: roleData } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "super_admin")
      .maybeSingle();

    if (roleData) {
      setUserRole("super_admin");
    }

    // Check for org_admin role
    const { data: orgAdminData } = await supabase
      .from("organization_members")
      .select("role, organization_id")
      .eq("user_id", userId)
      .eq("role", "org_admin")
      .maybeSingle();

    if (orgAdminData) {
      setIsOrgAdmin(true);
    }

    // Check for organization application status
    const { data: orgApplication } = await supabase
      .from("organizations")
      .select("status")
      .eq("created_by", userId)
      .order("created_at", { ascending: false })
      .maybeSingle();

    if (orgApplication && orgApplication.status === "pending") {
      setApplicationStatus("pending");
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <img src={knowsyLogo} alt="Knowsy Logo" className="w-8 h-8 group-hover:scale-110 transition-transform" />
          <span className="font-heading text-2xl bg-gradient-to-r from-[hsl(var(--knowsy-blue))] to-[hsl(var(--knowsy-purple))] bg-clip-text text-transparent">
            Knowsy
          </span>
        </Link>
        
        <nav className="hidden md:flex items-center gap-6">
          {!isGamePage && (
            <>
              <Link to="/store" className="text-foreground hover:text-primary transition-colors font-body text-lg">
                Store
              </Link>
              <Link to="/organizations" className="text-foreground hover:text-primary transition-colors font-body text-lg">
                {t('header.organizations')}
              </Link>
              {user && !userRole && !isOrgAdmin && (
                <Link to="/play" className="text-foreground hover:text-primary transition-colors font-body text-lg">
                  Play Game
                </Link>
              )}
            </>
          )}
        </nav>
        
        <div className="hidden md:flex items-center gap-3">
          <LanguageSelector />
          <Button 
            variant="ghost" 
            size="icon" 
            className="relative"
            onClick={() => navigate('/cart')}
          >
            <ShoppingCart className="w-5 h-5" />
            {totalItems > 0 && (
              <Badge 
                variant="destructive" 
                className="absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center p-0 text-xs"
              >
                {totalItems}
              </Badge>
            )}
          </Button>
          {user ? (
            <>
              {applicationStatus === "pending" && (
                <div className="text-xs bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 px-3 py-1 rounded-full">
                  Application Pending
                </div>
              )}
              {userRole === "super_admin" && (
                <Button
                  variant="ghost"
                  onClick={() => navigate("/super-admin")}
                  className="font-body"
                >
                  {t('header.superAdmin')}
                </Button>
              )}
              {isOrgAdmin && (
                <Button
                  variant="ghost"
                  onClick={() => navigate("/dashboard")}
                  className="font-body"
                >
                  {t('header.dashboard')}
                </Button>
              )}
              <Button variant="ghost" onClick={handleLogout} className="font-body">
                {t('header.logout')}
              </Button>
              {!isGamePage && (
                <Link to="/play">
                  <Button variant="hero" size="lg" className="font-heading">
                    {t('header.playNow')}
                  </Button>
                </Link>
              )}
            </>
          ) : (
            <>
              <Link to="/auth">
                <Button variant="ghost" className="font-body">{t('header.signIn')}</Button>
              </Link>
              {!isGamePage && (
                <Link to="/play">
                  <Button variant="hero" size="lg" className="font-heading">
                    {t('header.playNow')}
                  </Button>
                </Link>
              )}
            </>
          )}
        </div>

        {/* Mobile Menu */}
        <div className="flex md:hidden items-center gap-2">
          <LanguageSelector />
          <Button 
            variant="ghost" 
            size="icon" 
            className="relative"
            onClick={() => navigate('/cart')}
          >
            <ShoppingCart className="w-5 h-5" />
            {totalItems > 0 && (
              <Badge 
                variant="destructive" 
                className="absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center p-0 text-xs"
              >
                {totalItems}
              </Badge>
            )}
          </Button>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[300px] sm:w-[400px]">
              <nav className="flex flex-col gap-4 mt-8">
                {!isGamePage && (
                  <>
                    <Link to="/store" className="text-foreground hover:text-primary transition-colors font-body text-lg">
                      Store
                    </Link>
                    <Link to="/organizations" className="text-foreground hover:text-primary transition-colors font-body text-lg">
                      {t('header.organizations')}
                    </Link>
                  </>
                )}
                {user ? (
                  <>
                    {applicationStatus === "pending" && (
                      <div className="text-xs bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 px-3 py-1 rounded-full">
                        Application Pending
                      </div>
                    )}
                    {userRole === "super_admin" && (
                      <Button
                        variant="ghost"
                        onClick={() => navigate("/super-admin")}
                        className="font-body justify-start"
                      >
                        {t('header.superAdmin')}
                      </Button>
                    )}
                    {isOrgAdmin && (
                      <Button
                        variant="ghost"
                        onClick={() => navigate("/dashboard")}
                        className="font-body justify-start"
                      >
                        {t('header.dashboard')}
                      </Button>
                    )}
                    <Button variant="ghost" onClick={handleLogout} className="font-body justify-start">
                      {t('header.logout')}
                    </Button>
                    {!isGamePage && (
                      <Link to="/play">
                        <Button variant="hero" size="lg" className="font-heading w-full">
                          {t('header.playNow')}
                        </Button>
                      </Link>
                    )}
                  </>
                ) : (
                  <>
                    <Link to="/auth">
                      <Button variant="ghost" className="font-body w-full justify-start">{t('header.signIn')}</Button>
                    </Link>
                    {!isGamePage && (
                      <Link to="/play">
                        <Button variant="hero" size="lg" className="font-heading w-full">
                          {t('header.playNow')}
                        </Button>
                      </Link>
                    )}
                  </>
                )}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
};

export default Header;
