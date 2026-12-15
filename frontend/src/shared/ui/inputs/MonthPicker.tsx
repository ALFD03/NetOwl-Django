import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight, Check } from 'lucide-react';

import { useAnchoredPanel } from './useAnchoredPanel';

interface MonthPickerProps {
  value: string; // Formato 'YYYY-MM' (ej: '2026-08')
  onChange: (val: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

const MONTHS = [
  { short: 'Ene', full: 'Enero', num: '01' },
  { short: 'Feb', full: 'Febrero', num: '02' },
  { short: 'Mar', full: 'Marzo', num: '03' },
  { short: 'Abr', full: 'Abril', num: '04' },
  { short: 'May', full: 'Mayo', num: '05' },
  { short: 'Jun', full: 'Junio', num: '06' },
  { short: 'Jul', full: 'Julio', num: '07' },
  { short: 'Ago', full: 'Agosto', num: '08' },
  { short: 'Sep', full: 'Septiembre', num: '09' },
  { short: 'Oct', full: 'Octubre', num: '10' },
  { short: 'Nov', full: 'Noviembre', num: '11' },
  { short: 'Dic', full: 'Diciembre', num: '12' },
];

export function MonthPicker({
  value,
  onChange,
  placeholder = 'Seleccionar mes...',
  disabled = false,
  className = '',
}: MonthPickerProps) {
  const { isOpen, coords, triggerRef, panelRef, toggle, close } = useAnchoredPanel<HTMLButtonElement>({
    width: 288,
    estimatedHeight: 340,
  });

  // Extraer año y mes actual del valor recibido o fecha actual
  const initialYear = value ? parseInt(value.split('-')[0], 10) : new Date().getFullYear();
  const [displayYear, setDisplayYear] = useState<number>(initialYear);

  // Un valor nuevo desde fuera lleva el panel a su año. Ajuste en render, no en
  // efecto: así no hay un render intermedio con el año viejo.
  const [viewedValue, setViewedValue] = useState(value);
  if (value !== viewedValue) {
    setViewedValue(value);
    if (value) setDisplayYear(parseInt(value.split('-')[0], 10));
  }

  const handleSelectMonth = (monthNum: string) => {
    onChange(`${displayYear}-${monthNum}`);
    close();
  };

  const handleCurrentMonth = () => {
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = String(now.getMonth() + 1).padStart(2, '0');
    setDisplayYear(curYear);
    onChange(`${curYear}-${curMonth}`);
    close();
  };

  // Etiqueta formateada para el botón (ej: "Agosto 2026")
  const getFormattedLabel = () => {
    if (!value) return null;
    const [y, m] = value.split('-');
    const monthObj = MONTHS.find((item) => item.num === m);
    return monthObj ? `${monthObj.full} ${y}` : value;
  };

  const selectedMonthNum = value ? value.split('-')[1] : null;
  const selectedYearNum = value ? parseInt(value.split('-')[0], 10) : null;

  return (
    <div className={className}>
      {/* BOTÓN DISPARADOR (SOLO LECTURA, NO SE PUEDE ESCRIBIR) */}
      <button
        type="button"
        disabled={disabled}
        ref={triggerRef}
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className={`flex items-center gap-2.5 px-4 py-2 bg-surface-secondary border rounded-xl text-xs font-bold transition-all shadow-md ${
          isOpen
            ? 'border-brand ring-2 ring-brand/20 text-white'
            : 'border-slate-700 hover:border-slate-600 text-slate-300 hover:text-white'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <Calendar className="w-4 h-4 text-brand flex-shrink-0" />
        <span className={getFormattedLabel() ? 'text-white' : 'text-slate-500'}>
          {getFormattedLabel() || placeholder}
        </span>
      </button>

      {/* PANEL DESPLEGABLE, EN UN PORTAL PARA QUE NADIE LO RECORTE */}
      {isOpen && coords && createPortal(
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Mes"
          style={coords}
          className="fixed z-[100] overflow-y-auto bg-surface-secondary border border-slate-700/80 rounded-2xl p-4 shadow-2xl backdrop-blur-xl"
        >
          
          {/* HEADER CON SELECTOR DE AÑO */}
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-800">
            <button
              type="button"
              aria-label="Año anterior"
              onClick={() => setDisplayYear((prev) => prev - 1)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="text-sm font-black text-white tracking-wider">
              {displayYear}
            </span>

            <button
              type="button"
              aria-label="Año siguiente"
              onClick={() => setDisplayYear((prev) => prev + 1)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* CUADRÍCULA DE LOS 12 MESES */}
          <div className="grid grid-cols-3 gap-2">
            {MONTHS.map((m) => {
              const isSelected = selectedMonthNum === m.num && selectedYearNum === displayYear;
              return (
                <button
                  key={m.num}
                  type="button"
                  onClick={() => handleSelectMonth(m.num)}
                  className={`py-2.5 rounded-xl text-xs font-bold transition-all relative ${
                    isSelected
                      ? 'bg-brand text-white shadow-lg shadow-brand/30 font-black scale-105'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                  }`}
                >
                  {m.short}
                  {isSelected && (
                    <span className="absolute top-1 right-1">
                      <Check className="w-2.5 h-2.5 text-white" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* PIE CON ACCIONES RÁPIDAS */}
          <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-[10px] font-bold">
            <button
              type="button"
              onClick={() => {
                onChange('');
                close();
              }}
              className="text-slate-500 hover:text-rose-400 transition-colors"
            >
              Borrar
            </button>
            <button
              type="button"
              onClick={handleCurrentMonth}
              className="text-brand hover:text-brand-hover transition-colors"
            >
              Este mes
            </button>
          </div>

        </div>,
        document.body,
      )}
    </div>
  );
};