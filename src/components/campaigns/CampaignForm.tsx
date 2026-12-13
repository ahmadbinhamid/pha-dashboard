import { useEffect, useState, type ReactNode } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Paintbrush } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { FormSaveActions } from "@/components/shared/FormSaveActions";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { CampaignAudienceFields } from "@/components/campaigns/CampaignAudienceFields";
import { MergeTagMenu } from "@/components/campaigns/MergeTagMenu";
import { CampaignEditorSection } from "@/components/campaigns/CampaignEditorSection";
import { CampaignKindPicker } from "@/components/campaigns/CampaignKindPicker";
import { CampaignRecurrenceFields } from "@/components/campaigns/CampaignRecurrenceFields";
import { CampaignSummaryPanel } from "@/components/campaigns/CampaignSummaryPanel";
import { EmailBuilder } from "@/components/campaigns/EmailBuilder";
import { MERGE_TAGS } from "@/config/campaigns";
import { PageHeaderActions } from "@/context/pageHeaderActions";
import { BLOCK_LABEL } from "@/config/emailBuilder";
import { campaignToFormValues, getCampaignChecklist } from "@/lib/campaigns/campaignForm";
import { campaignFormSchema, type CampaignFormValues } from "@/lib/validation/campaign";
import { pluralize } from "@/utils/format";
import type { CampaignDetail, CampaignEditorStep } from "@/types/campaign";

interface CampaignFormProps {
  // Null creates a new campaign.
  campaign: CampaignDetail | null;
  canEdit: boolean;
  saving: boolean;
  onSubmit: (values: CampaignFormValues) => void;
  onCancel: () => void;
  onDirtyChange?: (dirty: boolean) => void;
  // Top of the right column: the send card once the campaign exists.
  aside?: ReactNode;
  footer?: ReactNode;
}

type FormTab = "details" | "design";

const FORM_ID = "campaign-form";
const BLOCK_NAMES_SHOWN = 4;
const MERGE_TAG_HINT = `Add ${MERGE_TAGS[0].insert} to greet each person by name.`;

export function CampaignForm({ campaign, canEdit, saving, onSubmit, onCancel, onDirtyChange, aside, footer }: CampaignFormProps) {
  const [tab, setTab] = useState<FormTab>("details");
  const { register, control, handleSubmit, reset, setValue, getValues, formState: { errors, isDirty } } = useForm<CampaignFormValues>({
    resolver: zodResolver(campaignFormSchema),
    defaultValues: campaignToFormValues(campaign),
  });
  const values = useWatch({ control }) as CampaignFormValues;

  useEffect(() => reset(campaignToFormValues(campaign)), [campaign, reset]);
  useEffect(() => onDirtyChange?.(isDirty), [isDirty, onDirtyChange]);

  const recurring = values.kind === "recurring";
  // A live schedule can't flip type mid-flight; the server enforces it too.
  const kindLocked = !!campaign && !["draft", "paused"].includes(campaign.status);
  const blocks = values.design?.blocks ?? [];
  const blockNames = [...new Set(blocks.map((b) => BLOCK_LABEL[b.type]))].slice(0, BLOCK_NAMES_SHOWN).join(", ");
  const audienceError = errors.audience_lists?.message ?? errors.audience_contact_ids?.message;
  const dirty = { shouldDirty: true, shouldValidate: true } as const;
  const checklist = getCampaignChecklist(values);
  const done = Object.fromEntries(checklist.map((i) => [i.step, i.done])) as Record<CampaignEditorStep, boolean>;

  // Errors on the other tab would otherwise be invisible.
  const onInvalid = () => setTab("details");

  return (
    <form id={FORM_ID} onSubmit={handleSubmit(onSubmit, onInvalid)}>
      {canEdit ? (
        <PageHeaderActions>
          <FormSaveActions
            dirty={isDirty}
            saving={saving}
            formId={FORM_ID}
            isNew={!campaign}
            saveLabel={campaign ? undefined : "Create campaign"}
            onDiscard={() => (campaign ? reset(campaignToFormValues(campaign)) : onCancel())}
          />
        </PageHeaderActions>
      ) : null}
      <Tabs value={tab} onValueChange={(v) => setTab(v as FormTab)}>
        <TabsList>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="design">Email design{blocks.length ? ` (${pluralize(blocks.length, "block")})` : ""}</TabsTrigger>
        </TabsList>

        <TabsContent value="details" forceMount className="pt-4 data-[state=inactive]:hidden">
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
            <fieldset disabled={!canEdit} className="min-w-0 space-y-4 lg:col-span-2">
              <CampaignEditorSection step="details" number={1} title="Name and type" description="The name is only for your team." done={done.details}>
                <FormField label="Campaign name" required error={errors.name?.message}>
                  <Input {...register("name")} placeholder="e.g. Spring brake sale" />
                </FormField>
                <FormField label="How often it sends" hint={kindLocked ? "Pause the campaign to change this" : undefined}>
                  <Controller
                    control={control}
                    name="kind"
                    render={({ field }) => <CampaignKindPicker value={field.value} onChange={field.onChange} disabled={kindLocked} />}
                  />
                </FormField>
              </CampaignEditorSection>

              <CampaignEditorSection step="audience" number={2} title="Recipients" done={done.audience}>
                <CampaignAudienceFields
                  audience={{
                    type: values.audience_type,
                    lists: values.audience_lists,
                    contact_ids: values.audience_contact_ids,
                    segment: values.audience_segment,
                  }}
                  onChange={(a) => {
                    setValue("audience_type", a.type, dirty);
                    setValue("audience_lists", a.lists, dirty);
                    setValue("audience_contact_ids", a.contact_ids, dirty);
                    if (a.segment) setValue("audience_segment", a.segment, dirty);
                  }}
                  knownContacts={campaign?.audience_contacts ?? []}
                  canEdit={canEdit}
                  error={audienceError}
                />
              </CampaignEditorSection>

              <CampaignEditorSection
                step="inbox"
                number={3}
                title="Subject line"
                description="What people see in their inbox before they open it."
                done={done.inbox}
              >
                <FormField
                  label="Subject"
                  hint={MERGE_TAG_HINT}
                  error={errors.subject?.message}
                  aside={<MergeTagMenu onInsert={(tag) => setValue("subject", `${getValues("subject")} ${tag}`.trim(), dirty)} />}
                >
                  <Input {...register("subject")} placeholder="e.g. Hi {{first_name}}, 20% off brakes this week" />
                </FormField>
                <FormField
                  label="Preview text"
                  hint="Optional. Shown after the subject in most inboxes."
                  error={errors.preheader?.message}
                  aside={<MergeTagMenu onInsert={(tag) => setValue("preheader", `${getValues("preheader")} ${tag}`.trim(), dirty)} />}
                >
                  <Input {...register("preheader")} placeholder="e.g. Ends Sunday. Free shipping over $99." />
                </FormField>
              </CampaignEditorSection>

              <CampaignEditorSection
                step="content"
                number={4}
                title="Email content"
                description={blocks.length ? `${pluralize(blocks.length, "block")}: ${blockNames}` : "Start from a template or build it block by block."}
                done={done.content}
                right={
                  <Button type="button" variant={blocks.length ? "secondary" : "primary"} size="sm" onClick={() => setTab("design")}>
                    <Paintbrush className="h-4 w-4" />
                    {blocks.length ? "Edit design" : "Design email"}
                  </Button>
                }
              />

              {recurring ? (
                <CampaignEditorSection
                  step="schedule"
                  number={5}
                  title="Repeat schedule"
                  description="Starts sending once you switch the newsletter on."
                  done={done.schedule}
                >
                  <CampaignRecurrenceFields
                    control={control}
                    register={register}
                    errors={errors}
                    frequency={values.frequency}
                    disabled={!canEdit}
                  />
                </CampaignEditorSection>
              ) : null}
            </fieldset>

            <CampaignSummaryPanel subject={values.subject} preheader={values.preheader} checklist={checklist}>
              {aside}
            </CampaignSummaryPanel>
          </div>
          {footer ? <div className="mt-4">{footer}</div> : null}
        </TabsContent>

        <TabsContent value="design" forceMount className="pt-4 data-[state=inactive]:hidden">
          <Controller
            control={control}
            name="design"
            render={({ field }) => (
              <EmailBuilder
                value={field.value}
                onChange={field.onChange}
                disabled={!canEdit}
                subject={values.subject}
                preheader={values.preheader}
                templateName={values.name || "My template"}
              />
            )}
          />
        </TabsContent>
      </Tabs>

    </form>
  );
}
