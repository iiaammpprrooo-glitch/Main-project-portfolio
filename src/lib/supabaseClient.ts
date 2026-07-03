/**
 * ============================================================================
 *  SUPABASE CLIENT — DATABASE CONNECTION LOGIC
 * ============================================================================
 *
 *  This single file sets up the connection between our React frontend and the
 *  Supabase backend (a real PostgreSQL database hosted in the cloud).
 *
 *  WHAT IS SUPABASE?
 *  ----------------
 *  Supabase is an open-source "Backend-as-a-Service". It gives us:
 *    1. A PostgreSQL database  -> where our data actually lives (tables, rows).
 *    2. Authentication          -> sign-up / login handled securely for us.
 *    3. Row Level Security (RLS)-> database rules that make sure a user can
 *                                  ONLY ever read or write their OWN rows.
 *
 *  HOW THE CONNECTION WORKS
 *  ------------------------
 *  - We read two values from the `.env` file:
 *      VITE_SUPABASE_URL       -> the unique web address of our database.
 *      VITE_SUPABASE_ANON_KEY  -> a public "API key" that identifies this app.
 *    (Vite only exposes env vars that start with VITE_ to the browser.)
 *
 *  - We pass both into `createClient(...)`, which returns a `supabase` object.
 *    Every other file in the app imports THIS object to talk to the database.
 *
 *  - The same `supabase` object also exposes `supabase.auth` for:
 *      supabase.auth.signUp(...)         -> create a new account
 *      supabase.auth.signInWithPassword  -> log in an existing user
 *      supabase.auth.signOut()           -> log out
 *      supabase.auth.getSession()        -> check who is currently logged in
 *      supabase.auth.onAuthStateChange   -> react to login/logout events
 *
 *  EXAMPLE DATABASE CALLS (used elsewhere in the app)
 *  --------------------------------------------------
 *    // SELECT — read rows (RLS ensures only the current user's rows return)
 *    const { data, error } = await supabase.from('transactions').select('*');
 *
 *    // INSERT — add a new row (user_id is filled in automatically by the DB)
 *    await supabase.from('transactions').insert({
 *      description, amount, category, type, date
 *    });
 *
 *    // DELETE — remove a row by its id
 *    await supabase.from('transactions').delete().eq('id', rowId);
 *
 *  NOTE FOR STUDENTS:
 *  We never store passwords ourselves. Supabase Auth hashes them securely
 *  inside the built-in `auth.users` table, which we never touch directly.
 *  Our public `users` table (created by a migration) just mirrors profile info.
 * ============================================================================
 */

import { createClient } from '@supabase/supabase-js';

// Read connection details from the environment (see .env).
// `import.meta.env` is Vite's way of exposing env vars to the browser.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase env vars. Make sure VITE_SUPABASE_URL and ' +
      'VITE_SUPABASE_ANON_KEY are set in your .env file.'
  );
}

// Create ONE shared client instance (a "singleton") for the whole app.
// Reusing the same client keeps the auth session alive across pages.
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Keep the user logged in when they refresh or reopen the tab.
    persistSession: true,
    // Refresh tokens automatically so sessions don't silently expire.
    autoRefreshToken: true,
    // Detect login/logout happening in other tabs of the same browser.
    detectSessionInUrl: true,
  },
});

// TypeScript type for a single transaction row.
// This describes the columns of the `transactions` table in the database.
export interface Transaction {
  id: string;
  user_id: string;
  description: string;
  amount: number;
  category: string;
  type: 'Income' | 'Expense';
  date: string; // ISO date string (YYYY-MM-DD)
  created_at: string;
}
