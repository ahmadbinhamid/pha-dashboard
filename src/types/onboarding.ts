// Public onboarding form, as the API serves it to a prospective dealer.

export type OnboardingStatus =
  | "invitation_sent"
  | "in_progress"
  | "submitted"
  | "under_review"
  | "approved"
  | "dealer_created"
  | "rejected";

export interface OnboardingBusiness {
  business_name: string | null;
  contact_name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  employee_count: number | null;
  notes: string | null;
}

/** A module or integration from the platform registry. */
export interface RegistryOption {
  key: string;
  name: string;
  description: string | null;
}

export interface OnboardingForm {
  status: OnboardingStatus;
  // False once submitted (or decided); the form is then read-only.
  editable: boolean;
  contact_name: string;
  email: string;
  business: OnboardingBusiness;
  requested_modules: string[];
  requested_integrations: string[];
  submitted_at: string | null;
  expires_at: string | null;
  modules: RegistryOption[];
  integrations: RegistryOption[];
}

export interface OnboardingPayload {
  business?: Partial<OnboardingBusiness>;
  requested_modules?: string[];
  requested_integrations?: string[];
}
