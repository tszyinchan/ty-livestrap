import { Environment } from './environment.model';

/**
 * Local development against `npx supabase start` (Docker).
 *
 * The Cloudflare build overwrites this file with the hosted project values
 * (public Project URL and publishable key from build environment variables):
 *
 *   mkdir -p src/environments && echo "import { Environment } from './environment.model'; export const environment: Environment = { supabaseUrl: '$SUPABASE_URL', supabaseKey: '$SUPABASE_KEY' };" > src/environments/environment.ts && npm run build
 */
export const environment: Environment = {
  supabaseUrl: 'http://127.0.0.1:54321',
  supabaseKey: 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH',
  emailSignIn: true,
  devTools: true,
};
