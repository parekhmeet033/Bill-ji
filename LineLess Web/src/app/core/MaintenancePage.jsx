import { Store, Wrench, RefreshCw, Mail, Clock } from 'lucide-react';
import { useMaintenance } from './MaintenanceContext';

export default function MaintenancePage() {
  const { platformName, supportEmail, checking, checkStatus } = useMaintenance();

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10 text-secondary dark:bg-slate-950 dark:text-slate-100">
      <div className="w-full max-w-md rounded-3xl border border-slate-100 bg-white p-8 text-center shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-6 flex items-center justify-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Store className="h-5 w-5" />
          </div>
          <span className="text-xl font-black tracking-tight text-secondary dark:text-white">
            {platformName || 'BillJi'}
          </span>
        </div>

        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-500 ring-1 ring-amber-200/70 dark:bg-amber-500/10 dark:ring-amber-500/20">
          <Wrench className="h-8 w-8" />
        </div>

        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
          <Clock className="h-3.5 w-3.5" />
          <span>Scheduled Maintenance</span>
        </div>

        <h1 className="text-2xl font-black tracking-tight text-secondary dark:text-white">
          We&apos;ll be right back
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
          The service portal is temporarily paused while we perform system maintenance.
          Your data is safe and everything will be back online shortly.
        </p>

        <button
          type="button"
          onClick={checkStatus}
          disabled={checking}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
          <span>{checking ? 'Checking status…' : 'Check again'}</span>
        </button>

        {supportEmail && (
          <p className="mt-5 text-xs text-slate-400 dark:text-slate-500">
            Need urgent help? Contact{' '}
            <a
              href={`mailto:${supportEmail}`}
              className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
            >
              <Mail className="h-3 w-3" />
              {supportEmail}
            </a>
          </p>
        )}
      </div>
    </div>
  );
}
