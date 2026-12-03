/** Shown instantly while an owner page loads (the shell stays in place, only the content area shows this). */
export default function Loading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-56 rounded-lg bg-slate-200 dark:bg-slate-800" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-24 rounded-2xl bg-slate-200/80 dark:bg-slate-800/80" />)}
      </div>
      <div className="h-64 rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
    </div>
  );
}
