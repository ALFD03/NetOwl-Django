import { lazy, useEffect, useState } from 'react';
import type { ComponentType } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useLocation, useParams } from 'react-router-dom';

import { AppLayout } from '@/shared/layout/AppLayout';
import { apiClient, getApiErrorMessage } from '@/shared/lib/api/client';
import { PageDataContext, type VisitState } from '@/shared/page/PageData';
import { Button, EmptyState } from '@/shared/ui';

import { RouteSkeleton } from './RouteSkeleton';

type PageComponent = ComponentType<Record<string, unknown>>;

function ApiPage({ endpoint, Page }: { endpoint: string; Page: PageComponent }) {
  const { search, state } = useLocation();
  const routeParams = useParams();
  const remount = (state as VisitState | null)?.remount;
  const params = { ...Object.fromEntries(new URLSearchParams(search)), ...routeParams };
  const { data, error, isPending, isPlaceholderData, refetch } = useQuery({
    queryKey: ['page', endpoint, params, remount],
    queryFn: async ({ signal }) =>
      (await apiClient.get<Record<string, unknown>>(endpoint, { params, signal })).data,
    placeholderData: keepPreviousData,
  });

  const [mountKey, setMountKey] = useState(remount);
  if (data && !isPlaceholderData && remount !== undefined && remount !== mountKey) {
    setMountKey(remount);
  }

  if (isPending) return <RouteSkeleton withLayout />;
  if (error || !data) {
    return (
      <AppLayout>
        <EmptyState
          title="No se pudo cargar la página"
          description={getApiErrorMessage(error, 'Vuelve a intentar la consulta.')}
          tone="warning"
          action={<Button onClick={() => void refetch()}>Reintentar</Button>}
        />
      </AppLayout>
    );
  }
  return (
    <PageDataContext.Provider value={data}>
      <Page key={mountKey ?? 'page'} {...data} />
    </PageDataContext.Provider>
  );
}

export function apiPage(endpoint: string, load: () => Promise<{ default: ComponentType<never> }>) {
  let module: Promise<{ default: PageComponent }> | undefined;
  const loadPage = () => (module ??= load().then(({ default: Page }) => ({
    default: Page as unknown as PageComponent,
  })));
  const Page = lazy(loadPage);
  return function DataPage() {
    useEffect(() => {
      void loadPage().catch(() => {
        // Suspense entrega el error de carga al router.
      });
    }, []);
    return <ApiPage endpoint={endpoint} Page={Page} />;
  };
}
