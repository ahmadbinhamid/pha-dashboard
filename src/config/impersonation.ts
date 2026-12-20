// Super admin impersonation: where its token lives and where it lands.

// sessionStorage: one tab only, gone when it closes; never the real login.
export const IMPERSONATION_TOKEN_KEY = "impersonation_token";

// Shown after Exit, expiry, or the console ending the session.
export const IMPERSONATION_ENDED_PATH = "/impersonation-ended";

// The console's link puts the token in the fragment, never the query.
export const IMPERSONATION_HASH_PARAM = "token";
