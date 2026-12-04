import { useState } from 'react';
import { DollarSign, RefreshCw, TrendingUp } from 'lucide-react';

import { cn } from '@/shared/lib/cn';
import { FilterField } from '@/shared/ui';

/**
 * La tasa del mes: la que trae el BCV, corregible a mano.
 *
 * El reporte la consulta solo la primera vez que hace falta —la tasa del
 * primer día publicado de un mes pasado ya no cambia—, así que aquí solo se
 * enseña, con dos escapes: teclearla, cuando hay que declarar y el servicio no
 * responde, y volver a consultarla, cuando se tecleó de más o el servicio ya
 * responde.
 *
 * Se guarda al salir del campo y no en cada pulsación: cada guardado es una
 * escritura, y guardar «3», «36», «36,5» de camino a «36,50» dejaría en la base
 * de datos tres tasas que nadie quiso.
 */
export function BcvRateField({
  rate,
  rateSource,
  onRateChange,
  onRateFetch: onFetchRate,
  disabled,
  readOnly,
}: {
  rate: number;
  rateSource?: string;
  disabled: boolean;
  readOnly: boolean;
  onRateChange: (rateValue: number) => void;
  onRateFetch: () => Promise<void>;
}) {
  const [text, setText] = useState(rate ? String(rate) : '');
  const [fetching, setFetching] = useState(false);

  // El periodo cambia y con él su tasa: el campo tiene que seguir al reporte,
  // no quedarse con lo que se tecleó para el mes anterior. Se ajusta durante
  // el renderizado y no en un efecto, que provocaría una pintada de más con el
  // valor viejo antes de corregirse.
  const [viewedRate, setViewedRate] = useState(rate);
  if (rate !== viewedRate) {
    setViewedRate(rate);
    setText(rate ? String(rate) : '');
  }

  const confirm = () => {
    // La coma es lo que se teclea en español y `Number` no la entiende.
    const value = Number(text.replace(',', '.'));
    if (!Number.isFinite(value) || value < 0) {
      setText(rate ? String(rate) : '');
      return;
    }
    if (!disabled && !readOnly && value !== rate) onRateChange(value);
  };

  const fetchData = async () => {
    setFetching(true);
    try {
      await onFetchRate();
    } finally {
      setFetching(false);
    }
  };

  return (
    <FilterField
      label="Tasa BCV"
      icon={<DollarSign className="h-4 w-4 text-brand" />}
      title={[
        'Tasa del BCV con la que se declara la renta básica de este mes.',
        rateSource ? `Origen: ${rateSource}.` : 'Sin fijar: las rentas se exportan vacías.',
      ].join(' ')}
    >
      <input
        type="text"
        inputMode="decimal"
        aria-label="Tasa del BCV"
        value={text}
        readOnly={readOnly}
        disabled={disabled}
        placeholder="Sin fijar"
        onChange={(event) => setText(event.target.value)}
        onBlur={confirm}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur();
        }}
        className="w-24 min-w-0 flex-1 bg-transparent px-4 py-2.5 text-xs font-bold text-white placeholder-slate-500 outline-none sm:flex-none"
      />
      {!readOnly && (
        <button
          type="button"
          onClick={fetchData}
          disabled={fetching || disabled}
          title="Volver a consultar la tasa del BCV para este mes"
          aria-label="Volver a consultar la tasa del BCV"
          className="border-l border-slate-700/50 px-3 py-2.5 text-slate-400 transition-colors hover:text-white disabled:opacity-50"
        >
          <RefreshCw className={cn('h-4 w-4', fetching && 'animate-spin')} />
        </button>
      )}
    </FilterField>
  );
}

/**
 * La tasa de hoy, al lado de la del mes.
 *
 * Se enseña sin poder editarla, y es la diferencia con la del mes: aquella es
 * un dato del periodo que se declara y se puede corregir a mano; esta es lo
 * que el BCV publica hoy, y escribirla a mano no querría decir nada. Solo sirve
 * para dos cosas: comparar de un vistazo cuánto se ha movido desde que se
 * declaró, y exportar el formulario valorado a día de hoy.
 */
export function CurrentRateField({
  rate,
  source,
  loading,
  onReload,
}: {
  rate: number;
  source: string;
  loading: boolean;
  onReload: () => Promise<void>;
}) {
  return (
    <FilterField
      label="Tasa hoy"
      icon={<TrendingUp className="h-4 w-4 text-brand" />}
      title={[
        'Última tasa publicada por el BCV. No es la que declara el periodo:',
        'sirve para exportar el formulario valorado a día de hoy.',
        source ? `Origen: ${source}.` : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span className="flex-1 px-4 py-2.5 text-xs font-bold text-white sm:flex-none">
        {rate > 0 ? rate.toLocaleString('es-VE', { maximumFractionDigits: 4 }) : '—'}
      </span>
      <button
        type="button"
        onClick={() => {
          void onReload();
        }}
        disabled={loading}
        title="Volver a consultar la tasa vigente del BCV"
        aria-label="Volver a consultar la tasa vigente del BCV"
        className="border-l border-slate-700/50 px-3 py-2.5 text-slate-400 transition-colors hover:text-white disabled:opacity-50"
      >
        <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
      </button>
    </FilterField>
  );
}
