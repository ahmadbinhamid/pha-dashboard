import { StickyHeaderPage } from "@/components/layouts/StickyHeaderPage";
import { Tabs, TabsContent } from "@/components/ui/Tabs";
import { ArticlesPanel } from "@/components/seo/ArticlesPanel";
import { CatalogSeoPanel } from "@/components/seo/CatalogSeoPanel";
import { PagesPanel } from "@/components/seo/PagesPanel";
import { RedirectsPanel } from "@/components/seo/RedirectsPanel";
import { SeoHealthPanel } from "@/components/seo/SeoHealthPanel";
import { SeoTabBar } from "@/components/seo/SeoTabBar";
import { SeoSettingsPanel } from "@/components/seo/SeoSettingsPanel";
import { SEO_TABS } from "@/config/seo";
import { useTabParam } from "@/hooks/useTabParam";

export default function SeoPage() {
  const [tab, setTab] = useTabParam(SEO_TABS, "health");

  return (
    <StickyHeaderPage
      title="SEO & Content"
      description="Your blog, website pages, redirects and how the store appears in Google."
      below={<SeoTabBar active={tab} onSelect={setTab} />}
    >
      <Tabs value={tab} onValueChange={setTab}>
        <TabsContent value="health">
          <SeoHealthPanel />
        </TabsContent>
        <TabsContent value="articles">
          <ArticlesPanel />
        </TabsContent>
        <TabsContent value="pages">
          <PagesPanel />
        </TabsContent>
        <TabsContent value="products">
          <CatalogSeoPanel kind="products" />
        </TabsContent>
        <TabsContent value="categories">
          <CatalogSeoPanel kind="categories" />
        </TabsContent>
        <TabsContent value="redirects">
          <RedirectsPanel />
        </TabsContent>
        <TabsContent value="settings">
          <SeoSettingsPanel />
        </TabsContent>
      </Tabs>
    </StickyHeaderPage>
  );
}
