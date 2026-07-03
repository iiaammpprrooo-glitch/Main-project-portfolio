import { Trash2, Loader2, ArrowDownLeft, ArrowUpRight, Inbox } from 'lucide-react';
import { Transaction } from '../lib/supabaseClient';

/**
 * TransactionList — the scrollable history table with working Delete buttons.
 *
 * Props:
 *   - transactions: the rows fetched from the database (passed down by parent).
 *   - onDelete:     callback the parent runs after a row is removed, so it can
 *                   refresh the list + counters from the database.
 *
 * The actual DELETE call lives in the parent (Dashboard) so that the counters
 * and the list stay in sync. This component just renders rows and triggers it.
 */
export default function TransactionList({
  transactions,
  onDelete,
  deletingId,
}: {
  transactions: Transaction[];
  onDelete: (id: string) => void;
  deletingId: string | null;
}) {
  if (transactions.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Transaction History</h2>
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center mb-3">
            <Inbox className="w-7 h-7 text-slate-400" />
          </div>
          <p className="text-slate-500 font-medium">No transactions yet</p>
          <p className="text-sm text-slate-400 mt-1">Add your first transaction using the form.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
        <h2 className="text-lg font-semibold text-slate-900">Transaction History</h2>
        <span className="text-sm text-slate-400">{transactions.length} records</span>
      </div>

      {/* Scrollable table area */}
      <div className="overflow-auto max-h-[480px]">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 sticky top-0 z-10">
            <tr className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <th className="px-6 py-3">Description</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3 text-right">Amount</th>
              <th className="px-6 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {transactions.map((t) => {
              const isIncome = t.type === 'Income';
              const isDeleting = deletingId === t.id;
              return (
                <tr
                  key={t.id}
                  className={`hover:bg-slate-50/70 transition-colors ${isDeleting ? 'opacity-50' : ''}`}
                >
                  <td className="px-6 py-3.5">
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          isIncome ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'
                        }`}
                      >
                        {isIncome ? (
                          <ArrowDownLeft className="w-4 h-4" />
                        ) : (
                          <ArrowUpRight className="w-4 h-4" />
                        )}
                      </span>
                      <span className="font-medium text-slate-800">{t.description}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className="inline-flex px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 text-xs font-medium">
                      {t.category}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex px-2.5 py-1 rounded-md text-xs font-medium ${
                        isIncome
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-red-50 text-red-600'
                      }`}
                    >
                      {t.type}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-slate-500 whitespace-nowrap">
                    {new Date(t.date).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </td>
                  <td
                    className={`px-4 py-3.5 text-right font-semibold whitespace-nowrap ${
                      isIncome ? 'text-emerald-600' : 'text-red-500'
                    }`}
                  >
                    {isIncome ? '+' : '-'}${Number(t.amount).toFixed(2)}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => onDelete(t.id)}
                      disabled={isDeleting}
                      title="Delete this transaction"
                      className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors disabled:cursor-not-allowed"
                    >
                      {isDeleting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Trash2 className="w-4 h-4" />
                      )}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
