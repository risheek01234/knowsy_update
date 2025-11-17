import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Features from "@/components/Features";
import HowToPlay from "@/components/HowToPlay";
import CTA from "@/components/CTA";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Users, Sparkles, Trophy, Heart } from "lucide-react";
import { useTranslation } from "react-i18next";

const Index = () => {
  const { t } = useTranslation();
  
  const faqs = [
    {
      question: t('faq.q1'),
      answer: t('faq.a1')
    },
    {
      question: t('faq.q2'),
      answer: t('faq.a2')
    },
    {
      question: t('faq.q3'),
      answer: t('faq.a3')
    },
    {
      question: t('faq.q4'),
      answer: t('faq.a4')
    },
    {
      question: t('faq.q5'),
      answer: t('faq.a5')
    }
  ];
  return (
    <div className="min-h-screen">
      <Header />
      <div className="pt-16">
        <Hero />
        <Features />
        
        {/* Game Overview Section */}
        <section className="py-12">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="font-heading text-4xl md:text-5xl mb-4">
                <span className="bg-gradient-to-r from-[hsl(var(--knowsy-blue))] via-[hsl(var(--knowsy-purple))] to-[hsl(var(--knowsy-red))] bg-clip-text text-transparent">
                  {t('gameOverview.title')}
                </span>
              </h2>
              <p className="text-xl text-muted-foreground font-body">
                {t('gameOverview.subtitle')}
              </p>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="text-center">
                <CardContent className="pt-6 space-y-3">
                  <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-[hsl(var(--knowsy-blue))] to-[hsl(var(--knowsy-purple))] flex items-center justify-center">
                    <Users className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="font-heading text-xl">{t('gameOverview.players')}</h3>
                  <p className="font-body text-muted-foreground text-sm">{t('gameOverview.playersDesc')}</p>
                </CardContent>
              </Card>

              <Card className="text-center">
                <CardContent className="pt-6 space-y-3">
                  <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-[hsl(var(--knowsy-purple))] to-[hsl(var(--knowsy-red))] flex items-center justify-center">
                    <Sparkles className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="font-heading text-xl">{t('gameOverview.topics')}</h3>
                  <p className="font-body text-muted-foreground text-sm">{t('gameOverview.topicsDesc')}</p>
                </CardContent>
              </Card>

              <Card className="text-center">
                <CardContent className="pt-6 space-y-3">
                  <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-[hsl(var(--knowsy-red))] to-[hsl(var(--knowsy-yellow))] flex items-center justify-center">
                    <Trophy className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="font-heading text-xl">{t('gameOverview.points')}</h3>
                  <p className="font-body text-muted-foreground text-sm">{t('gameOverview.pointsDesc')}</p>
                </CardContent>
              </Card>

              <Card className="text-center">
                <CardContent className="pt-6 space-y-3">
                  <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-[hsl(var(--knowsy-yellow))] to-[hsl(var(--knowsy-green))] flex items-center justify-center">
                    <Heart className="w-8 h-8 text-white" />
                  </div>
                  <h3 className="font-heading text-xl">{t('gameOverview.easySetup')}</h3>
                  <p className="font-body text-muted-foreground text-sm">{t('gameOverview.easySetupDesc')}</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <HowToPlay />
        
        {/* FAQ Section */}
        <section className="py-24 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="font-heading text-4xl md:text-5xl mb-4">
                <span className="bg-gradient-to-r from-[hsl(var(--knowsy-blue))] to-[hsl(var(--knowsy-purple))] bg-clip-text text-transparent">
                  {t('faq.title')}
                </span>
              </h2>
              <p className="text-xl text-muted-foreground font-body">
                {t('faq.subtitle')}
              </p>
            </div>

            <div className="max-w-3xl mx-auto">
              <Accordion type="single" collapsible className="space-y-4">
                {faqs.map((faq, index) => (
                  <AccordionItem key={index} value={`item-${index}`} className="bg-background rounded-lg border px-6">
                    <AccordionTrigger className="font-heading text-lg hover:no-underline">
                      {faq.question}
                    </AccordionTrigger>
                    <AccordionContent className="font-body text-muted-foreground">
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </div>
        </section>
        
        <CTA />
        <Footer />
      </div>
    </div>
  );
};

export default Index;
