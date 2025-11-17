import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Star, ShoppingCart, ArrowLeft, Minus, Plus, Package, Truck, Shield } from "lucide-react";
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

const productImages: Record<string, string> = {
  "Knowsy Board Game": boardGameImg,
  "Knowsy T-Shirt": tShirtImg,
  "Knowsy Card Deck": cardDeckImg,
  "Knowsy Mug": mugImg,
};

const StoreItem = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { addToCart } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (id) {
      fetchProduct();
    }
  }, [id]);

  const fetchProduct = async () => {
    try {
      const { data, error } = await supabase
        .from("store_items")
        .select("*")
        .eq("id", id)
        .single();

      if (error) throw error;

      setProduct(data);
    } catch (error) {
      console.error("Error fetching product:", error);
      toast({
        title: "Error",
        description: "Failed to load product. Please try again.",
        variant: "destructive",
      });
      navigate("/store");
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = () => {
    if (!product) return;

    const productImage = productImages[product.name] || product.image_url;
    
    for (let i = 0; i < quantity; i++) {
      addToCart({
        id: product.id,
        name: product.name,
        description: product.description,
        price: Number(product.price),
        image: productImage,
      });
    }

    toast({
      title: "Added to cart!",
      description: `${quantity} × ${product.name} added to your cart.`,
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-gradient-to-b from-background via-background to-background/80">
        <Header />
        <main className="flex-1 pt-24 pb-16">
          <div className="container mx-auto px-4">
            <p className="text-center text-muted-foreground">Loading product...</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return null;
  }

  const productImage = productImages[product.name] || product.image_url;

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-background via-background to-background/80">
      <Header />
      
      <main className="flex-1 pt-24 pb-16">
        <div className="container mx-auto px-4">
          <Button
            variant="ghost"
            onClick={() => navigate("/store")}
            className="mb-6 gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Store
          </Button>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 max-w-7xl mx-auto">
            {/* Product Image */}
            <div className="space-y-4">
              <Card className="overflow-hidden">
                <div className="aspect-square bg-muted flex items-center justify-center">
                  <img 
                    src={productImage} 
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              </Card>
              {product.featured && (
                <Badge className="w-full justify-center py-2">
                  Featured Product
                </Badge>
              )}
            </div>

            {/* Product Details */}
            <div className="space-y-6">
              <div>
                <Badge variant="secondary" className="mb-2">
                  {product.category}
                </Badge>
                <h1 className="font-heading text-4xl md:text-5xl mb-4 bg-gradient-to-r from-[hsl(var(--knowsy-blue))] to-[hsl(var(--knowsy-purple))] bg-clip-text text-transparent">
                  {product.name}
                </h1>
                <div className="flex items-center gap-2 mb-4">
                  <div className="flex items-center gap-1">
                    <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                    <span className="text-lg font-medium">{product.rating}</span>
                  </div>
                  <span className="text-muted-foreground">
                    (128 reviews)
                  </span>
                </div>
                <p className="font-body text-lg text-muted-foreground">
                  {product.description}
                </p>
              </div>

              <Separator />

              <div className="space-y-4">
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-heading text-primary">
                    ${Number(product.price).toFixed(2)}
                  </span>
                  {product.stock < 20 && product.stock > 0 && (
                    <Badge variant="destructive">
                      Only {product.stock} left in stock!
                    </Badge>
                  )}
                  {product.stock === 0 && (
                    <Badge variant="destructive">
                      Out of Stock
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      disabled={quantity <= 1}
                    >
                      <Minus className="w-4 h-4" />
                    </Button>
                    <span className="w-16 text-center font-medium text-lg">
                      {quantity}
                    </span>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                      disabled={quantity >= product.stock}
                    >
                      <Plus className="w-4 h-4" />
                    </Button>
                  </div>

                  <Button
                    size="lg"
                    className="flex-1 gap-2"
                    onClick={handleAddToCart}
                    disabled={product.stock === 0}
                  >
                    <ShoppingCart className="w-5 h-5" />
                    {product.stock === 0 ? "Out of Stock" : "Add to Cart"}
                  </Button>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <Truck className="w-5 h-5 text-primary mt-1" />
                  <div>
                    <h3 className="font-heading text-lg">Free Shipping</h3>
                    <p className="text-sm text-muted-foreground">
                      On orders over $50
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Package className="w-5 h-5 text-primary mt-1" />
                  <div>
                    <h3 className="font-heading text-lg">Fast Delivery</h3>
                    <p className="text-sm text-muted-foreground">
                      Estimated delivery in 3-5 business days
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Shield className="w-5 h-5 text-primary mt-1" />
                  <div>
                    <h3 className="font-heading text-lg">Secure Payment</h3>
                    <p className="text-sm text-muted-foreground">
                      Your payment information is safe with us
                    </p>
                  </div>
                </div>
              </div>

              <Separator />

              <Card className="bg-muted/50">
                <CardContent className="p-6">
                  <h3 className="font-heading text-xl mb-3">Product Features</h3>
                  <ul className="space-y-2 text-muted-foreground">
                    <li className="flex items-start gap-2">
                      <span className="text-primary mt-1">•</span>
                      <span>High quality materials and construction</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary mt-1">•</span>
                      <span>Official Knowsy branded merchandise</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary mt-1">•</span>
                      <span>Perfect for game nights and gatherings</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-primary mt-1">•</span>
                      <span>Makes a great gift for board game enthusiasts</span>
                    </li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Related Products Section */}
          <div className="mt-20">
            <h2 className="font-heading text-3xl mb-6 text-center">
              You Might Also Like
            </h2>
            <div className="text-center">
              <Link to="/store">
                <Button variant="outline" size="lg">
                  View All Products
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default StoreItem;
