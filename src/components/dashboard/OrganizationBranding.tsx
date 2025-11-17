import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Upload, X } from "lucide-react";

interface Organization {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logo_url: string | null;
  primary_color: string;
  secondary_color: string;
  font_family: string;
  require_login: boolean;
  status: string;
  custom_content: string | null;
  use_knowsy_topics: boolean;
}

interface OrganizationBrandingProps {
  organization: Organization;
  onUpdate: () => void;
}

const OrganizationBranding = ({ organization, onUpdate }: OrganizationBrandingProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [logoUrl, setLogoUrl] = useState(organization.logo_url || "");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [primaryColor, setPrimaryColor] = useState(organization.primary_color);
  const [secondaryColor, setSecondaryColor] = useState(organization.secondary_color);
  const [fontFamily, setFontFamily] = useState(organization.font_family);
  const [requireLogin, setRequireLogin] = useState(organization.require_login);
  const [customContent, setCustomContent] = useState(organization.custom_content || "");
  const [useKnowsyTopics, setUseKnowsyTopics] = useState(organization.use_knowsy_topics);
  const { toast } = useToast();

  const handleLogoUpload = async (file: File): Promise<string | null> => {
    try {
      setUploadingLogo(true);
      const fileExt = file.name.split('.').pop();
      const fileName = `logo.${fileExt}`;
      const filePath = `${organization.id}/${fileName}`;

      // Delete old logo if exists
      if (organization.logo_url) {
        const oldPath = organization.logo_url.split('/').slice(-2).join('/');
        await supabase.storage.from('org-logos').remove([oldPath]);
      }

      const { error: uploadError } = await supabase.storage
        .from('org-logos')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from('org-logos')
        .getPublicUrl(filePath);

      return data.publicUrl;
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Upload Error",
        description: error.message || "Failed to upload logo.",
      });
      return null;
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSave = async () => {
    setIsLoading(true);
    try {
      let finalLogoUrl = logoUrl;
      
      if (logoFile) {
        const uploadedUrl = await handleLogoUpload(logoFile);
        if (!uploadedUrl) {
          setIsLoading(false);
          return;
        }
        finalLogoUrl = uploadedUrl;
      }

      const { error } = await supabase
        .from("organizations")
        .update({
          logo_url: finalLogoUrl || null,
          primary_color: primaryColor,
          secondary_color: secondaryColor,
          font_family: fontFamily,
          require_login: requireLogin,
          custom_content: customContent || null,
          use_knowsy_topics: useKnowsyTopics,
        })
        .eq("id", organization.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Branding updated successfully.",
      });

      setLogoFile(null);
      onUpdate();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to update branding.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Customize Your Branding</CardTitle>
        <CardDescription>
          Update your organization's visual identity and settings
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="logo">Organization Logo</Label>
          <div className="flex items-center gap-4">
            <Input
              id="logo"
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setLogoFile(file);
                  setLogoUrl(URL.createObjectURL(file));
                }
              }}
              className="flex-1"
            />
            {logoUrl && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => {
                  setLogoUrl("");
                  setLogoFile(null);
                }}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
          {logoUrl && (
            <div className="mt-2 p-4 border rounded-lg bg-muted/50">
              <img src={logoUrl} alt="Logo preview" className="h-20 object-contain" />
            </div>
          )}
          {logoFile && (
            <p className="text-sm text-muted-foreground">
              Selected: {logoFile.name}
            </p>
          )}
          {uploadingLogo && (
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <Loader2 className="h-3 w-3 animate-spin" />
              Uploading logo...
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="custom-content">Custom Content</Label>
          <Textarea
            id="custom-content"
            placeholder="Welcome message or description for your organization page..."
            value={customContent}
            onChange={(e) => setCustomContent(e.target.value)}
            rows={4}
          />
          <p className="text-sm text-muted-foreground">
            This content will be displayed on your organization's game pages
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="primary-color">Primary Color</Label>
            <div className="flex gap-2">
              <Input
                id="primary-color"
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="w-20 h-10"
              />
              <Input
                type="text"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                placeholder="#1EAEDB"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="secondary-color">Secondary Color</Label>
            <div className="flex gap-2">
              <Input
                id="secondary-color"
                type="color"
                value={secondaryColor}
                onChange={(e) => setSecondaryColor(e.target.value)}
                className="w-20 h-10"
              />
              <Input
                type="text"
                value={secondaryColor}
                onChange={(e) => setSecondaryColor(e.target.value)}
                placeholder="#33C3F0"
              />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="font">Font Family</Label>
          <Input
            id="font"
            type="text"
            placeholder="Roboto"
            value={fontFamily}
            onChange={(e) => setFontFamily(e.target.value)}
          />
          <p className="text-sm text-muted-foreground">
            Use Google Fonts names (e.g., Roboto, Open Sans, Montserrat)
          </p>
        </div>

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="require-login">Require Login</Label>
            <p className="text-sm text-muted-foreground">
              Players must sign in to join games
            </p>
          </div>
          <Switch
            id="require-login"
            checked={requireLogin}
            onCheckedChange={setRequireLogin}
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="use-knowsy-topics">Use Knowsy Topics</Label>
            <p className="text-sm text-muted-foreground">
              Allow players to select from Knowsy's default topics in addition to your custom topics
            </p>
          </div>
          <Switch
            id="use-knowsy-topics"
            checked={useKnowsyTopics}
            onCheckedChange={setUseKnowsyTopics}
          />
        </div>

        <Button onClick={handleSave} disabled={isLoading || uploadingLogo} className="w-full">
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Upload className="mr-2 h-4 w-4" />
              Save Branding
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
};

export default OrganizationBranding;
