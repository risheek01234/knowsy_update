import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sparkles, ArrowRight } from "lucide-react";

const CTA = () => {
  return (
    <section className="py-24 relative overflow-hidden">
      {/* Gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-[hsl(var(--knowsy-blue))]/20 via-[hsl(var(--knowsy-purple))]/20 to-[hsl(var(--knowsy-red))]/20" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_50%,hsl(var(--knowsy-yellow))_0%,transparent_50%)] opacity-20" />
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <div className="inline-block animate-bounce-slow">
            <Sparkles className="w-16 h-16 text-primary mx-auto" />
          </div>
          
          <h2 className="font-heading text-4xl md:text-6xl leading-tight">
            Ready to Discover
            <br />
            <span className="bg-gradient-to-r from-[hsl(var(--knowsy-yellow))] via-[hsl(var(--knowsy-red))] to-[hsl(var(--knowsy-purple))] bg-clip-text text-transparent">
              How Well You Know Your Friends?
            </span>
          </h2>
          
          <p className="text-xl text-muted-foreground font-body max-w-2xl mx-auto">
            Join thousands of players creating memorable moments and strengthening friendships 
            through the power of play.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
            <Link to="/play">
              <Button variant="hero" size="lg" className="group text-xl">
                Start Your First Game
                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
            <Button variant="outline" size="lg" className="font-body text-lg border-2">
              Create Organization Account
            </Button>
          </div>
          
          <div className="pt-8 flex flex-wrap justify-center gap-8 text-sm text-muted-foreground font-body">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-accent" />
              <span>No download required</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-secondary" />
              <span>Play in minutes</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-primary" />
              <span>Cross-platform</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CTA;
