/** Product key in `core_product_access`. Matches the `livestrap` product in the database. */
export const LIVESTRAP_PRODUCT = 'livestrap';

/** OAuth providers enabled in the Supabase project. */
export enum AuthProvider {
  GitHub = 'github',
  Google = 'google',
}

/**
 * Sent on every Google and GitHub authorize request. Both providers otherwise
 * reuse the browser's current sign-in and skip the account picker.
 */
export const OAUTH_PROMPT_SELECT_ACCOUNT = 'select_account';

/** Outcome of `core_redeem_invite_code`. Expected outcomes are returned, not raised. */
export enum RedeemStatus {
  Redeemed = 'redeemed',
  AlreadyHasAccess = 'already_has_access',
  Invalid = 'invalid',
  Locked = 'locked',
}

export interface RedeemResult {
  status: RedeemStatus;
  /** Present when `status` is `Invalid`. */
  attemptsLeft?: number;
  /** Present when `status` is `Locked`. */
  retryAfterSeconds?: number;
  /** Present when `status` is `Redeemed`. */
  products?: string[];
}
