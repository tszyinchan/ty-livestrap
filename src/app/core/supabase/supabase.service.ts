import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../../environments/environment';

/** The one Supabase client for the app. Services inject this, never `createClient`. */
@Injectable({ providedIn: 'root' })
export class SupabaseService {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly client: SupabaseClient = createClient(
    environment.supabaseUrl,
    environment.supabaseKey,
    {
      auth: {
        persistSession: this.browser,
        autoRefreshToken: this.browser,
        storageKey: 'livestrap-v1-storage',
        // OAuth and email links return to the app with a code in the URL.
        detectSessionInUrl: this.browser,
        flowType: 'pkce',
        // Skip the cross-tab Web Lock: it can hang a tab after a hot reload.
        lock: async (_name, _acquireTimeout, callback) => await callback(),
      },
    },
  );
}
