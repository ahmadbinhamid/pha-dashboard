export interface AuthUser {
  _id: string;
  tenant_id: string | null;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  profile_image: string | null;
  role: "user" | "admin" | "superadmin";
  status: number;
  verified_at: string | null;
  two_factor_enabled: boolean;
  created_at: string;
  updated_at: string;
}

// Password accepted, emailed code still needed.
export interface LoginChallenge {
  email: string;
  pending_token: string;
}

// Mirrors the fields PUT /user (updateProfile) actually accepts.
export interface ProfileFormState {
  first_name: string;
  last_name: string;
}

// changePassword's payload plus the client-only confirm field.
export interface PasswordFormState {
  current_password: string;
  new_password: string;
  confirm_password: string;
}
