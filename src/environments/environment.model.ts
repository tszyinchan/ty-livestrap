/** Frontend config. Only public values belong here: Project URL and publishable key. */
export interface Environment {
  /** Supabase Project URL. */
  readonly supabaseUrl: string;
  /** Supabase publishable key (`sb_publishable_...`). Never put a secret or service_role key here. */
  readonly supabaseKey: string;
}
