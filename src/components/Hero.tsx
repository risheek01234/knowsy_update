import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sparkles, Users, Trophy } from "lucide-react";
import heroBanner from "@/assets/hero-banner.jpg";
import { useTranslation } from "react-i18next";
const Hero = () => {
  const { t } = useTranslation();
  return <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-20">
      {/* Animated background */}
      <div className="absolute inset-0 bg-gradient-to-br from-[hsl(var(--knowsy-blue))]/20 via-background to-[hsl(var(--knowsy-purple))]/20" />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          {/* Left column - Text content */}
            <div className="space-y-8 animate-fade-in my-[20px]">
              <div className="inline-block">
                <span className="bg-gradient-to-r from-[hsl(var(--knowsy-yellow))] to-[hsl(var(--knowsy-red))] text-foreground px-6 rounded-full font-heading text-sm animate-bounce-slow mx-0 py-[8px] my-0">
                  {t('hero.badge')}
                </span>
              </div>
              
              <h1 className="font-heading text-5xl md:text-7xl leading-tight">
                <span className="bg-gradient-to-r from-[hsl(var(--knowsy-blue))] via-[hsl(var(--knowsy-purple))] to-[hsl(var(--knowsy-red))] bg-clip-text text-transparent">
                  {t('hero.title1')}
                </span>
                <br />
                <span className="text-foreground">{t('hero.title2')}</span>
              </h1>
              
              <p className="text-xl text-muted-foreground font-body max-w-lg">
                {t('hero.description')}
              </p>
            
              <div className="flex flex-wrap gap-4">
                <Link to="/play">
                  <Button variant="hero" size="lg" className="group">
                    {t('hero.startPlaying')}
                    <Sparkles className="ml-2 w-5 h-5 group-hover:animate-wiggle" />
                  </Button>
                </Link>
              </div>
            
            {/* Stats */}
              <div className="flex gap-8 pt-8 border-t border-border">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-primary" />
                    <span className="font-heading text-3xl">2-6</span>
                  </div>
                  <p className="text-sm text-muted-foreground font-body">{t('hero.players')}</p>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-secondary" />
                    <span className="font-heading text-3xl">30</span>
                  </div>
                  <p className="text-sm text-muted-foreground font-body">{t('hero.pointsToWin')}</p>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-accent" />
                    <span className="font-heading text-3xl">∞</span>
                  </div>
                  <p className="text-sm text-muted-foreground font-body">{t('hero.topics')}</p>
                </div>
              </div>
          </div>
          
          {/* Right column - Hero image */}
            <div className="relative animate-float">
              <div className="relative rounded-3xl overflow-hidden shadow-2xl transform hover:scale-105 transition-transform duration-500">
                <img src={heroBanner} alt={t('hero.heroImageAlt')} className="w-full h-auto" />
                <div className="absolute inset-0 bg-gradient-to-t from-background/60 to-transparent" />
              </div>
            
            {/* Floating cards decoration */}
            <div className="absolute -top-4 -right-4 bg-gradient-to-br from-[hsl(var(--knowsy-yellow))] to-[hsl(var(--knowsy-red))] w-24 h-32 rounded-xl shadow-xl animate-wiggle opacity-80" />
            <div className="absolute -bottom-4 -left-4 bg-gradient-to-br from-[hsl(var(--knowsy-green))] to-[hsl(var(--knowsy-blue))] w-24 h-32 rounded-xl shadow-xl animate-wiggle animation-delay-500 opacity-80" />
          </div>
        </div>
      </div>
    </section>;
};
export default Hero;