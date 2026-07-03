/*
# Expense Tracker — users + transactions tables

1. Overview
   This migration sets up the backend database for a multi-user Expense Tracker.
   Each signed-in user can ONLY see and modify their own transactions.
   Authentication is handled by Supabase Auth (the built-in auth.users table);
   we do NOT store passwords ourselves.

2. New Tables
   a) `users` (public profile table)
      - id            uuid, primary key, matches the auth user's id
      - email         text, unique, not null
      - full_name     text, optional display name
      - created_at    timestamptz, defaults to now()
      This mirrors basic profile info for the authenticated user. The id is
      linked to auth.users so the profile row is owned by that auth user.

   b) `transactions` (the core data table)
      - id            uuid, primary key
      - user_id       uuid, NOT NULL, defaults to auth.uid() (the logged-in
                      user). This default is what lets the frontend insert a
                      row WITHOUT passing user_id and still satisfy RLS.
      - description   text, not null  (e.g. "Grocery shopping")
      - amount        numeric(12,2), not null  (e.g. 42.50)
      - category      text, not null  (e.g. "Food", "Salary", "Transport")
      - type          text, not null, CHECK constraint limits to 'Income' or 'Expense'
      - date          date, not null  (the day the transaction occurred)
      - created_at    timestamptz, defaults to now()
      - foreign key user_id -> auth.users(id) ON DELETE CASCADE
        (if the auth user is deleted, their transactions are deleted too)

3. Security (Row Level Security)
   RLS is enabled on BOTH tables. Each table gets 4 separate policies
   (SELECT, INSERT, UPDATE, DELETE) scoped to `authenticated` users, using
   `auth.uid()` to check ownership. A user can never read or write another
   user's rows.

4. Important notes
   - We use `DEFAULT auth.uid()` on transactions.user_id so client inserts
     that omit user_id still pass the INSERT WITH CHECK policy.
   - Policies are dropped first (DROP POLICY IF EXISTS) so this migration is
     safe to re-run.
   - No destructive DROP TABLE / DELETE statements — data is preserved.
*/

-- ---------------------------------------------------------------------------
-- 1) Public `users` profile table
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id         uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email      text UNIQUE NOT NULL,
  full_name  text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- A user can read only their own profile row.
DROP POLICY IF EXISTS "select_own_user" ON users;
CREATE POLICY "select_own_user"
  ON users FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- A user can insert only their own profile row (id must match their auth id).
DROP POLICY IF EXISTS "insert_own_user" ON users;
CREATE POLICY "insert_own_user"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- A user can update only their own profile row.
DROP POLICY IF EXISTS "update_own_user" ON users;
CREATE POLICY "update_own_user"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- A user can delete only their own profile row.
DROP POLICY IF EXISTS "delete_own_user" ON users;
CREATE POLICY "delete_own_user"
  ON users FOR DELETE
  TO authenticated
  USING (auth.uid() = id);

-- ---------------------------------------------------------------------------
-- 2) `transactions` table (linked to each user)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS transactions (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  description text NOT NULL,
  amount      numeric(12,2) NOT NULL,
  category    text NOT NULL,
  type        text NOT NULL CHECK (type IN ('Income', 'Expense')),
  date        date NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- A user can read only their own transactions.
DROP POLICY IF EXISTS "select_own_transactions" ON transactions;
CREATE POLICY "select_own_transactions"
  ON transactions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- A user can insert only transactions owned by themselves.
DROP POLICY IF EXISTS "insert_own_transactions" ON transactions;
CREATE POLICY "insert_own_transactions"
  ON transactions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- A user can update only their own transactions.
DROP POLICY IF EXISTS "update_own_transactions" ON transactions;
CREATE POLICY "update_own_transactions"
  ON transactions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- A user can delete only their own transactions.
DROP POLICY IF EXISTS "delete_own_transactions" ON transactions;
CREATE POLICY "delete_own_transactions"
  ON transactions FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Speed up queries that filter by user (the most common access pattern).
CREATE INDEX IF NOT EXISTS idx_transactions_user_id
  ON transactions(user_id);
