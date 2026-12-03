import { Controller, type Control, type FieldErrors, type UseFormRegister } from "react-hook-form";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { SingleSelect } from "@/components/ui/SingleSelect";
import { FREQUENCY_OPTIONS, MONTH_DAY_OPTIONS, TIMEZONE_OPTIONS, WEEKDAY_OPTIONS } from "@/config/campaigns";
import type { CampaignFormValues } from "@/lib/validation/campaign";
import type { RecurrenceFrequency } from "@/types/campaign";

interface CampaignRecurrenceFieldsProps {
  control: Control<CampaignFormValues>;
  register: UseFormRegister<CampaignFormValues>;
  errors: FieldErrors<CampaignFormValues>;
  frequency: RecurrenceFrequency;
  disabled: boolean;
}

// Keeps a saved non-Australian zone selectable instead of blanking it.
const timezoneOptions = (current: string) =>
  TIMEZONE_OPTIONS.some((o) => o.value === current) ? TIMEZONE_OPTIONS : [...TIMEZONE_OPTIONS, { value: current, label: current }];

/** Repeat cadence, day, time and zone for a recurring newsletter. */
export function CampaignRecurrenceFields({ control, register, errors, frequency, disabled }: CampaignRecurrenceFieldsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <FormField label="Repeats">
        <Controller
          control={control}
          name="frequency"
          render={({ field }) => <SingleSelect options={FREQUENCY_OPTIONS} value={field.value} onChange={field.onChange} disabled={disabled} />}
        />
      </FormField>
      {frequency === "monthly" ? (
        <FormField label="Day of month">
          <Controller
            control={control}
            name="day_of_month"
            render={({ field }) => <SingleSelect options={MONTH_DAY_OPTIONS} value={field.value} onChange={field.onChange} disabled={disabled} />}
          />
        </FormField>
      ) : (
        <FormField label="Day">
          <Controller
            control={control}
            name="day_of_week"
            render={({ field }) => <SingleSelect options={WEEKDAY_OPTIONS} value={field.value} onChange={field.onChange} disabled={disabled} />}
          />
        </FormField>
      )}
      <FormField label="Time" error={errors.time?.message}>
        <Input type="time" {...register("time")} />
      </FormField>
      <FormField label="Time zone">
        <Controller
          control={control}
          name="timezone"
          render={({ field }) => (
            <SingleSelect options={timezoneOptions(field.value)} value={field.value} onChange={field.onChange} disabled={disabled} />
          )}
        />
      </FormField>
    </div>
  );
}
