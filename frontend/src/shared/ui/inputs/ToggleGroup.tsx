import { isValidElement, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

import { cn } from '@/shared/lib/cn';

export interface ToggleOption {
  key: string;
  label: string;
  /** Either a rendered element or a lucide component to instantiate. */
  icon?: ReactNode | LucideIcon;
}

export interface ToggleGroupProps {
  options: ToggleOption[];
  activeKey: string;
  onChange: (key: string) => void;
  className?: string;
  label?: string;
}

function renderIcon(icon?: ReactNode | LucideIcon) {
  if (!icon) return null;
  if (isValidElement(icon)) return icon;

  const Icon = icon as LucideIcon;
  return <Icon className="h-4 w-4" aria-hidden />;
}

/**
 * Segmented control for switching between mutually exclusive views.
 *
 * Por debajo de `lg` es una tira con scroll horizontal: los nueve catálogos
 * envueltos ocupaban media pantalla de un teléfono antes de llegar a los datos. Desde `lg` envuelve en filas.
 */
export function ToggleGroup({ options, activeKey, onChange, className, label }: ToggleGroupProps) {
  const buttons = (
    <div role={label ? "group" : undefined} aria-label={label} className={cn('flex max-w-full gap-2 overflow-x-auto py-1 lg:flex-wrap lg:overflow-visible', className)}>
      {options.map((option) => {
        const isActive = activeKey === option.key;

        return (
          <button
            key={option.key}
            type="button"
            onClick={() => onChange(option.key)}
            aria-pressed={isActive}
            className={cn(
              'flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-black uppercase tracking-wider transition-all sm:px-5',
              isActive
                ? 'scale-105 bg-brand text-white shadow-lg shadow-brand/30'
                : 'text-slate-400 hover:bg-white/5 hover:text-white',
            )}
          >
            {renderIcon(option.icon)}
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
  if (!label) return buttons;
  return (
    <div className="flex w-full min-w-0 items-center gap-1 rounded-2xl border border-slate-700/50 bg-surface-secondary p-1.5 sm:w-auto sm:max-w-full">
      <span className="shrink-0 border-r border-slate-800 px-3 text-[10px] font-black uppercase text-slate-500">
        {label}
      </span>
      {buttons}
    </div>
  );
}
