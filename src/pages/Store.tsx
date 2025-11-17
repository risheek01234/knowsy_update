import { useNavigate, Link } from "react-router-dom";
import { useEffect, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, Star } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useCart } from "@/contexts/CartContext";
import { supabase } from "@/integrations/supabase/client";
import boardGameImg from "@/assets/products/board-game.jpg";
import tShirtImg from "@/assets/products/t-shirt.jpg";
import cardDeckImg from "@/assets/products/card-deck.jpg";
import mugImg from "@/assets/products/mug.jpg";

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  image_url: string;
  rating: number;
  category: string;
  stock: number;
  featured: boolean;
}

// Map product names to imported images
const productImages: Record<string, string> = {
  "Knowsy Board Game": boardGameImg,
  "Knowsy T-Shirt": tShirtImg,
  "Knowsy Card Deck": cardDeckImg,
  "Knowsy Mug": mugImg,
};

const Store = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { addToCart, totalItems } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const { data, error } = await supabase
        .from("store_items")
        .select("*")
        .order("featured", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) throw error;

      setProducts(data || []);
    } catch (error) {
      console.error("Error fetching products:", error);
      toast({
        title: "Error",
        description: "Failed to load products. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = (product: Product) => {
    const productImage = productImages[product.name] || product.image_url;
    addToCart({
      id: product.id,
      name: product.name,
      description: product.description,
      price: Number(product.price),
      image: productImage,
    });
    toast({
      title: "Added to cart!",
      description: `${product.name} has been added to your cart.`,
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-background via-background to-background/80">
      <Header />
      
      <main className="flex-1 pt-24 pb-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h1 className="font-heading text-5xl md:text-6xl mb-4 bg-gradient-to-r from-[hsl(var(--knowsy-blue))] to-[hsl(var(--knowsy-purple))] bg-clip-text text-transparent">
              Knowsy Store
            </h1>
            <p className="font-body text-xl text-muted-foreground max-w-2xl mx-auto">
              Get official Knowsy merchandise and game accessories
            </p>
            <div className="flex items-center justify-center gap-2 mt-6">
              <Button 
                variant="outline" 
                size="lg" 
                className="gap-2"
                onClick={() => navigate('/cart')}
              >
                <ShoppingCart className="w-5 h-5" />
                Cart ({totalItems})
              </Button>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">Loading products...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.map((product) => {
                const productImage = productImages[product.name] || product.image_url;
                return (
                  <Link to={`/store/${product.id}`} key={product.id}>
                    <Card className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer">
                      <CardHeader className="p-0">
                        <div className="aspect-square bg-muted flex items-center justify-center">
                          <img 
                            src={productImage} 
                            alt={product.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </CardHeader>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <Badge variant="secondary">{product.category}</Badge>
                    <div className="flex items-center gap-1">
                      <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                      <span className="text-sm font-medium">{product.rating}</span>
                    </div>
                  </div>
                  <CardTitle className="text-xl mb-2">{product.name}</CardTitle>
                  <CardDescription className="line-clamp-2">
                    {product.description}
                  </CardDescription>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-2xl font-heading text-primary">
                      ${Number(product.price).toFixed(2)}
                    </span>
                    {product.stock < 20 && (
                      <Badge variant="destructive" className="text-xs">
                        Only {product.stock} left
                      </Badge>
                    )}
                  </div>
                </CardContent>
                <CardFooter className="p-4 pt-0">
                  <Button 
                    className="w-full" 
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleAddToCart(product);
                    }}
                    disabled={product.stock === 0}
                  >
                    {product.stock === 0 ? "Out of Stock" : "Add to Cart"}
                  </Button>
                </CardFooter>
                  </Card>
                </Link>
            );
          })}
            </div>
          )}

          <div className="mt-16 text-center">
            <Card className="max-w-2xl mx-auto bg-gradient-to-r from-primary/10 to-secondary/10 border-primary/20">
              <CardHeader>
                <CardTitle className="text-3xl font-heading">Coming Soon</CardTitle>
                <CardDescription className="text-lg">
                  More exciting products are on the way! Sign up to be notified when new items arrive.
                </CardDescription>
              </CardHeader>
              <CardFooter className="justify-center">
                <Button variant="default" size="lg">
                  Notify Me
                </Button>
              </CardFooter>
            </Card>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Store;
