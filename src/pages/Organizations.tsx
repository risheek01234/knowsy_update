import { Link } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Building2, Users, TrendingUp, Heart, Shield, Zap } from "lucide-react";

const benefits = [
  {
    icon: Users,
    title: "Team Building",
    description: "Strengthen bonds between team members through fun, interactive gameplay that encourages connection."
  },
  {
    icon: TrendingUp,
    title: "Boost Engagement",
    description: "Increase participation and enthusiasm during meetings, retreats, and virtual gatherings."
  },
  {
    icon: Heart,
    title: "Build Culture",
    description: "Create lasting memories and inside jokes that contribute to a positive company culture."
  },
  {
    icon: Shield,
    title: "Safe & Inclusive",
    description: "Appropriate for all audiences with customizable topics that respect everyone's boundaries."
  },
  {
    icon: Zap,
    title: "Quick Setup",
    description: "No installation required. Start playing in minutes with any group size."
  },
  {
    icon: Building2,
    title: "Custom Branding",
    description: "Enterprise plans include custom branding options to match your organization's identity."
  }
];

const Organizations = () => {
  return (
    <div className="min-h-screen">
      <Header />
      
      {/* Hero Section */}
      <section className="pt-32 pb-16 overflow-hidden relative">
        <div className="absolute inset-0 bg-gradient-to-br from-[hsl(var(--knowsy-blue))]/10 via-background to-[hsl(var(--knowsy-purple))]/10" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="text-center max-w-4xl mx-auto space-y-6">
            <div className="inline-block mb-4">
              <span className="bg-gradient-to-r from-[hsl(var(--knowsy-yellow))] to-[hsl(var(--knowsy-red))] text-foreground px-6 py-2 rounded-full font-heading text-sm">
                🏢 For Teams & Organizations
              </span>
            </div>
            <h1 className="font-heading text-5xl md:text-6xl">
              <span className="bg-gradient-to-r from-[hsl(var(--knowsy-blue))] via-[hsl(var(--knowsy-purple))] to-[hsl(var(--knowsy-red))] bg-clip-text text-transparent">
                Bring Your Team Together
              </span>
            </h1>
            <p className="text-xl text-muted-foreground font-body">
              Transform your team meetings, retreats, and virtual gatherings with Knowsy. 
              Build stronger connections through interactive gameplay that everyone will love.
            </p>
            <div className="flex flex-wrap gap-4 justify-center pt-6">
              <Link to="/apply">
                <Button variant="hero" size="lg">
                  Apply Now
                </Button>
              </Link>
              <Button variant="outline" size="lg">
                Contact Sales
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Grid */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="font-heading text-4xl md:text-5xl mb-4">
              <span className="bg-gradient-to-r from-[hsl(var(--knowsy-blue))] to-[hsl(var(--knowsy-purple))] bg-clip-text text-transparent">
                Why Organizations Choose Knowsy
              </span>
            </h2>
            <p className="text-xl text-muted-foreground font-body max-w-2xl mx-auto">
              Trusted by teams worldwide to create memorable experiences
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {benefits.map((benefit, index) => (
              <Card key={index} className="group hover:shadow-lg transition-all duration-300">
                <CardContent className="p-6 space-y-4">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[hsl(var(--knowsy-blue))] to-[hsl(var(--knowsy-purple))] flex items-center justify-center group-hover:scale-110 transition-transform">
                    <benefit.icon className="w-7 h-7 text-white" />
                  </div>
                  <h3 className="font-heading text-2xl">{benefit.title}</h3>
                  <p className="font-body text-muted-foreground">{benefit.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Use Cases */}
      <section className="py-24 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="font-heading text-4xl md:text-5xl mb-4">
              <span className="bg-gradient-to-r from-[hsl(var(--knowsy-yellow))] to-[hsl(var(--knowsy-red))] bg-clip-text text-transparent">
                Perfect For Every Occasion
              </span>
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <Card>
              <CardContent className="p-6 space-y-3">
                <h3 className="font-heading text-xl">Team Meetings</h3>
                <p className="font-body text-muted-foreground">Break the ice and energize your weekly meetings with a quick round of Knowsy</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 space-y-3">
                <h3 className="font-heading text-xl">Company Retreats</h3>
                <p className="font-body text-muted-foreground">Create lasting memories and inside jokes during off-site gatherings</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 space-y-3">
                <h3 className="font-heading text-xl">Virtual Events</h3>
                <p className="font-body text-muted-foreground">Keep remote teams engaged with interactive gameplay that works anywhere</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 space-y-3">
                <h3 className="font-heading text-xl">Onboarding</h3>
                <p className="font-body text-muted-foreground">Help new hires get to know their teammates in a fun, low-pressure way</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 space-y-3">
                <h3 className="font-heading text-xl">Happy Hours</h3>
                <p className="font-body text-muted-foreground">Add structure and excitement to your casual team gatherings</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6 space-y-3">
                <h3 className="font-heading text-xl">Training Sessions</h3>
                <p className="font-body text-muted-foreground">Lighten the mood and boost participation during training days</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <Card className="bg-gradient-to-br from-[hsl(var(--knowsy-blue))]/20 to-[hsl(var(--knowsy-purple))]/20 border-2">
            <CardContent className="p-12 text-center space-y-6">
              <h2 className="font-heading text-4xl md:text-5xl">
                Ready to Transform Your Team?
              </h2>
              <p className="text-xl text-muted-foreground font-body max-w-2xl mx-auto">
                Join hundreds of organizations using Knowsy to build stronger, more connected teams.
              </p>
              <div className="flex flex-wrap gap-4 justify-center pt-4">
                <Link to="/apply">
                  <Button variant="hero" size="lg">
                    Apply Now
                  </Button>
                </Link>
                <Button variant="outline" size="lg">
                  Talk to Sales
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Organizations;
