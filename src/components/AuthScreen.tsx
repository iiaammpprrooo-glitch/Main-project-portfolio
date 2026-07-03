import { useState, FormEvent } from 'react';
import { Wallet, Mail, Lock, User as UserIcon, ArrowRight, Loader2, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';

/**
 * AuthScreen — the Login / Sign Up page.
 *
 * This is the entry point for unauthenticated users. It toggles between two
 * modes with a single form:
 *
 *   - "signup": calls supabase.auth.signUp({ email, password })
 *     Supabase creates a new account in its secure auth.users table and hashes
 *     the password for us. We then insert a matching row into our public
 *     `users` profile table (id = the new auth user's id).
 *
 *   - "login": calls supabase.auth.signInWithPassword({ email, password })
 *     Supabase verifies the credentials and returns a session.
 *
 * Email confirmation is OFF, so signup logs the user in immediately.
 */
export default function AuthScreen() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isSignup = mode === 'signup';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (isSignup) {
        // 1) Create the auth account. Supabase hashes the password securely.
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName } },
        });
        if (error) throw error;

        // 2) Insert a profile row into our public `users` table.
        //    The id MUST match the auth user's id so RLS ownership checks pass.
        const authUser = data.user;
        if (authUser) {
          const { error: profileError } = await supabase.from('users').insert({
            id: authUser.id,
            email: authUser.email,
            full_name: fullName || null,
          });
          if (profileError) {
            // If the profile insert fails (e.g. duplicate), surface it but
            // don't block — the auth account was already created.
            console.warn('Profile insert failed:', profileError.message);
          }
        }
      } else {
        // Log in an existing user.
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Something went wrong.';
      // Translate common Supabase errors into friendlier text.
      if (message.includes('Invalid login credentials')) {
        setError('Incorrect email or password.');
      } else if (message.includes('already registered') || message.includes('already been registered')) {
        setError('An account with this email already exists. Try logging in.');
      } else if (message.includes('Password should be at least')) {
        setError('Password must be at least 6 characters.');
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setMode(isSignup ? 'login' : 'signup');
    setError(null);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-white to-emerald-50/40 px-4 py-10">
      <div className="w-full max-w-md">
        {/* Brand header */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/30 mb-4">
            <Wallet className="w-7 h-7 text-white" strokeWidth={2.2} />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Expense Tracker</h1>
          <p className="text-sm text-slate-500 mt-1">
            {isSignup ? 'Create your account to get started' : 'Welcome back. Please sign in.'}
          </p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/60 border border-slate-100 p-7">
          {/* Mode toggle */}
          <div className="flex p-1 bg-slate-100 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${
                !isSignup ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('signup')}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${
                isSignup ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignup && (
              <Field
                icon={<UserIcon className="w-4 h-4" />}
                label="Full Name"
                type="text"
                placeholder="Jane Doe"
                value={fullName}
                onChange={setFullName}
                required
              />
            )}
            <Field
              icon={<Mail className="w-4 h-4" />}
              label="Email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={setEmail}
              required
            />
            <Field
              icon={<Lock className="w-4 h-4" />}
              label="Password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={setPassword}
              required
              minLength={6}
            />

            {error && (
              <div className="flex items-start gap-2 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2.5">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-semibold py-3 rounded-xl shadow-md shadow-emerald-500/25 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  {isSignup ? 'Create Account' : 'Sign In'}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-5">
            {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button
              type="button"
              onClick={switchMode}
              className="font-semibold text-emerald-600 hover:text-emerald-700 transition-colors"
            >
              {isSignup ? 'Sign in' : 'Sign up'}
            </button>
          </p>
        </div>

        <p className="text-center text-xs text-slate-400 mt-6">
          Secured by Supabase Auth · Passwords are hashed, never stored in plain text.
        </p>
      </div>
    </div>
  );
}

// Small reusable input field with icon + label.
function Field({
  icon,
  label,
  type,
  placeholder,
  value,
  onChange,
  required,
  minLength,
}: {
  icon: React.ReactNode;
  label: string;
  type: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  minLength?: number;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1.5">{label}</label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">{icon}</span>
        <input
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          minLength={minLength}
          className="w-full pl-10 pr-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-400 focus:bg-white transition-all"
        />
      </div>
    </div>
  );
}
