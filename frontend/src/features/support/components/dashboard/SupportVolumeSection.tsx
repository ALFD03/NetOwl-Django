import { AlertTriangle, ArrowRightLeft, CheckCircle2, Layers, Users, XCircle } from 'lucide-react';
import { MetricCard } from '@/shared/ui';
import { formatInteger } from '@/shared/utils';

import type { useSupportDashboard } from '../../hooks/useSupportDashboard';
import { CloseSources } from '../CloseSources';
import { Section } from '../Section';

type Dashboard = ReturnType<typeof useSupportDashboard>;

export function SupportVolumeSection({
  stats,
  periodsLabel,
}: {
  stats: Dashboard['stats'];
  periodsLabel: string;
}) {
  return (
    <Section
      id="volumen"
      title="Volumen y cierre"
      description="Cuánto entra y cuánto se despacha en un mes típico, y de dónde vienen los cierres."
      scope={periodsLabel}
      icon={<Layers />}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <MetricCard
          label="Creados / Mes"
          value={formatInteger(stats.tickets_created)}
          color="slate"
          subValue="Suma de los grupos: un escalado entra en ATC y en Soporte"
          icon={<Users className="h-4 w-4 text-slate-300" />}
        />
        <MetricCard
          label="Cerrados / Mes"
          value={formatInteger(stats.tickets_closed)}
          color="blue"
          subValue="Resueltos, cancelados y escalados por ATC"
          icon={<Layers className="h-4 w-4 text-sky-400" />}
        />
        <MetricCard
          label="% Resueltos"
          value={`${stats.pct_resolved}%`}
          color="green"
          subValue="Sobre los cerrados del mes"
          icon={<CheckCircle2 className="h-4 w-4 text-emerald-400" />}
        />
        <MetricCard
          label="% Cancelados"
          value={`${stats.pct_cancelled}%`}
          color="red"
          subValue="Sobre los cerrados del mes"
          icon={<XCircle className="h-4 w-4 text-rose-400" />}
        />
        <MetricCard
          label="% Escalados a Soporte"
          value={`${stats.pct_escalated}%`}
          color="yellow"
          subValue={`${formatInteger(stats.tickets_escalated)} / mes · ATC los da por cerrados`}
          icon={<ArrowRightLeft className="h-4 w-4 text-amber-400" />}
        />
        <MetricCard
          label="% Rezagados"
          value={`${stats.pct_lagging}%`}
          color="yellow"
          subValue="Creados que no cerraron en su mes"
          icon={<AlertTriangle className="h-4 w-4 text-amber-400" />}
        />
      </div>

      <CloseSources stats={stats} />
    </Section>
  );
}
