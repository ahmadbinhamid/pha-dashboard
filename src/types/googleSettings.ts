// Consent first; a Merchant Center account is picked after (spec §9).

export interface GoogleConnectUrlResponse {
  url: string;
}

export interface GoogleConnectAccount {
  accountId: string;
  accountName: string | null;
}

export interface GoogleAccountsResponse {
  accounts: GoogleConnectAccount[];
  // false when accounts.list isn't usable; UI falls back to a manual ID field.
  listSupported: boolean;
  message?: string;
}

export interface GoogleCompleteConnectPayload {
  merchantId: string;
  targetCountry: string;
  // Optional; completeConnect defaults these server-side.
  feedLabel?: string;
  contentLanguage?: string;
}
