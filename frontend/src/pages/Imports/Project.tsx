import { useState } from 'react';

import { AppLayout } from '@/shared/layout/AppLayout';
import { usePermissions } from '@/shared/hooks/usePermissions';
import {
  ANALYSIS_ACTION_PERMISSIONS,
  IMPORT_ACTION_PERMISSIONS,
} from '@/shared/constants/permissions';
import { importsApi } from '@/shared/lib/api/imports';
import { AnalysisRunnerCard } from '@/features/imports/components/AnalysisRunnerCard';
import { CsvUploadCard } from '@/features/imports/components/CsvUploadCard';
import { ImportTypePicker } from '@/features/imports/components/ImportTypePicker';
import { RequirementsCard } from '@/features/imports/components/RequirementsCard';
import type { OdooField } from '@/features/imports/types';

import { ACTIVITIES } from '@/features/project/options';
import type { ProjectKind } from '@/features/project/types';

const IMPORT_TYPES = [...ACTIVITIES];

export default function ImportProject({ odoo_fields }: { odoo_fields: OdooField[] }) {
  const { canAny } = usePermissions();
  const [activity, setActivity] = useState<ProjectKind>('installations');
  const canImport = canAny(IMPORT_ACTION_PERMISSIONS.project);

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className={canImport ? 'grid grid-cols-1 gap-6 lg:grid-cols-2' : undefined}>
          {canImport && (
            <CsvUploadCard
              title="Cargar CSV de Proyectos"
              submitLabel="Cargar CSV"
              errorMessage="No se pudieron importar las tareas."
              onUpload={(file) => importsApi.importProject(activity, file)}
            >
              <ImportTypePicker options={IMPORT_TYPES} value={activity} onChange={setActivity} />
            </CsvUploadCard>
          )}
          <RequirementsCard
            title="Formato del export de Odoo"
            requirements={[
              <>Usa un CSV distinto para cada actividad, en UTF-8 y separado por comas.</>,
              <>
                Incluye las tareas creadas en el mes y las que llegaron abiertas de meses
                anteriores.
              </>,
              <>
                Las filas adicionales de una tarea pueden traer únicamente la etiqueta. Si vuelves a
                cargar una tarea, se actualiza por su ID.
              </>,
            ]}
            fieldGroups={[{ key: 'tasks', label: 'Campos de ambos CSV', fields: odoo_fields }]}
            activeGroup="tasks"
          />
        </div>
        {canAny(ANALYSIS_ACTION_PERMISSIONS.project) && (
          <AnalysisRunnerCard
            jobModule="project_analysis"
            title="Calcular métricas de Proyectos"
            runLabel="Iniciar cálculo"
            consoleTitle="Análisis de Proyectos"
            monthPlaceholder="Selecciona un mes"
            pendingLog={() => 'Calculando métricas de Proyectos…'}
            onRun={importsApi.runProjectAnalysis}
            onRunBatch={importsApi.runProjectAnalysisBatch}
            successMessage={() => 'Análisis de Proyectos completado.'}
            errorMessage="No se pudo calcular el informe de Proyectos."
          />
        )}
      </div>
    </AppLayout>
  );
}
