import { Link } from "react-router-dom";
import { Mail, Twitter, Facebook, Instagram, Youtube, Twitch, Linkedin, } from "lucide-react";
import knowsyLogo from "@/assets/knowsy-logo.png";
import { FaRedditAlien, FaPinterestP } from "react-icons/fa";
import { useState } from "react";
import PrivacyPolicyModal from "./PrivacyPolicyModal";
import TermsOfServiceModal from "./TermsOfServiceModal";

const Footer = () => {
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);

  return (
    <footer className="bg-muted/30 border-t border-border">
      <div className="container mx-auto px-4 py-12">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          {/* Brand */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-2 group">
              <img src={knowsyLogo} alt="Knowsy Logo" className="w-7 h-7 group-hover:scale-110 transition-transform" />
              <span className="font-heading text-xl bg-gradient-to-r from-[hsl(var(--knowsy-blue))] to-[hsl(var(--knowsy-purple))] bg-clip-text text-transparent">
                Knowsy
              </span>
            </Link>
            <p className="font-body text-muted-foreground text-sm">
              The social game platform that brings people together through fun and discovery.
            </p>
          </div>

          {/* Product */}
          <div>
            <h3 className="font-heading text-lg mb-4">Product</h3>
            <ul className="space-y-2 font-body text-sm">
              <li><Link to="/how-it-works" className="text-muted-foreground hover:text-foreground transition-colors">How It Works</Link></li>
              <li><Link to="/features" className="text-muted-foreground hover:text-foreground transition-colors">Features</Link></li>
              <li><Link to="/pricing" className="text-muted-foreground hover:text-foreground transition-colors">Pricing</Link></li>
              <li><Link to="/topics" className="text-muted-foreground hover:text-foreground transition-colors">Game Topics</Link></li>
            </ul>
          </div>

          {/* For Organizations */}
          <div>
            <h3 className="font-heading text-lg mb-4">For Organizations</h3>
            <ul className="space-y-2 font-body text-sm">
              <li><Link to="/white-label" className="text-muted-foreground hover:text-foreground transition-colors">White Label</Link></li>
              <li><Link to="/analytics" className="text-muted-foreground hover:text-foreground transition-colors">Analytics</Link></li>
              <li><Link to="/case-studies" className="text-muted-foreground hover:text-foreground transition-colors">Case Studies</Link></li>
              <li><Link to="/contact-sales" className="text-muted-foreground hover:text-foreground transition-colors">Contact Sales</Link></li>
            </ul>
          </div>

          {/* Connect */}
          <div>
            <h3 className="font-heading text-lg mb-4">Connect</h3>
            <div className="flex gap-3 mb-4">
              <a href="https://www.twitch.tv/knowsy_luverly" className="w-9 h-9 rounded-lg bg-primary/10 hover:bg-primary text-primary hover:text-white flex items-center justify-center transition-all">
                <Twitch className="w-4 h-4" />
              </a>

              <a href="https://www.youtube.com/channel/UC6kccwsEARtKxQpWJWZbf-A" className="w-9 h-9 rounded-lg bg-primary/10 hover:bg-primary text-primary hover:text-white flex items-center justify-center transition-all">
                <Youtube className="w-4 h-4" />
              </a>
              <a href="https://www.instagram.com/knowsy.game?igsh=MW1saDhlMXVlbzV0Zg%3D%3D&utm_source=qr" className="w-9 h-9 rounded-lg bg-primary/10 hover:bg-primary text-primary hover:text-white flex items-center justify-center transition-all">
                <Instagram className="w-4 h-4" />
              </a>
              <a href="https://www.reddit.com/r/Knowsy/" className="w-9 h-9 rounded-lg bg-primary/10 hover:bg-primary text-primary hover:text-white flex items-center justify-center transition-all" >
                <FaRedditAlien className="w-4 h-4" />
              </a>

              <a href="dfghgf" className="w-9 h-9 rounded-lg bg-primary/10 hover:bg-primary text-primary hover:text-white flex items-center justify-center transition-all" >
                <FaPinterestP className="w-4 h-4" />
              </a>
            </div>
            <p className="font-body text-xs text-muted-foreground">
              Questions? Email us at<br />
              <a href="mailto:support.knowsy@luverly.shop" className="text-primary hover:underline">support.knowsy@luverly.shop</a>
            </p>
          </div>
        </div>

        {/* Bottom */}
        <div className="pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-muted-foreground font-body">
          <p>&copy; 2025 Knowsy Platform. All rights reserved.</p>
          <div className="flex gap-6">
            <button
              onClick={() => setIsPrivacyOpen(true)}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              onClick={() => setIsTermsOpen(true)}
              className="hover:text-foreground transition-colors cursor-pointer"
            >
              Terms of Service
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      <PrivacyPolicyModal isOpen={isPrivacyOpen} onClose={() => setIsPrivacyOpen(false)} />
      <TermsOfServiceModal isOpen={isTermsOpen} onClose={() => setIsTermsOpen(false)} />
    </footer>
  );
};

export default Footer;
