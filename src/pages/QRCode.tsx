import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { List, Image as ImageIcon, Loader2, ChevronDown, ChevronUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface Topic {
  id: string;
  name: string;
  category: string;
}

interface TopicItem {
  id: string;
  name: string;
  topic_id: string;
  image_url?: string | null;
}

const QRCode = () => {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [topicItems, setTopicItems] = useState<Record<string, TopicItem[]>>({});
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [expandedTopics, setExpandedTopics] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadTopicsAndItems();
  }, []);

  const loadTopicsAndItems = async () => {
    try {
      // Load all Knowsy topics
      const { data: topicsData, error: topicsError } = await supabase
        .from('topics')
        .select('*')
        .order('category', { ascending: true })
        .order('name', { ascending: true });

      if (topicsError) throw topicsError;

      setTopics(topicsData || []);

      // Load all topic items
      const { data: itemsData, error: itemsError } = await supabase
        .from('topic_items')
        .select('*')
        .order('name', { ascending: true });

      if (itemsError) throw itemsError;

      // Group items by topic_id
      const itemsByTopic: Record<string, TopicItem[]> = {};
      itemsData?.forEach((item) => {
        if (!itemsByTopic[item.topic_id]) {
          itemsByTopic[item.topic_id] = [];
        }
        itemsByTopic[item.topic_id].push(item);
      });

      setTopicItems(itemsByTopic);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const categoryColors: Record<string, string> = {
    'Food': 'hsl(var(--knowsy-red))',
    'Travel': 'hsl(var(--knowsy-blue))',
    'Entertainment': 'hsl(var(--knowsy-purple))',
    'Technology': 'hsl(var(--knowsy-yellow))',
    'Sports': 'hsl(var(--knowsy-blue))',
    'Lifestyle': 'hsl(var(--knowsy-purple))'
  };

  const categories = ['all', ...Array.from(new Set(topics.map(t => t.category)))];
  const filteredTopics = selectedCategory === 'all' 
    ? topics 
    : topics.filter(t => t.category === selectedCategory);

  const toggleTopic = (topicId: string) => {
    setExpandedTopics(prev => {
      const newSet = new Set(prev);
      if (newSet.has(topicId)) {
        newSet.delete(topicId);
      } else {
        newSet.add(topicId);
      }
      return newSet;
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-[hsl(var(--knowsy-blue)/.1)] to-[hsl(var(--knowsy-purple)/.1)] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin mx-auto mb-4" style={{ color: 'hsl(var(--knowsy-blue))' }} />
          <p className="text-muted-foreground">Loading Knowsy Topics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-[hsl(var(--knowsy-blue)/.1)] to-[hsl(var(--knowsy-purple)/.1)]">
      <div className="container mx-auto px-4 py-8 md:py-12">
        {/* Header */}
        <div className="text-center mb-8 md:mb-12">
          <h1 className="font-heading text-4xl md:text-5xl lg:text-6xl mb-4">
            Knowsy Topics
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
            Explore all available topics and items for your board game
          </p>
        </div>

        {/* Category Filter */}
        <div className="mb-8">
          <Tabs value={selectedCategory} onValueChange={setSelectedCategory} className="w-full">
            <TabsList className="w-full flex flex-wrap justify-center gap-2 h-auto p-2">
              {categories.map((category) => (
                <TabsTrigger 
                  key={category} 
                  value={category}
                  className="capitalize px-4 py-2"
                >
                  {category}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        {/* Topics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTopics.map((topic) => {
            const items = topicItems[topic.id] || [];
            const categoryColor = categoryColors[topic.category] || 'hsl(var(--primary))';

            return (
              <Card key={topic.id} className="border-2 hover:shadow-lg transition-shadow">
                <CardHeader 
                  className="cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => toggleTopic(topic.id)}
                >
                  <div className="flex items-center justify-between mb-2">
                    <Badge 
                      variant="outline" 
                      style={{ 
                        borderColor: categoryColor,
                        color: categoryColor 
                      }}
                    >
                      {topic.category}
                    </Badge>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <List className="w-4 h-4" />
                      <span>{items.length} items</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-xl">{topic.name}</CardTitle>
                    <Button variant="ghost" size="sm" className="shrink-0">
                      {expandedTopics.has(topic.id) ? (
                        <ChevronUp className="h-5 w-5" />
                      ) : (
                        <ChevronDown className="h-5 w-5" />
                      )}
                    </Button>
                  </div>
                </CardHeader>
                {expandedTopics.has(topic.id) && (
                  <CardContent>
                    {items.length > 0 ? (
                      <div className="space-y-2">
                        {items.map((item, idx) => (
                          <div 
                            key={item.id} 
                            className="flex items-center gap-2 p-2 rounded bg-muted/50"
                          >
                            {item.image_url ? (
                              <img 
                                src={item.image_url} 
                                alt={item.name}
                                className="w-10 h-10 object-cover rounded shrink-0"
                              />
                            ) : (
                              <div className="w-10 h-10 bg-muted rounded flex items-center justify-center shrink-0">
                                <ImageIcon className="w-5 h-5 text-muted-foreground/40" />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{item.name}</p>
                            </div>
                            <span className="text-xs text-muted-foreground shrink-0">
                              #{idx + 1}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        No items available
                      </p>
                    )}
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>

        {filteredTopics.length === 0 && (
          <div className="text-center py-12">
            <p className="text-lg text-muted-foreground">
              No topics found in this category
            </p>
          </div>
        )}

        {/* Footer */}
        <div className="mt-12 text-center text-sm text-muted-foreground">
          <p>Scan the QR code on your Knowsy board game to access this page</p>
        </div>
      </div>
    </div>
  );
};

export default QRCode;
