import { ProgressBar } from '../primitives/ProgressBar';
import type { MetricColor } from '../theme/types';
import { StatTile } from './StatTile';

interface CompositionItem {
  label: string;
  barLabel?: string;
  rate: number;
  valueLabel: string;
  caption: string;
  tone: MetricColor;
  barTone?: MetricColor;
}

export function CompositionBreakdown({ items }: { items: CompositionItem[] }) {
  return (
    <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-2">
      <div className="grid grid-cols-2 gap-3">
        {items.map(({ label, valueLabel, caption, tone }) => (
          <StatTile
            key={label}
            label={label}
            value={valueLabel}
            caption={caption}
            tone={tone}
            variant="boxed"
            mono
          />
        ))}
      </div>
      <div className="space-y-3">
        {items.map(({ label, barLabel, rate, valueLabel, tone, barTone }) => (
          <ProgressBar
            key={label}
            label={barLabel ?? label}
            percent={rate}
            valueLabel={valueLabel}
            color={barTone ?? tone}
          />
        ))}
      </div>
    </div>
  );
}
