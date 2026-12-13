import { useEffect } from "react";
import { Controller, useForm, useWatch, type Path, type PathValue } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { CopyField } from "@/components/ui/CopyField";
import { Image } from "@/components/ui/Image";
import { Disclosure } from "@/components/ui/Disclosure";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { SkeletonText } from "@/components/ui/Skeleton";
import { StringListField } from "@/components/ui/StringListField";
import { TagInput } from "@/components/ui/TagInput";
import { Textarea } from "@/components/ui/Textarea";
import { ImageUploadButton } from "@/components/media/ImageUploadButton";
import { FormSaveActions } from "@/components/shared/FormSaveActions";
import { LivePreviewLayout } from "@/components/shared/LivePreviewLayout";
import { PageHeaderActions } from "@/context/pageHeaderActions";
import { MetaLengthCounter } from "@/components/seo/MetaLengthCounter";
import { SearchResultPreview } from "@/components/seo/SearchResultPreview";
import { SuggestedMetaFields } from "@/components/seo/SuggestedMetaFields";
import { META_LIMITS, META_TEMPLATE_LABEL, PAGE_META_LABEL, SEO_IMAGE_MAX_BYTES } from "@/config/seo";
import { PERMISSIONS } from "@/config/permissions";
import { useToast } from "@/context";
import { useMyAccess } from "@/hooks/useMyAccess";
import { useSeoSettings } from "@/hooks/useSeoSettings";
import { SEO_QUERY_KEY, updateSeoSettings } from "@/lib/api/seo";
import { applyTitleTemplate } from "@/lib/seo/seoText";
import { seoSettingsFormSchema, type SeoSettingsFormValues } from "@/lib/validation/seo";
import type { MetaTemplateKey, PageMetaKey, SeoSettings } from "@/types/seo";

const FORM_ID = "seo-settings-form";
const PAGE_KEYS = Object.keys(PAGE_META_LABEL) as PageMetaKey[];
const TEMPLATE_KEYS = Object.keys(META_TEMPLATE_LABEL) as MetaTemplateKey[];

function toFormValues(s: SeoSettings): SeoSettingsFormValues {
  const { storefront_url: _url, updated_at: _at, suggestions: _s, ...rest } = s;
  return rest;
}

const cleanList = (values: string[]) => values.map((v) => v.trim()).filter(Boolean);

export function SeoSettingsPanel() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { can } = useMyAccess();
  const canEdit = can(PERMISSIONS.seo.update);
  const { settings, isLoading } = useSeoSettings();
  const { register, control, handleSubmit, reset, setValue, formState: { errors, isDirty } } = useForm<SeoSettingsFormValues>({
    resolver: zodResolver(seoSettingsFormSchema),
  });
  const v = useWatch({ control }) as SeoSettingsFormValues;

  useEffect(() => {
    if (settings) reset(toFormValues(settings));
  }, [settings, reset]);

  const mutation = useMutation({
    mutationFn: (values: SeoSettingsFormValues) =>
      updateSeoSettings({
        ...values,
        social_profiles: cleanList(values.social_profiles),
        robots_disallow: cleanList(values.robots_disallow),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SEO_QUERY_KEY });
      toast({ title: "SEO settings saved", tone: "success" });
    },
    onError: (err: Error) => toast({ title: "Couldn't save the settings", description: err.message, tone: "danger" }),
  });

  if (isLoading || !settings || !v?.page_meta) return <SkeletonText lines={8} />;

  const { suggestions } = settings;
  const fill = (name: Path<SeoSettingsFormValues>, text: string) =>
    setValue(name, text as PathValue<SeoSettingsFormValues, typeof name>, { shouldDirty: true });

  const home = v.page_meta.home;
  const preview = (
    <SearchResultPreview
      url={settings.storefront_url}
      title={home?.meta_title || suggestions.page_meta.home.meta_title}
      description={home?.meta_description || suggestions.page_meta.home.meta_description}
    />
  );

  return (
    <form id={FORM_ID} onSubmit={handleSubmit((values) => mutation.mutate(values))}>
      <LivePreviewLayout placement="side" preview={preview}>
        <fieldset disabled={!canEdit} className="min-w-0 space-y-4">
          <Card>
            <CardHeader title="Search defaults" description="Used on every page that doesn't set its own." />
            <CardContent className="space-y-5">
              <FormField label="Site name" hint="Used in Google's structured data and social shares">
                <Input {...register("site_name")} />
              </FormField>
              <FormField
                label="Page title format"
                hint={`Example: "${applyTitleTemplate(v.title_template, "Brake pads")}"`}
                error={errors.title_template?.message}
              >
                <Input {...register("title_template")} placeholder="%s | Parts Hub Australia" />
              </FormField>
              <FormField
                label="Default description"
                hint={v.default_description ? undefined : "Blank uses the suggestion shown"}
                aside={
                  <span className="flex items-center gap-3">
                    {!v.default_description && canEdit ? (
                      <Button type="button" variant="link" size="inline" onClick={() => fill("default_description", suggestions.default_description)}>
                        Edit suggestion
                      </Button>
                    ) : null}
                    <MetaLengthCounter length={(v.default_description || suggestions.default_description).length} ideal={META_LIMITS.description} />
                  </span>
                }
              >
                <Textarea
                  size="sm"
                  {...register("default_description")}
                  placeholder={suggestions.default_description}
                  maxLength={META_LIMITS.descriptionMax}
                />
              </FormField>
              <FormField label="Default social share image" hint="Used when a page has no image of its own. 1200 × 630 works best.">
                <div className="space-y-2">
                  {v.default_og_image ? <Image src={v.default_og_image} alt="" className="max-h-32 rounded-md border border-border object-cover" /> : null}
                  <div className="flex gap-2">
                    <Input {...register("default_og_image")} placeholder="https://…" />
                    <ImageUploadButton
                      className="shrink-0"
                      maxBytes={SEO_IMAGE_MAX_BYTES}
                      disabled={!canEdit}
                      onUploaded={(url) => setValue("default_og_image", url, { shouldDirty: true })}
                    />
                  </div>
                </div>
              </FormField>
            </CardContent>
          </Card>

          <Card>
            <CardHeader title="Built-in pages" description="Search titles and descriptions for pages that come with the store." />
            <CardContent className="space-y-2">
              {PAGE_KEYS.map((key) => (
                <Disclosure
                  key={key}
                  title={PAGE_META_LABEL[key].label}
                  summary={v.page_meta[key]?.meta_title || `Suggested · ${PAGE_META_LABEL[key].path}`}
                >
                  <SuggestedMetaFields
                    value={v.page_meta[key]}
                    suggestion={suggestions.page_meta[key]}
                    titleField={register(`page_meta.${key}.meta_title`)}
                    descriptionField={register(`page_meta.${key}.meta_description`)}
                    onUseSuggestion={(field, text) => fill(`page_meta.${key}.${field}`, text)}
                    disabled={!canEdit}
                  />
                </Disclosure>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader
              title="Automatic text for item pages"
              description="Patterns for every product, category, vehicle and blog tag page without its own text. A product's own description still comes first unless you set a description pattern here."
            />
            <CardContent className="space-y-2">
              {TEMPLATE_KEYS.map((key) => (
                <Disclosure
                  key={key}
                  title={META_TEMPLATE_LABEL[key].label}
                  summary={v.meta_templates?.[key]?.meta_title || `Suggested · ${META_TEMPLATE_LABEL[key].example}`}
                >
                  <div className="space-y-3">
                    <p className="text-xs text-fg/60">
                      Tokens: {META_TEMPLATE_LABEL[key].tokens.map((t) => `{${t}}`).join(" ")}. Write {"{brand: by }"} to add words only when the value is set.
                    </p>
                    <SuggestedMetaFields
                      value={v.meta_templates?.[key]}
                      suggestion={suggestions.meta_templates[key]}
                      titleField={register(`meta_templates.${key}.meta_title`)}
                      descriptionField={register(`meta_templates.${key}.meta_description`)}
                      onUseSuggestion={(field, text) => fill(`meta_templates.${key}.${field}`, text)}
                      showCounters={false}
                      disabled={!canEdit}
                    />
                  </div>
                </Disclosure>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader title="Search engines and social" />
            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="Google Search Console code" hint='The content="…" value from the HTML tag method'>
                  <Input {...register("google_verification")} />
                </FormField>
                <FormField label="Bing Webmaster code">
                  <Input {...register("bing_verification")} />
                </FormField>
              </div>
              <FormField label="Site keywords" hint="Read by Bing; Google ignores keywords, so titles and descriptions matter more" error={errors.meta_keywords?.message}>
                <Controller
                  control={control}
                  name="meta_keywords"
                  render={({ field }) => <TagInput value={field.value} onChange={field.onChange} placeholder="car parts, headlights…" disabled={!canEdit} />}
                />
              </FormField>
              <FormField label="Social profiles" hint="Your Facebook, Instagram and similar pages, so Google links them to your store">
                <Controller
                  control={control}
                  name="social_profiles"
                  render={({ field }) => (
                    <StringListField values={field.value} onChange={field.onChange} placeholder="https://facebook.com/yourstore" addLabel="Add profile" />
                  )}
                />
              </FormField>
              <FormField label="Hide paths from search engines" hint="Added to robots.txt. Cart and checkout are already hidden.">
                <Controller
                  control={control}
                  name="robots_disallow"
                  render={({ field }) => <StringListField values={field.value} onChange={field.onChange} placeholder="/account" addLabel="Add path" />}
                />
              </FormField>
              <FormField label="Sitemap" hint="Submit this once in Google Search Console.">
                <CopyField value={`${settings.storefront_url}/sitemap.xml`} />
              </FormField>
            </CardContent>
          </Card>
        </fieldset>
      </LivePreviewLayout>
      {canEdit ? (
        <PageHeaderActions>
          <FormSaveActions dirty={isDirty} saving={mutation.isPending} formId={FORM_ID} onDiscard={() => reset(toFormValues(settings))} />
        </PageHeaderActions>
      ) : null}
    </form>
  );
}
