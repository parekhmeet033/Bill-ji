import { useCallback, useState } from 'react';
import {
  IndianRupee,
  ShoppingBag,
  CalendarRange,
  Banknote,
  Smartphone,
  Wallet,
  XCircle,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  Loader2
} from 'lucide-react';
import { fetchReports } from './reportsApi';
import { fetchAllOrders } from '../orders/ordersApi';
import { useApiQuery } from '../../core/useApiQuery';
import { PageHeader, Card, StatCard, Loader, ErrorState } from '../../components/ui';
import Donut from '../../components/Donut';

const money = (v) => `₹${Number(v || 0).toFixed(2)}`;

const STATUS_COLORS = { pending: '#f59e0b', running: '#3b82f6', completed: '#22c55e', dispatched: '#64748b', cancelled: '#ef4444' };
const PAY_COLORS = { upi: '#FE701A', cash: '#22c55e', part_payment: '#8b5cf6', unpaid: '#cbd5e1' };

function Charts() {
  const { data: orders, loading } = useApiQuery(fetchAllOrders, []);
  if (loading) return null;
  const list = orders || [];

  const statusCounts = {};
  const payCounts = {};
  list.forEach((o) => {
    const s = String(o.status || '').toLowerCase();
    if (s) statusCounts[s] = (statusCounts[s] || 0) + 1;
    const p = String(o.payment_type || '').toLowerCase() || 'unpaid';
    payCounts[p] = (payCounts[p] || 0) + 1;
  });
  const statusSeg = Object.entries(statusCounts).map(([k, v]) => ({ label: k, value: v, color: STATUS_COLORS[k] || '#94a3b8' }));
  const paySeg = Object.entries(payCounts).map(([k, v]) => ({ label: k === 'part_payment' ? 'part' : k, value: v, color: PAY_COLORS[k] || '#94a3b8' }));

  return (
    <div className="mt-6 grid gap-4 md:grid-cols-2">
      <Card><Donut title="Order status" segments={statusSeg} /></Card>
      <Card><Donut title="Payment type" segments={paySeg} /></Card>
    </div>
  );
}

function PinGate({ onVerified }) {
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleaned = pin.trim();
    if (!cleaned) {
      setErrorMsg('Please enter your security PIN to access reports.');
      return;
    }
    setVerifying(true);
    setErrorMsg('');
    try {
      await fetchReports({ userPin: cleaned });
      onVerified(cleaned);
    } catch (err) {
      setErrorMsg(err?.message || 'Invalid PIN provided. Please try again.');
      setPin('');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <>
      <PageHeader title="Reports" subtitle="Sales analytics & performance" />
      <div className="mx-auto mt-10 max-w-md">
        <Card className="p-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Lock className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-black text-secondary dark:text-white">Enter PIN</h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Access to reports is restricted. Please enter your security PIN to view sales analytics.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4 text-left">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Security PIN
              </label>
              <div className="relative">
                <input
                  type={showPin ? 'text' : 'password'}
                  inputMode="numeric"
                  autoFocus
                  maxLength={6}
                  value={pin}
                  onChange={(e) => {
                    setPin(e.target.value.replace(/\D/g, ''));
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="Enter 6-digit PIN"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-4 pr-11 text-center text-lg font-bold tracking-[0.35em] outline-none transition-colors focus:border-primary focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                >
                  {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-center text-xs font-semibold text-red-600 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={verifying}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3 text-sm font-bold text-white shadow-md transition-all hover:bg-primary-dark disabled:opacity-60"
            >
              {verifying ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Verifying…</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  <span>Enter PIN &amp; View Reports</span>
                </>
              )}
            </button>
          </form>
        </Card>
      </div>
    </>
  );
}

function ReportsContent({ verifiedPin, onLock }) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [applied, setApplied] = useState({ userPin: verifiedPin, startDate: '', endDate: '' });

  const loader = useCallback(() => fetchReports(applied), [applied]);
  const { data, loading, error, refetch } = useApiQuery(loader, [applied]);

  const apply = () => setApplied({ userPin: verifiedPin, startDate, endDate });
  const isRange = !!(applied.startDate && applied.endDate);
  const d = data || {};

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="Sales analytics & performance"
        action={
          <button
            type="button"
            onClick={onLock}
            className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition-colors hover:border-primary hover:text-primary dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Lock Reports</span>
          </button>
        }
      />

      <Card className="mb-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-xs font-bold text-slate-600">From
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="mt-1 block rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-primary" />
          </label>
          <label className="text-xs font-bold text-slate-600">To
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="mt-1 block rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-primary" />
          </label>
          <button onClick={apply} className="rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-dark">Apply</button>
          {(applied.startDate || applied.endDate) && (
            <button onClick={() => { setStartDate(''); setEndDate(''); setApplied({ userPin: verifiedPin, startDate: '', endDate: '' }); }} className="rounded-full border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-500">Clear</button>
          )}
        </div>
      </Card>

      {loading ? <Loader /> : error ? <ErrorState error={error} onRetry={refetch} /> : (
        isRange ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Range Revenue" value={money(d.total_sales)} icon={CalendarRange} />
            <StatCard label="Range Orders" value={d.total_orders ?? 0} icon={ShoppingBag} />
            <StatCard label="Range UPI" value={money(d.total_upi_sales)} icon={Smartphone} />
            <StatCard label="Range Cash" value={money(d.total_cash_sales)} icon={Banknote} accent="text-green-500" />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Today Revenue" value={money(d.today_revenue)} icon={IndianRupee} />
            <StatCard label="Weekly Sales" value={money(d.weekly_sales)} icon={CalendarRange} accent="text-green-500" />
            <StatCard label="Total Sales" value={money(d.total_sales)} icon={Wallet} />
            <StatCard label="Total Orders" value={d.total_orders ?? 0} icon={ShoppingBag} />
            <StatCard label="Today UPI" value={money(d.today_upi_payment)} icon={Smartphone} />
            <StatCard label="Today Cash" value={money(d.today_cash_payment)} icon={Banknote} accent="text-green-500" />
            <StatCard label="Total UPI" value={money(d.total_upi_sales)} icon={Smartphone} />
            <StatCard label="Total Cash" value={money(d.total_cash_sales)} icon={Banknote} accent="text-green-500" />
          </div>
        )
      )}

      {!loading && !error && Number(d.orders_cancelled) > 0 && (
        <Card className="mt-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-500"><XCircle className="h-5 w-5" /></div>
          <div><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Cancelled orders</p><p className="text-lg font-black">{d.orders_cancelled}</p></div>
        </Card>
      )}

      <Charts />
    </>
  );
}

export default function ReportsPage() {
  const [verifiedPin, setVerifiedPin] = useState(null);

  if (verifiedPin === null) {
    return <PinGate onVerified={setVerifiedPin} />;
  }

  return <ReportsContent verifiedPin={verifiedPin} onLock={() => setVerifiedPin(null)} />;
}
