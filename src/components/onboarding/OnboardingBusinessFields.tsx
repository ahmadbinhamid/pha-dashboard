import type { FieldErrors, UseFormRegister } from "react-hook-form";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import type { OnboardingFormValues } from "@/lib/validation/onboarding";

interface OnboardingBusinessFieldsProps {
  register: UseFormRegister<OnboardingFormValues>;
  errors: FieldErrors<OnboardingFormValues>;
  disabled?: boolean;
}

/** The business details half of the onboarding form. */
export function OnboardingBusinessFields({ register, errors, disabled }: OnboardingBusinessFieldsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <FormField label="Shop / business name" htmlFor="business_name" required error={errors.business_name?.message}>
        <Input id="business_name" autoComplete="organization" disabled={disabled} {...register("business_name")} />
      </FormField>
      <FormField label="Primary contact person" htmlFor="contact_name" required error={errors.contact_name?.message}>
        <Input id="contact_name" autoComplete="name" disabled={disabled} {...register("contact_name")} />
      </FormField>
      <FormField label="Contact email" htmlFor="email" required error={errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" disabled={disabled} {...register("email")} />
      </FormField>
      <FormField label="Contact phone" htmlFor="phone" required error={errors.phone?.message}>
        <Input id="phone" type="tel" autoComplete="tel" disabled={disabled} {...register("phone")} />
      </FormField>
      <FormField label="Business address" htmlFor="address" required error={errors.address?.message} className="sm:col-span-2">
        <Input id="address" autoComplete="street-address" disabled={disabled} {...register("address")} />
      </FormField>
      <FormField label="Number of employees" htmlFor="employee_count" required error={errors.employee_count?.message}>
        <Input id="employee_count" type="number" inputMode="numeric" min={1} disabled={disabled} {...register("employee_count")} />
      </FormField>
      <FormField
        label="Anything else we should know"
        htmlFor="notes"
        error={errors.notes?.message}
        hint="Sites, systems you use today, timelines…"
        className="sm:col-span-2"
      >
        <Textarea id="notes" rows={3} disabled={disabled} {...register("notes")} />
      </FormField>
    </div>
  );
}
