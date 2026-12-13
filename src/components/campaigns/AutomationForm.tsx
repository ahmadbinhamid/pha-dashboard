import { useEffect, useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { FormSaveActions } from "@/components/shared/FormSaveActions";
import { PageHeaderActions } from "@/context/pageHeaderActions";
import { EmailBuilder } from "@/components/campaigns/EmailBuilder";
import { MergeTagMenu } from "@/components/campaigns/MergeTagMenu";
import { AUTOMATION_KINDS } from "@/config/automations";
import { STARTER_TEMPLATES } from "@/config/campaignTemplates";
import { previewAutomation } from "@/lib/api/automations";
import { cloneDesign, emptyDesign, normalizeDesign } from "@/lib/campaigns/emailDesign";
import { automationFormSchema, type AutomationFormValues } from "@/lib/validation/automation";
import { pluralize } from "@/utils/format";
import type { Automation } from "@/types/automation";

interface AutomationFormProps {
  automation: Automation;
  canEdit: boolean;
  saving: boolean;
  onSubmit: (values: AutomationFormValues) => void;
}

type FormTab = "setup" | "design";
const FORM_ID = "automation-form";

// Never saved yet: start from the matching starter template.
function toFormValues(a: Automation): AutomationFormValues {
  const meta = AUTOMATION_KINDS[a.kind];
  const starter = STARTER_TEMPLATES.find((t) => t.key === meta.starterKey)?.design;
  return {
    delay: a.delay,
    subject: a.subject || meta.subject,
    preheader: a.preheader || meta.preheader,
    design: a.design ? normalizeDesign(a.design) : (starter ? cloneDesign(starter) : emptyDesign()),
  };
}

export function AutomationForm({ automation, canEdit, saving, onSubmit }: AutomationFormProps) {
  const meta = AUTOMATION_KINDS[automation.kind];
  const [tab, setTab] = useState<FormTab>("setup");
  const schema = useMemo(() => automationFormSchema(meta), [meta]);
  const { register, control, handleSubmit, reset, getValues, setValue, formState: { errors, isDirty } } = useForm<AutomationFormValues>({
    resolver: zodResolver(schema),
    defaultValues: toFormValues(automation),
  });
  const v = useWatch({ control }) as AutomationFormValues;
  const unsaved = !automation.configured;

  useEffect(() => reset(toFormValues(automation)), [automation, reset]);

  const appendTag = (field: "subject" | "preheader") => (tag: string) =>
    setValue(field, `${getValues(field)} ${tag}`.trim(), { shouldDirty: true });

  return (
    <form id={FORM_ID} onSubmit={handleSubmit(onSubmit, () => setTab("setup"))} className="space-y-4">
      <Tabs value={tab} onValueChange={(t) => setTab(t as FormTab)}>
        <TabsList>
          <TabsTrigger value="setup">Setup</TabsTrigger>
          <TabsTrigger value="design">Email design</TabsTrigger>
        </TabsList>

        <TabsContent value="setup" forceMount className="data-[state=inactive]:hidden">
          <fieldset disabled={!canEdit} className="min-w-0 space-y-4 lg:max-w-3xl">
            <Card>
              <CardHeader title="When it's sent" description={meta.note} />
              <CardContent>
                <FormField label={meta.delayLabel} error={errors.delay?.message} hint={`${meta.min} to ${meta.max} ${meta.unit}`}>
                  <Input type="number" min={meta.min} max={meta.max} {...register("delay", { valueAsNumber: true })} />
                </FormField>
              </CardContent>
            </Card>

            <Card>
              <CardHeader title="Inbox" description="Personalise with merge tags; a fallback after | is used when a name is missing." />
              <CardContent className="space-y-5">
                <FormField
                  label="Subject line"
                  required
                  error={errors.subject?.message}
                  aside={canEdit ? <MergeTagMenu onInsert={appendTag("subject")} /> : undefined}
                >
                  <Input {...register("subject")} />
                </FormField>
                <FormField
                  label="Preview text"
                  hint="Shown after the subject in most inboxes"
                  aside={canEdit ? <MergeTagMenu onInsert={appendTag("preheader")} /> : undefined}
                >
                  <Input {...register("preheader")} />
                </FormField>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-border p-3">
                  <span className="text-sm text-fg/70">{pluralize(v.design?.blocks.length ?? 0, "block")} in the email design</span>
                  <Button type="button" variant="secondary" size="sm" onClick={() => setTab("design")}>
                    Edit design
                  </Button>
                </div>
              </CardContent>
            </Card>
          </fieldset>
        </TabsContent>

        <TabsContent value="design" forceMount className="data-[state=inactive]:hidden">
          <Controller
            control={control}
            name="design"
            render={({ field }) => (
              <EmailBuilder
                value={field.value}
                onChange={field.onChange}
                disabled={!canEdit}
                subject={v.subject}
                preheader={v.preheader}
                templateName={meta.label}
                preview={(payload) => previewAutomation(automation.kind, payload)}
                productsSource={meta.productsSource}
              />
            )}
          />
        </TabsContent>
      </Tabs>

      {canEdit ? (
        <PageHeaderActions>
          <FormSaveActions
            dirty={isDirty || unsaved}
            saving={saving}
            formId={FORM_ID}
            saveLabel={unsaved ? "Save automation" : undefined}
            onDiscard={() => reset(toFormValues(automation))}
          />
        </PageHeaderActions>
      ) : null}
    </form>
  );
}
