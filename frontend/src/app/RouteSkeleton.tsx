import { AppLayout } from '@/shared/layout/AppLayout';

export function RouteSkeleton({ withLayout = false }: { withLayout?: boolean }) {
  const skeleton = (
    <div role="status" className="grid gap-4">
      <span className="sr-only">Cargando…</span>
      <div aria-hidden="true" className="grid gap-4 motion-safe:animate-pulse">
        <div className="h-7 w-48 max-w-full rounded-lg bg-surface-tertiary" />
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-24 rounded-xl bg-surface-secondary" />
          ))}
        </div>
        <div className="h-56 rounded-xl bg-surface-secondary" />
      </div>
    </div>
  );
  return withLayout ? <AppLayout>{skeleton}</AppLayout> : <main className="p-6 lg:p-8">{skeleton}</main>;
}
