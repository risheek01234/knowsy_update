import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Lightbulb, Heart, TrendingUp, Palette } from "lucide-react";
import { useTranslation } from "react-i18next";


const Features = () => {
  const { t } = useTranslation();
  
  const features = [
    {
      icon: Heart,
      title: t('features.learnAboutFriends'),
      description: t('features.learnAboutFriendsDesc'),
      color: "from-[hsl(var(--knowsy-red))] to-[hsl(var(--knowsy-purple))]",
    },
    {
      icon: Lightbulb,
      title: t('features.brandEngagement'),
      description: t('features.brandEngagementDesc'),
      color: "from-[hsl(var(--knowsy-yellow))] to-[hsl(var(--knowsy-red))]",
    },
    {
      icon: TrendingUp,
      title: t('features.marketResearch'),
      description: t('features.marketResearchDesc'),
      color: "from-[hsl(var(--knowsy-blue))] to-[hsl(var(--knowsy-green))]",
    },
    {
      icon: Palette,
      title: t('features.whiteLabel'),
      description: t('features.whiteLabelDesc'),
      color: "from-[hsl(var(--knowsy-purple))] to-[hsl(var(--knowsy-blue))]",
    },
  ];
  
  return (
    <section className="py-24 bg-muted/30">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16 space-y-4">
          <h2 className="font-heading text-4xl md:text-5xl">
            <span className="bg-gradient-to-r from-[hsl(var(--knowsy-blue))] to-[hsl(var(--knowsy-purple))] bg-clip-text text-transparent">
              {t('features.title')}
            </span>
          </h2>
          <p className="text-xl text-muted-foreground font-body max-w-2xl mx-auto">
            {t('features.subtitle')}
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <Card 
              key={index}
              className="group hover:shadow-xl transition-all duration-300 hover:-translate-y-2 border-2 overflow-hidden"
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${feature.color} opacity-0 group-hover:opacity-10 transition-opacity`} />
              <CardHeader className="relative">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                  <feature.icon className="w-6 h-6 text-white" />
                </div>
                <CardTitle className="font-heading text-xl">{feature.title}</CardTitle>
              </CardHeader>
              <CardContent className="relative">
                <CardDescription className="font-body text-base">
                  {feature.description}
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Features;
