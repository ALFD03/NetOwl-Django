import { useCallback, useEffect, useRef, useState } from 'react';

import { apiClient, onDataChanged } from '@/shared/lib/api';
import { getApiErrorMessage } from '@/shared/lib/api/client';

const DELAY_MS = 180;
const NEIGHBORS = 2;
const CACHE_LIMIT = 12;

interface DayData<T> {
  day: number;
  payload: T;
}

interface Options<T> {
  url: string;
  period: string;
  day: number;
  days: number[];
  initial?: DayData<T> | null;
}

interface Cache<T> {
  scope: string;
  days: Map<number, T>;
  last: DayData<T> | null;
  failed: Map<number, string>;
}

function seed<T>(scope: string, initial: DayData<T> | null = null): Cache<T> {
  return {
    scope,
    days: initial ? new Map([[initial.day, initial.payload]]) : new Map(),
    last: initial,
    failed: new Map(),
  };
}

/** Conserva el último desglose mientras carga el día elegido y adelanta sus vecinos. */
export function useDayPayload<T>({ url, period, day, days, initial }: Options<T>) {
  const scope = `${url}:${period}`;
  const [cache, setCache] = useState(() => seed(scope, initial));
  const inFlight = useRef(new Set<string>());
  const revision = useRef(0);

  const cached = cache.days.get(day);
  if (cache.scope !== scope) setCache(seed(scope, initial));
  else if (cached !== undefined && (cache.last?.day !== day || cache.last.payload !== cached)) {
    setCache({ ...cache, last: { day, payload: cached } });
  }

  useEffect(
    () =>
      onDataChanged(() => {
        revision.current += 1;
        setCache((current) => ({ ...seed<T>(current.scope), last: current.last }));
      }),
    [],
  );

  const request = useCallback(
    async (wanted: number) => {
      const version = revision.current;
      const key = `${scope}:${version}:${wanted}`;
      if (inFlight.current.has(key)) return;
      inFlight.current.add(key);

      try {
        const { data } = await apiClient.get<T>(url, { params: { period, day: wanted } });
        setCache((current) => {
          if (current.scope !== scope || revision.current !== version) return current;
          const loaded = new Map(current.days);
          loaded.set(wanted, data);
          const oldest = loaded.keys().next();
          if (loaded.size > CACHE_LIMIT && !oldest.done) loaded.delete(oldest.value);
          return { ...current, days: loaded };
        });
      } catch (error) {
        const message = getApiErrorMessage(error, 'No se pudo cargar el desglose del día.');
        setCache((current) =>
          current.scope === scope && revision.current === version
            ? { ...current, failed: new Map(current.failed).set(wanted, message) }
            : current,
        );
      } finally {
        inFlight.current.delete(key);
      }
    },
    [period, scope, url],
  );

  const error = cached === undefined ? cache.failed.get(day) : undefined;
  const hasDay = Boolean(period) && days.includes(day);

  useEffect(() => {
    if (!hasDay || cached !== undefined || error) return;
    const timer = setTimeout(() => void request(day), DELAY_MS);
    return () => clearTimeout(timer);
  }, [hasDay, day, cached, error, request, cache.days]);

  useEffect(() => {
    if (!hasDay || cached === undefined) return;
    const timer = setTimeout(() => {
      const index = days.indexOf(day);
      for (const neighbor of days.slice(Math.max(0, index - NEIGHBORS), index + NEIGHBORS + 1)) {
        if (!cache.days.has(neighbor) && !cache.failed.has(neighbor)) void request(neighbor);
      }
    }, DELAY_MS * 2);
    return () => clearTimeout(timer);
  }, [cache.days, cache.failed, cached, day, days, hasDay, request]);

  return {
    payload: cached ?? cache.last?.payload,
    resolvedDay: cached === undefined ? (cache.last?.day ?? 0) : day,
    loading: hasDay && cached === undefined && !error,
    error,
    retry: () => {
      setCache((current) => {
        const failed = new Map(current.failed);
        failed.delete(day);
        return { ...current, failed };
      });
    },
  };
}
