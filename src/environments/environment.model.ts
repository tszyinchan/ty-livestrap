/** Frontend config. Only public values belong here: Project URL and publishable key. */
export interface Environment {
  /** Supabase Project URL. */
  readonly supabaseUrl: string;
  /** Supabase publishable key (`sb_publishable_...`). Never put a secret or service_role key here. */
  readonly supabaseKey: string;
  /**
   * Shows "Sign in with an email code". Needs the Email provider and SMTP on the
   * Supabase project. Leave it out on hosted builds until SMTP exists.
   */
  readonly emailSignIn?: boolean;
}
