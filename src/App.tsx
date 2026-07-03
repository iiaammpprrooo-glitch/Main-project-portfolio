import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './lib/authContext';
import AuthScreen from './components/AuthScreen';
import Dashboard from './components/Dashboard';

/**
 * App — the root component.
 *
 * It wraps everything in <AuthProvider> so any child can call useAuth().
 * The inner <Gate> component decides what to show based on auth state:
 *   - loading  -> spinner
 *   - no user  -> AuthScreen (login / signup)
 *   - user     -> Dashboard (the main app)
 */
function Gate() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-7 h-7 text-emerald-500 animate-spin" />
      </div>
    );
  }
  return user ? <Dashboard /> : <AuthScreen />;
}

export default function App() {
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  );
}
