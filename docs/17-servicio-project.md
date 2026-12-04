# Proyectos

El módulo mide instalaciones y asistencias técnicas por mes. Cada actividad tiene su CSV de Odoo y su propio catálogo de etapas. El análisis usa la cola de Importaciones y guarda ambas actividades juntas en `project_reports`.

## Carga y catálogo

- En **Importaciones › Proyectos**, sube un CSV por actividad. Incluye las tareas nuevas y las que llegaron abiertas de meses anteriores. El campo **Proyecto** debe corresponder a la actividad seleccionada.
- Las filas que solo traen una etiqueta pertenecen a la última tarea con ID. La carga valida el archivo completo y consolida las tareas por actividad e ID. Una fila con cambio de etapa más antiguo que el almacenado se descarta.
- **Catálogos › Proyectos › Etapas** muestra las etapas guardadas por actividad. Las etapas iniciales son `9` Nuevo, `10` Asignado, `11` En Progreso, `82` Por facturar, `12` Hecho y `13` Cancelado. Cada actividad puede clasificar una etapa como activa, terminal positiva o terminal negativa. Asignado, En Progreso y Por facturar conservan su función en los cálculos de tiempos.
- **Catálogos › Proyectos › Etiquetas** reúne las reglas guardadas en dos pestañas: Gestor GPI y Motivo de cancelación. También se leen etiquetas como «GPI: Nombre» y «Motivo: Descripción». Las reglas guardadas tienen prioridad. Las etiquetas geográficas y los códigos de cuadrilla se excluyen de la inferencia de gestores. Una tarea cancelada puede aportar varios motivos distintos.
- **Catálogos › Notificaciones › General** muestra lo pendiente y lo ignorado en Etapas y Etiquetas. Etapas detecta IDs por actividad en la etapa actual y en «Tiempo del estado». Si un CSV trae un ID de etapa actual válido y sin registrar, la tarea se conserva como pendiente hasta su clasificación. Si trae solo un nombre sin registrar, hay que indicar el ID en el catálogo para importar. Ignorar una etapa la retira del catálogo y de las métricas por etapa. Las tareas que siguen en esa etapa se contabilizan como pendientes. En Etiquetas se pueden seleccionar y clasificar varias filas a la vez.

## Corte y medidas

- El denominador reúne las tareas creadas durante el mes y las que estaban abiertas al iniciarlo, con corte al fin del mes o al momento del análisis si el mes sigue abierto. Una etapa terminal se fecha por la última actualización. Las tareas con cierre posterior al corte cuentan como pendientes. El export contiene el último estado y permite reconstruir el corte bajo ese supuesto.
- Las tasas de cada resultado y cada componente de cierres usan el mismo denominador. El arrastre identifica las tareas creadas antes del primer día del mes. La tasa por gestor usa todas las tareas con gestor identificado en el corte.
- Zona y sucursal se resuelven con la referencia de suscripción cuando coincide con el export de Suscripciones. Si hay referencia, también se pueden usar los valores que trae la tarea. El Site sale del catálogo de zonas que usa Suscripciones. La cuadrilla corresponde a **Personas asignadas**.
- La duración total abarca creación a cierre en Hecho. El intervalo de gestión abarca asignación a último cambio de etapa conocido en el corte. La espera toma Asignado, la gestión de cuadrilla toma En Progreso y la gestión GPI suma En Progreso y Por facturar. Las tres últimas medidas y el desglose por etapa leen **Tiempo del estado** en segundos.
- Los tiempos de etapa de tareas aún abiertas en un corte histórico requieren una observación disponible antes del corte. Los tiempos de las tareas cerradas usan el acumulado que declara Odoo. El informe presenta horas corridas, tamaño de muestra, promedio, mediana, P25, P75, mínimo, máximo, desviación poblacional y porcentaje de observaciones por encima del promedio.

## Dashboard histórico

El Dashboard abre todos los cortes visibles. El selector puede restringir el informe a un mes. Los indicadores y las tasas usan la suma de las tareas por corte. Una tarea pendiente puede aparecer en varios meses. La composición usa como denominador las instalaciones finalizadas y las cancelaciones. Cada segmento de la dona representa las tareas finalizadas en una zona. Su tasa se calcula sobre todas las tareas de esa zona.

Los análisis guardan las muestras de finalización y de etapa para calcular los percentiles del conjunto. Un periodo calculado con la versión anterior sigue mostrando sus estadísticas mensuales. Para consolidar las duraciones de varios periodos anteriores, se ejecuta otra vez el análisis de esos meses desde Importaciones.

## Analytics mensual

**Proyectos › Analytics** abre el último corte autorizado y permite elegir entre instalaciones y asistencias técnicas. Muestra resultados, composición de cierres, estadísticos de los tiempos operativos y por etapa, motivos de cancelación globales o por cuadrilla y métricas de gestores GPI. El desglose empieza en Site y permite cambiar a zona, sucursal o cuadrilla. Cada fila abre la composición y los tiempos del grupo. Los gráficos de dona muestran la cuota del grupo en cada resultado global y el porcentaje interno al pasar por el segmento. Dos paneles reúnen las líneas de tiempo de las etapas y las medidas operativas. El filtro de cuadrilla actualiza la dona y la tabla de motivos de cancelación. La tabla de gestores GPI se presenta junto a sus donas en pantallas anchas. La dimensión del encabezado controla las donas y la tabla del corte. Cada fila de la tabla corresponde a un grupo y presenta sus resultados, cierres y tiempos en columnas ordenables.

## Resultados

**Proyectos › Resultados** muestra el historial de cierres visibles por actividad. La tabla permite buscar, ordenar y seleccionar un mes. Al seleccionar un mes, el modal incluye la composición de cierres, las tablas de tiempos y el desglose por Site, zona, sucursal o cuadrilla.

## Rutas

| Ruta | Permiso |
| --- | --- |
| `GET /api/project/dashboard/history/?period=YYYY-MM` | Dashboard histórico. `can_view_project`, con periodos limitados por `can_view_all_periods` |
| `GET /api/project/dashboard/?period=YYYY-MM` | Datos de Analytics mensual. `can_view_project`, con periodos limitados por `can_view_all_periods` |
| `GET /api/project/results/?period=YYYY-MM` | Historial de cierres y detalle del mes. `can_view_project`, con periodos limitados por `can_view_all_periods` |
| `GET /api/project/catalog/` y `POST /api/project/catalog/stages/` | Catálogo de etapas y etiquetas guardadas. `can_manage_project_catalog` |
| `GET /api/project/notifications/stages/` | IDs detectados y etapas ignoradas. `can_manage_project_catalog` |
| `GET /api/project/notifications/tags/` y `POST /api/project/catalog/tags/batch/` | Notificaciones de etiquetas y clasificación en bloque. `can_manage_project_catalog` |
| `GET /api/imports/project/` | `can_view_imports` y `can_view_imports_project` |
| `POST /api/imports/project/{installations,assistance}/upload/` | `can_import_project` o `can_import_data` |
| `POST /api/imports/project/run/` | `can_run_project_analysis` o `can_run_calculations` |
