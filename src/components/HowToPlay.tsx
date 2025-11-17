import { Card, CardContent } from "@/components/ui/card";
import { Trophy, Users } from "lucide-react";

const steps = [
  {
    number: "1",
    title: "VIP Selects Topic",
    description: "The VIP draws a topic card - from favorite ice cream flavors to dream vacations",
  },
  {
    number: "2",
    title: "Rank Your Favorites",
    description: "VIP secretly ranks their top 5 choices while others try to guess",
  },
  {
    number: "3",
    title: "Players Guess",
    description: "Everyone guesses the VIP's preferences in the right order",
  },
  {
    number: "4",
    title: "Reveal & Score",
    description: "Cards are revealed one by one - earn points for correct guesses!",
  },
];

const HowToPlay = () => {
  return (
    <section id="how-to-play" className="py-24 overflow-hidden">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16 space-y-4">
          <h2 className="font-heading text-4xl md:text-5xl">
            <span className="bg-gradient-to-r from-[hsl(var(--knowsy-yellow))] to-[hsl(var(--knowsy-red))] bg-clip-text text-transparent">
              How to Play
            </span>
          </h2>
          <p className="text-xl text-muted-foreground font-body max-w-2xl mx-auto">
            Simple rules, endless fun. Play for 3 rounds!
          </p>
        </div>
        
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Steps */}
          <div className="space-y-6">
            {steps.map((step, index) => (
              <Card 
                key={index}
                className="group hover:shadow-lg transition-all duration-300 border-l-4 border-l-transparent hover:border-l-primary"
              >
                <CardContent className="p-6 flex gap-4">
                  <div className="flex-shrink-0">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[hsl(var(--knowsy-blue))] to-[hsl(var(--knowsy-purple))] flex items-center justify-center font-heading text-2xl text-white group-hover:scale-110 transition-transform">
                      {step.number}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-heading text-xl">{step.title}</h3>
                    <p className="font-body text-muted-foreground">{step.description}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
            
            {/* Scoring */}
            <Card className="bg-gradient-to-br from-[hsl(var(--knowsy-yellow))]/20 to-[hsl(var(--knowsy-red))]/20 border-2">
              <CardContent className="p-6">
                <h3 className="font-heading text-xl mb-4">Scoring</h3>
                <ul className="space-y-2 font-body">
                  <li className="flex items-center gap-2">
                    <span className="font-heading text-2xl text-secondary">2</span>
                    <span>points for favorite or least favorite</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="font-heading text-2xl text-primary">1</span>
                    <span>point for 2nd, 3rd, 4th favorites</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="font-heading text-2xl text-accent">+3</span>
                    <span>bonus for getting all correct!</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="font-heading text-2xl text-destructive">-1</span>
                    <span>if everything is wrong</span>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
          
          {/* Game Interface Mockup */}
          <div className="relative">
            <div className="relative rounded-3xl overflow-hidden shadow-2xl animate-float bg-gradient-to-b from-[hsl(var(--knowsy-blue))]/20 to-[hsl(var(--knowsy-purple))]/20 border border-border p-6">
              {/* Phone Frame */}
              <div className="bg-background rounded-2xl border-8 border-gray-800 overflow-hidden">
                {/* Status Bar */}
                <div className="bg-gray-900 text-white px-4 py-2 text-xs flex justify-between items-center">
                  <span>9:41</span>
                  <div className="flex gap-1">
                    <div className="w-1 h-1 bg-white rounded-full"></div>
                    <div className="w-1 h-1 bg-white rounded-full"></div>
                    <div className="w-1 h-1 bg-white rounded-full"></div>
                  </div>
                </div>

                {/* Game Content */}
                <div className="p-4 space-y-4 min-h-96 bg-gradient-to-br from-background to-muted/50">
                  {/* Round Results Header */}
                  <div className="text-center space-y-1">
                    <h3 className="font-heading text-lg text-primary">Round Results</h3>
                    <p className="font-body text-xs text-muted-foreground">Round 1 of 3</p>
                  </div>

                  {/* Player Scores */}
                  <div className="space-y-2">
                    {[
                      { name: "Bot Bob", points: 5, color: "from-blue-500 to-blue-600" },
                      { name: "Bot Alice", points: 3, color: "from-purple-500 to-purple-600" },
                      { name: "VIP Shiv", points: 7, color: "from-yellow-500 to-orange-500" }
                    ].map((player, idx) => (
                      <div key={idx} className="bg-card rounded-lg p-3 border border-border">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${player.color} flex items-center justify-center text-white text-xs font-heading`}>
                              {idx + 1}
                            </div>
                            <span className="font-heading text-sm">{player.name}</span>
                          </div>
                          <span className="font-heading text-primary text-lg">+{player.points}</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-1.5">
                          <div 
                            className={`bg-gradient-to-r ${player.color} h-1.5 rounded-full`}
                            style={{ width: `${(player.points / 7) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Leaderboard */}
                  <div className="bg-card rounded-lg p-3 border border-border mt-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Trophy className="w-4 h-4 text-yellow-500" />
                      <h4 className="font-heading text-sm">Current Standings</h4>
                    </div>
                    <div className="space-y-2 text-xs">
                      {[
                        { name: "VIP Shiv", total: 12 },
                        { name: "Bot Bob", total: 8 },
                        { name: "Bot Alice", total: 5 }
                      ].map((player, idx) => (
                        <div key={idx} className="flex justify-between items-center">
                          <span className="font-body text-muted-foreground">{player.name}</span>
                          <span className="font-heading text-primary">{player.total}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Action Button */}
                  <button className="w-full bg-gradient-to-r from-[hsl(var(--knowsy-blue))] to-[hsl(var(--knowsy-purple))] text-white rounded-lg py-2 font-heading text-sm mt-4 hover:shadow-lg transition-shadow">
                    Next Round
                  </button>
                </div>
              </div>
            </div>
            
            {/* Decorative elements */}
            <div className="absolute -z-10 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-gradient-to-r from-[hsl(var(--knowsy-blue))]/30 to-[hsl(var(--knowsy-purple))]/30 blur-3xl rounded-full" />
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowToPlay;
