import { useEffect, useState, useCallback } from 'react';
import { Wallet, TrendingUp, TrendingDown, LogOut, Loader2 } from 'lucide-react';
import { supabase, Transaction } from '../lib/supabaseClient';
import { useAuth } from '../lib/authContext';
import TransactionForm from './TransactionForm';
import TransactionList from './TransactionList';

/**
 * Dashboard — the main authenticated screen.
 *
 * Responsibilities:
 *   1. Fetch the current user's transactions from the database on mount.
 *   2. Compute Total Balance, Total Income, Total Expense from those rows.
 *   3. Render three counter cards.
 *   4. Render the add-transaction form (refreshes the list on submit).
 *   5. Render the scrollable history table with working Delete buttons.
 *
 * All data access goes through the `supabase` client. Because RLS is enabled,
 * every SELECT / INSERT / DELETE is automatically scoped to the logged-in user
 * by the database — the frontend never needs to filter by user_id itself.
 */
export default function Dashboard() {
  const { user, signOut } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // SELECT — read all of the current user's transactions, newest first.
  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .order('date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching transactions:', error.message);
    }
    setTransactions((data as Transaction[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  // DELETE — remove a row by id, then refresh from the database so the
  // counters and the list stay perfectly in sync.
  const handleDelete = async (id: string) => {
    setDeletingId(id);
    const { error } = await supabase.from('transactions').delete().eq('id', id);
    setDeletingId(null);
    if (error) {
      console.error('Delete failed:', error.message);
      return;
    }
    await fetchTransactions();
  };

  // Compute totals from the fetched rows.
  const income = transactions
    .filter((t) => t.type === 'Income')
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const expense = transactions
    .filter((t) => t.type === 'Expense')
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const balance = income - expense;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top navigation bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-md shadow-emerald-500/25">
              <Wallet className="w-5 h-5 text-white" strokeWidth={2.2} />
            </div>
            <div>
              <h1 className="text-base font-bold text-slate-900 leading-tight">Expense Tracker</h1>
              <p className="text-xs text-slate-500 leading-tight">
                {user?.email}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3.5 py-2 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {/* Counter cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <StatCard
            label="Total Balance"
            value={balance}
            icon={<Wallet className="w-5 h-5" />}
            tone="primary"
          />
          <StatCard
            label="Total Income"
            value={income}
            icon={<TrendingUp className="w-5 h-5" />}
            tone="income"
          />
          <StatCard
            label="Total Expenses"
            value={expense}
            icon={<TrendingDown className="w-5 h-5" />}
            tone="expense"
          />
        </div>

        {/* Form + list layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <TransactionForm onAdded={fetchTransactions} />
          </div>
          <div className="lg:col-span-2">
            {loading ? (
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex items-center justify-center py-20">
                <Loader2 className="w-6 h-6 text-emerald-500 animate-spin" />
              </div>
            ) : (
              <TransactionList
                transactions={transactions}
                onDelete={handleDelete}
                deletingId={deletingId}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

// Reusable counter card.
function StatCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tone: 'primary' | 'income' | 'expense';
}) {
  const tones = {
    primary: {
      bg: 'from-slate-800 to-slate-900',
      iconWrap: 'bg-white/10 text-white',
      value: 'text-white',
      label: 'text-slate-300',
    },
    income: {
      bg: 'from-emerald-500 to-teal-600',
      iconWrap: 'bg-white/15 text-white',
      value: 'text-white',
      label: 'text-emerald-50',
    },
    expense: {
      bg: 'from-white to-white',
      iconWrap: 'bg-red-50 text-red-500',
      value: 'text-slate-900',
      label: 'text-slate-500',
    },
  }[tone];

  return (
    <div
      className={`rounded-2xl p-5 shadow-sm border ${
        tone === 'expense' ? 'border-slate-200 bg-white' : 'border-transparent bg-gradient-to-br'
      } ${tone !== 'expense' ? tones.bg : ''}`}
    >
      <div className="flex items-center justify-between mb-3">
        <span className={`text-sm font-medium ${tones.label}`}>{label}</span>
        <span className={`w-9 h-9 rounded-lg flex items-center justify-center ${tones.iconWrap}`}>
          {icon}
        </span>
      </div>
      <p className={`text-2xl font-bold tracking-tight ${tones.value}`}>
        ${value.toFixed(2)}
      </p>
    </div>
  );
}
