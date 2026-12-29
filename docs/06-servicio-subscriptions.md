# 06 · `services/subscriptions/` — churn, ciclo de vida, ETA y catálogos

El dominio mayor (~5 300 líneas). Es el único que crece por encima del esquema
`loader → dimensions → analyzer → queries`.

```
services/subscriptions/
├── analytics/
│   ├── config.py           Constantes del dominio y cabeceras obligatorias
│   ├── imports.py          Importación de suscripciones y de logs
│   ├── free_plans.py       Detección e importación de planes gratuitos
│   ├── analyzer/           El análisis mensual de churn
│   │   ├── loader.py       Lectura paralela de las cuatro tablas
│   │   ├── cleaner.py      Normalización y unión de los dos formatos de log
│   │   ├── rules.py        Logs sintéticos y tramo gratuito
│   │   ├── metrics_calc.py Estado a una fecha, reactivaciones, cortes
│   │   ├── dimensions.py   Desglose por las seis dimensiones
│   │   └── analyzer.py     `MetricsAnalyzer`: orquesta, calcula y persiste
│   ├── day_metrics.py      El corte acumulado de cada día del mes
│   ├── plan_changes.py     Upgrades/downgrades, resumen EVPET y cruce con EVPET activo
│   ├── lifetime/           Cuánto duraron activas las bajas de cada mes
│   ├── eta_report.py       El reporte de la reguladora
│   ├── office_coordinators.py  Ventas y objetivo de las coordinadoras de oficina (Sales Report)
│   └── queries.py          Lectura de resultados + Sales Report + Business Units
├── models.py               Los catálogos de referencia
├── views.py                Dashboard, analytics, results, lifetime, reportes
├── views_eta.py            Las vistas del reporte ETA
├── urls.py
└── management/commands/load_catalogs.py
```

---

## 1. Importación (`analytics/imports.py`)

Dos entradas independientes: el export de **suscripciones** y el de **logs**.

### `import_subscriptions(ruta)`

1. Lee con `read_export(ruta, SUBSCRIPTIONS_EXPORT)` (`core.exports`): cabeceras
   tolerantes (caja, acentos, `Activo`/`Active`), obligatorias comprobadas,
   vacíos como nulo y `fecha_inicio`/`fecha_factura` como fecha y `total` como
   número. `Cliente/Cliente EVPET` y `Cliente/Estado EVPET` son opcionales y se
   guardan como `cliente_evpet` / `estado_evpet`.
2. Descarta las filas en las que se repite la cabecera y las líneas sin
   referencia de orden: no pertenecen a ninguna suscripción y agrupadas
   formarían una fila fantasma.
3. `ffill` de los metadatos por orden y consolidación con `groupby(...).first()`.
4. **El producto de la orden es la primera de sus líneas que está en
   `recognized_names()`**: el export trae varias líneas por orden (el plan,
   el router, la instalación).
5. **`_check_catalog(lines)` — antes de tocar la base.**
6. `activo` pasa a booleano: vacío es archivada; un valor desconocido cuenta
   como activa y se avisa; un export sin la columna no archiva a nadie.
7. Reemplaza en una sola transacción (`core.tables.replace`):
   - `subscriptions-b` ← el detalle línea a línea.
   - `subscriptions` ← una fila por orden.

Devuelve el número de órdenes consolidadas.

### La verificación de catálogo

```
¿hay algún plan en el catálogo?            no → EmptyCatalog
para cada orden con líneas de producto:
    ¿alguna línea está en nombres_reconocidos()?   sí → correcta
    ¿el resto están en productos_ignorados()?      sí → no cuenta
    en otro caso                                   → candidata
si hay candidatas → UncatalogedProducts(productos, órdenes)
```

- Se comprueba **antes de escribir**: si levanta, la tabla anterior sigue intacta.
- **Una orden sin ninguna línea de producto no se reporta**: no hay nombre que
  registrar, así que pasa como antes.
- Antes, cuando ninguna línea estaba catalogada, la orden se guardaba **sin
  producto**, y la pérdida no se notaba hasta meses después, en el reporte de la
  reguladora.
- `UncatalogedProducts` lleva encima lo que el cliente necesita para resolverlo
  sin volver a subir el fichero a ciegas: qué productos son y cuántas órdenes
  arrastra cada uno.

La pantalla que lo recibe ofrece **las dos respuestas** por producto, porque la
comprobación no puede distinguir un plan nuevo de una línea que nunca lo será:

- **Crear plan** → `/catalogos/productos/?new_plan=<nombre>`, que abre el
  formulario ya relleno.
- **Ignorar** → registra el nombre en `IgnoredProduct`.

Un nombre ignorado deja de contar como candidato en las dos comprobaciones
(`_check_catalog` y `products_outside_catalog`), que es lo que evita que
routers, instalaciones y servicios puntuales bloqueen cada importación para
siempre. Es una pestaña aparte del catálogo para poder deshacer la decisión.

> No confundir con `Plan.declare_in_eta`: eso es un plan real excluido del
> reporte de la reguladora, que sigue contando como plan en todas partes.

### `products_outside_catalog()`

Mira lo **ya importado** que hoy no está en el catálogo. La importación
garantiza que toda orden entra con un plan catalogado, pero un plan se puede
borrar después, y los datos cargados antes de que la comprobación existiera
pueden no tener ninguno. Lo llama el análisis mensual **antes de los minutos de
cálculo** y la pantalla de catálogos, que lo usa como primera pestaña.

### `import_logs(ruta)`

Mucho más simple: `read_export` con las cuatro columnas obligatorias (`orden`,
`fecha_log` como `timestamp`, `log`, `estado`), la opcional
`Logs de Cambios/Diferencia (±)` convertida de importe (`$+25,00`) a `diferencia`
numérica y `replace` de `subscriptions-logs`. Un export antiguo sin ella carga con
`diferencia` nula.

---

## 2. Planes gratuitos (`analytics/free_plans.py`)

El cálculo normal marca a un cliente como gratuito por su log «Suscripción
archivada». El problema es que **muchas suscripciones nunca recibieron ese log
en Odoo**, así que no hay forma de fecharlas desde los logs.

Este módulo consume el export de planes gratuitos (que además trae la mensajería
del *chatter*) e infiere, para cada suscripción sin log, cuándo dejó de ser un
cliente de pago. El resultado queda como semilla en `subscriptions_gratis`, y el
análisis lo usa **solo cuando la suscripción no trae el log real: el log siempre
manda**. Así no hay que reprocesar este CSV en cada cálculo.

### La cascada de evidencias

| # | Método | Evidencia | Confianza |
|---|---|---|---|
| 1 | `log_archivada` | Log «Suscripción archivada»: fecha exacta del evento | alta |
| 2 | `cambio_tarifa` | Mensaje «Cambio de Tarifa: X → … Gratis» | alta |
| 3 | `factura_cero` | Primer intento de facturación con importe cero: **cota superior** | media |
| 4 | `facturacion_detenida` | La próxima fecha de factura quedó congelada en el pasado: el cron dejó de procesarla. **Cota superior** | media |
| 5 | `sin_evidencia` | Ninguna señal: gratuita desde su fecha de inicio | baja |

Detalles:

- `_state_events` construye la línea de tiempo de entradas y salidas del
  servicio gratuito, y se queda con **la última entrada no revertida**.
- Un cambio entre dos tarifas gratuitas no mueve el estado.
- De las dos cotas superiores (3 y 4) se toma **la más antigua**.
- La fecha resultante nunca puede ser anterior a la de inicio: *nunca puede ser
  gratuita antes de existir*. Se guarda también `fecha_evidencia`, la fecha
  cruda antes de ese recorte.

`import_free_plans` reemplaza la tabla entera: es propia y siempre se rehace
desde el CSV. `summarize_detection` da el resumen
por método y confianza para revisión humana.

---

## 3. El análisis mensual de churn (`analytics/analyzer/`)

### 3.1 `loader.py`

Lee **en paralelo** (cuatro hilos) `subscriptions`, `subscriptions-logs`,
`subscriptions-logs-v15` y la tabla de gratuitos.

### 3.2 `cleaner.py`

- `parse_archived(serie)` — deriva la marca de archivado de la columna
  `activo` (vacía o `false` = archivada). **Un valor fuera de los dos
  vocabularios conocidos NO se asume archivado**: eso sacaría clientes de pago de la base activa sin dejar rastro.
  Se avisa por consola (el log del cálculo lo recoge) y se cuenta como activo.
- `_normalize_string_series` — normaliza mapeando **solo los valores únicos**,
  que es lo que lo hace rápido sobre cientos de miles de filas.
- `build_clean_data` — normaliza suscripciones y **une los dos formatos de log**
  (`subscriptions-logs` y `subscriptions-logs-v15`, donde la categoría
  *En progreso*/*Cerrado* se traduce a `3_progress`/`6_churn`). Deja el frame
  **ordenado por `["orden", "f_dt"]`** y calcula `estado_origen` con un `shift(1)`
  por orden.

> **Invariante crítica: el frame de logs llega ordenado por `["orden", "f_dt"]`.**
> De ella dependen `last_log_per_order` y `AccumulatedState`. Cambiar esa
> ordenación rompe las dos.

### 3.3 `rules.py` — logs sintéticos

Odoo no deja un log para todo, así que se fabrican los que faltan. Cada uno se
marca con `_sintetico = True` y una nota que lo identifica.

| Caso | Situación | Log que se inserta |
|---|---|---|
| 1 | La suscripción no tiene ningún log | Uno con su estado actual en su fecha de inicio. Se excluyen las de estado `0_other` y las que nunca fueron de pago |
| 2 | Último log inactivo pero la suscripción está activa | Activo, un segundo después |
| 4 | Último log activo pero la suscripción está inactiva | El estado de la suscripción, un segundo después |
| 5 | **El primer log es un corte por impago** | Activo, en su fecha de inicio: para cortarla tuvo que haber estado activa |
| 6 | Log inactivo seguido inmediatamente de un corte por impago | Activo entre los dos, un segundo después |
| — | Archivada sin log de archivado | Paso a gratuito, fechado con la detección de `subscriptions_gratis` y, a falta de esa, con su fecha de inicio |

Después, `apply_archived_overlay` marca como `9_free` **todo el tramo** entre
«Suscripción archivada» y «Suscripción desarchivada»: el cliente deja de contar
como activo sin convertirse en baja, y al desarchivarse vuelve a activo. Se
aplica sobre el histórico ya consolidado (sintéticos incluidos) para que ningún
log posterior lo saque del estado. *(«desarchivada» contiene «archivada», por
eso se descarta primero.)*

`_always_free_orders` identifica a las archivadas que **nunca llegaron a ser
clientes de pago**: no deben nacer como activas ni contarse como altas.

### 3.4 `metrics_calc.py` — el estado a una fecha

| Símbolo | Qué es |
|---|---|
| `last_log_per_order(df)` | El último log de cada suscripción. Toma `tail(1)`, **no `idxmax`**: varios logs pueden compartir el mismo segundo (un cambio de plan deja «Plan change», «Suspensión TV» y el sintético a la vez) e `idxmax` devuelve la primera del empate |
| `get_state_at(df, fecha, estado, strictly_before)` | **La definición de referencia**: filtra el histórico y reagrupa. Correcta, pero cara |
| `AccumulatedState` | La misma respuesta recorriendo el log **una sola vez** |
| `react_candidates(df)` | Logs que podrían ser reactivación, sin filtrar por fecha |
| `cut_candidates(df)` | Cortes por impago, deduplicados por orden y minuto |
| `get_reactivations(...)` | Las reactivaciones del periodo, ya filtradas |
| `get_unpaid_cuts(...)` | Los cortes del periodo |

#### `AccumulatedState`, la optimización central

`get_state_at` filtra el histórico entero y lo reagrupa por orden. El análisis de
un mes pregunta **dos veces por cada uno de los 31 días** (activos y gratuitos),
así que el log completo se recorría 62 veces y ahí se iba la mayor parte del
tiempo.

Aquí el recorrido es acumulativo: **el estado del día N es el del día N−1 más
los logs que caen entre medias**. Para una serie de fechas crecientes —que es
justo como avanza `build_day_metrics`— cada fila se toca una sola vez.

El resultado es **idéntico**, no una aproximación, y la razón es la invariante de
ordenación: dentro de una suscripción la posición en el frame crece con la
fecha, así que «el último log hasta la fecha» es siempre «la posición más alta
de esa orden entre las filas que ya entraron». El recorrido usa
`np.argsort(kind="stable")`, que conserva el orden del frame entre filas de la
misma fecha y con él el desempate histórico.

Un retroceso (`corte < cursor`) rehace el recorrido desde cero. Ocurre una vez
por ejecución, cuando el cierre del mes se calcula antes que los días: sigue
siendo **una** pasada frente a las 62 de antes.

#### Qué cuenta como reactivación

Un log cuenta si **el texto contiene «reactivacion»** o si **viene de un estado
inactivo y pasa a activo** (`VALID_REACT_ORIGINS`). Después se filtra:

- Solo dentro del periodo.
- Una por orden, con prioridad de origen `6_churn` > `8_30days` > `4_paused`.
- **Se excluyen las suscripciones nuevas del periodo**: un alta no es una
  reactivación.
- Solo las que siguen activas al cierre.
- Las de origen desconocido con texto de reactivación se marcan como
  `reactivacion_sin_origen`.

### 3.5 `dimensions.py`

`prepare_subs_dims()` normaliza el frame una vez y devuelve un objeto
`PreparedDims` que cachea, por dimensión, el mapa `orden → valor` y la
facturación como número. Nada de eso depende del periodo, y reconstruirlo dentro
del bucle diario suponía **186 recorridos** (6 dimensiones × 31 días) de la tabla
de suscripciones para obtener siempre lo mismo.

`aggregate_dimensions(...)` produce, por cada dimensión y cada valor, la misma
batería de métricas que el resumen global (activos inicio/final, nuevos, bajas,
crecimiento, churn neto y bruto, reactivaciones por origen, inactivos, cortes,
facturación, ARPU, gratuitos…). Con `persist=False` devuelve las filas sin
escribir: así lo usa el cálculo diario.

La facturación por valor se agrega **en una sola pasada**; antes se remapeaba
`act_fin` entero dentro del bucle de valores, lo que lo hacía O(valores × órdenes)
y dominaba el tiempo del cálculo.

### 3.6 `analyzer.py` — `MetricsAnalyzer`

```python
analyzer = MetricsAnalyzer(db, periodo)
analyzer.run()          # load_data → build_clean_data → _apply_log_rules → persist(_compute(periodo))
```

`_prepare_caches()` precalcula todo lo que no depende del periodo: candidatos de
reactivación y de corte, el frame de dimensiones y el `AccumulatedState`. Además
cachea el estado **al inicio** del periodo (idéntico en los 31 cortes del mes) y
los inactivos al inicio. El estado al cierre **no** se cachea: cambia cada día y
guardarlo solo gastaría memoria.

`_compute(periodo)` calcula **sin escribir**, lo que permite recorrer los 31 días
reutilizando una única carga de datos. `persist(c)` escribe el resultado.

#### Las fórmulas

```
sobrevivientes = activos_final − nuevos
bajas_idx      = activos_inicio − sobrevivientes − gratuitos_final
bajas_netas    = |act_ini| − (|act_fin| − |nuevos| − gratuitos_retornados) − gratuitos_nuevos
bajas_brutas   = bajas_netas + reactivaciones_que_no_estaban_al_inicio

churn_neto_pct  = bajas_netas  / activos_inicio × 100
churn_bruto_pct = bajas_brutas / activos_inicio × 100
crecimiento     = (activos_final − activos_inicio) / activos_inicio × 100
arpu            = facturación_de_los_activos_finales / activos_final
tasa_winback    = react_4_P / corte_impagado × 100   (tasa de recuperación)
tasa_aporte_react     = react_val / (nuevos + react_val) × 100
indice_reemplazo_react = react_val / bajas_brutas × 100
adiciones_netas   = nuevos − bajas_brutas
adiciones_brutas  = (nuevos + react_no_en_inicio) − bajas_brutas
```

Reactivaciones, desglosadas por origen:

- `react_4_P` — venía de pausa **y ya estaba** en la base al inicio.
- `react_4_H` — venía de pausa y **no** estaba.
- `react_6_churn`, `react_8_30days` — solo las que no estaban al inicio. Las de
  origen desconocido se suman a `react_6_churn`.
- `react_val = react_6_churn + react_8_30days + react_4_H` — las que realmente
  **añaden** base.
- `reactivaciones = react_val + react_4_P`.

Clientes gratuitos: **ni activos ni bajas**. `gratuitos_nuevos` son los que
salieron hacia el servicio gratuito en el periodo y `gratuitos_retornados` los
desarchivados, que vuelven a la base sin ser altas ni reactivaciones.

#### Qué persiste

| Tabla | Contenido |
|---|---|
| `analyzer_cierre_historico` | Una fila con el resumen del periodo |
| `analyzer_activos_cierre` | `orden`, `f_dt`, `estado` de los activos al cierre |
| `analyzer_reactivaciones` | Las reactivaciones con su origen |
| `analyzer_bajas_detalladas` | `orden`, `f_ini_dt`, `estado` |
| `analyzer_corte_impagado` | `orden`, `cutoff_date`, `motivo_corte` |
| `analyzer_clientes_gratuitos` | `orden`, `fecha_archivado`, `estado` |
| `analyzer_inactivos_detallados` | `orden`, `fecha_evento`, `estado_inactivo` |
| `analyzer_churn_dimensiones` | Una fila por dimensión y valor |

---

## 4. Métricas diarias (`analytics/day_metrics.py`)

Una fila por mes en `analyzer_day_metrics`:

```
periodo_reporte | activos_inicio | dia1 | dia2 | … | dia31
```

Cada `diaN` es un JSON con el **corte acumulado del mes hasta ese día**:

```json
{
  "global":      { …el mismo resumen que el cierre, sin la clave periodo… },
  "dimensiones": [ …lista plana de zona_sucursal… ],
  "dims":        { "zona": [...], "sucursal": [...], "municipio": [...],
                   "campanna": [...], "producto": [...] }
}
```

El objetivo es que **una sola lectura de fila entregue el mes completo**, de modo
que mover la barra de días sea puramente de cliente y no dispare ningún
recálculo. `dimensiones` se mantiene como lista plana de `zona_sucursal` (la
forma que ya leen Sales Report y Business Units) y `dims` agrupa las dimensiones
del selector de Analytics.

`build_day_metrics(mes, db, until_day, analyzer, progreso)`:

- **No calcula días futuros** del mes en curso.
- `analyzer` permite reaprovechar uno que ya tenga los datos cargados (el del
  análisis mensual): un solo botón hace **una sola lectura** para el cierre y
  para los 31 días.
- Vuelca a la base **cada 5 días** (`FLUSH_EVERY_N_DAYS`): como el *upsert* solo
  toca los días enviados, si la ejecución se corta el trabajo hecho queda
  guardado.
- `progress(done, total, label)` se llama al cerrar cada día: es la única
  parte del análisis con pasos contables, y es la que mueve la barra.

Lectura: `get_day_metrics(mes)` y `get_periods_with_days()`. Ambas comprueban
antes con `to_regclass` que la tabla exista —un entorno donde nunca terminó un
análisis no la tiene, y eso no es un error.

---

## 5. Cambios de plan y EVPET (`analytics/plan_changes.py`)

Lee directamente `subscriptions-logs` y `subscriptions`, sin pasar por el
análisis mensual. La diferencia del log de cambio de plan decide el sentido:
positiva es **upgrade** y negativa **downgrade**. El mes se elige con
`?month=YYYY-MM`; sin él se toma el último mes con movimientos. La página solo
ofrece los meses con movimientos (no hay vista acumulada).

- **Resumen**: cambios y clientes distintos de cada sentido, montos, impacto
  neto y clientes activos EVPET.
- **Resumen EVPET**: suscripciones con `cliente_evpet` verdadero, por
  `estado_evpet`; compara su total contra todas las suscripciones importadas.
  El estado es activo cuando contiene «activ».
- **Upgrades con EVPET activo**: órdenes con algún upgrade en el mes cuyo
  `cliente_evpet` es verdadero y `estado_evpet` contiene «activ».

Los nombres de tabla se citan entre comillas porque contienen guiones.

## 6. Lifetime (`analytics/lifetime/`)

Responde **cuánto duraron activas las suscripciones que se dieron de baja en un
mes**. Se elige el mes en la página y se ven sus bajas —las mismas que cuenta el
churn mensual— con los días que duró cada una desde su instalación, **solo de
las instaladas desde 2026**. Se lanza aparte (`can_run_lifetime`),
sin periodo: un solo job calcula todos los meses.

| Módulo | Contenido |
|---|---|
| `loader.py` | `load_data`: `analyzer.loader` + `cleaner` + `rules`, sin lectura propia. Devuelve suscripciones, el log limpio y las órdenes con actividad |
| `monthly_churn.py` | `compute_churn_by_month`: las bajas de cada mes con sus fechas y duraciones. `START_MONTH`, `CHURN_DIMS` |
| `runner.py` | `run_lifetime_analysis()`: carga una vez, calcula todos los meses y guarda cada uno |
| `queries.py` | `get_lifetime_months`, `get_lifetime_month` (resumen, tramos y desglose) y `get_lifetime_detail` (una fila por baja, para exportar) |

### Las bajas del mes

Son `churn_idx` del mensual: activas justo antes del día 1 cuyo último log al
cierre no es activo ni gratuito. Se leen del mismo log limpio (sintéticos y
tramo gratuito incluidos) con el mismo `AccumulatedState`, así que el total de
cada mes coincide con `analyzer_bajas_detalladas`; la página avisa si no
(`bajas_reporte`), que solo pasa cuando uno de los dos se calculó con otros datos.

Desde `START_MONTH` (enero de 2026): antes, el estado al inicio de mes solo se ve
para las órdenes del formato v15. El mes de la fecha de corte sale marcado
`mes_en_curso`: sus bajas son las de hoy y alguna puede volver antes del cierre.

### Las fechas y la duración

Un **tramo** son logs consecutivos de la misma clase (activo, gratuito o
inactivo): pausa → +30 días → cancelado es un solo tramo inactivo.

- **Fecha de baja**: el inicio del tramo inactivo vigente al cierre, no el día
  del cierre.
- `dias_desde_instalacion` = baja − `fecha_inicio`: toda su antigüedad. Solo
  necesita esas dos fechas, así que vale para órdenes de cualquier año.

La página mide **solo las bajas instaladas desde `INSTALLED_SINCE`**
(2026-01-01): los clientes captados desde la migración de la base antigua, que
es lo que interesa. Se guardan todas las bajas y `queries.py` filtra al leer
(`_counted`). Enero de 2026 no tiene ninguna (sus bajas estaban activas
el día 1), y en los primeros meses son pocas.

El activo sintético que `rules.py` intercala entre un log inactivo y un «corte
automático por factura impaga» cuenta para el estado al cierre, como en el
mensual, pero **no** parte los tramos: un cliente en pausa recibe un corte por
factura, y ese activo inventado fechaba la baja en el último corte en vez de en
el inicio de la pausa.

Cada baja lleva su zona, sucursal, municipio, campaña y nodo del
`PreparedDims` del mensual. **El producto no se desglosa**: el export guarda
el plan de hoy, y el de casi todas las bajas es `Cancelado`.

**Las campañas «Sin campanna» y «Exonerado» tampoco cuentan**
(`EXCLUDED_CAMPAIGNS` en `queries.py`): se quitan al leer, de todo —resumen,
tramos, dimensiones y exportación—. «Sin campanna» es la base anterior a las
campañas, casi entera instalada antes de 2026 (agosto de 2026: 1.659 de 2.695
bajas); «Exonerado» no paga. Siguen guardadas en la tabla: el cuadre con
`analyzer_bajas_detalladas` se hace con todas (`bajas_mes`), y la página dice
cuántas se quitaron por campaña y cuántas por instalarse antes de 2026
(`anteriores`). En agosto de 2026 se miden 1.035.

Se guarda en `lifetime_bajas_mes` con `periodo_reporte = "YYYY-MM"`. Todo lo
demás se calcula al leer, sobre unas miles de filas:

- **Resumen**: promedio, mediana, P25/P75 y extremos.
- **Tramos** («¿Cuándo se van?»), con bajas, % y % acumulado: meses de 30 días
  del mismo ancho (0-30, 31-60… 331-360, +360); con un tramo más largo entre
  medias, ese aparentaba concentrar bajas solo por ser más ancho. Cortan en 30 y
  90 días, que es lo que la página destaca, y los tramos vacíos del final se
  quitan.
- **Desglose por dimensión**: bajas, promedio, mediana, P25/P75 y el % que se fue
  en sus primeros 30 y 90 días. Los valores sin ninguna baja no aparecen.

El detalle no viaja en la página: lo pide el botón de exportar a
`api/lifetime/detalle/`.

## 7. El reporte ETA (`analytics/eta_report.py`)

Las matrices que se declaran a la reguladora, calculadas sobre **los activos al
cierre de un mes**.

### `ETAReportManager`

| Método | Qué hace |
|---|---|
| `calculate_eta_report(periodo, force_recalc=False)` | Calcula (o devuelve el guardado si el periodo está bloqueado) |
| `get_lock_status` / `set_lock_status` | Bloqueo del periodo |
| `save_sub_individual_config` / `delete_sub_individual_config` | Excepciones por orden |
| `get_configured_individual_subs` | Las excepciones ya guardadas |
| `get_discovered_unmapped_plans` / `_subs` | Lo que falta por parametrizar |
| `get_all_known_plans` | Para el desplegable del formulario |
| `get_config_page_data(periodo)` | Todo lo que necesita la pantalla de parametrización |
| `get_bcv_rate` / `set_bcv_rate` | La tasa del periodo y de dónde salió |
| `ensure_bcv_rate(periodo)` | La consulta al BCV **solo si no hay ninguna guardada**. No propaga el fallo |
| `fetch_bcv_rate(periodo)` | Fuerza la consulta y pisa lo guardado. Deja subir `RateUnavailable` |

### El cálculo

1. Toma los `orden` distintos de `analyzer_activos_cierre` del periodo. Si la
   tabla no existe (entorno recién estrenado) devuelve `status: "empty"`, que no
   es un fallo.
2. Cruza con `subscriptions` (deduplicada por orden) para el producto, cliente,
   zona y sucursal; para los que no tengan producto ahí, respalda con
   `subscriptions-b`.
3. Resuelve la clasificación de cada suscripción con esta prioridad:
   **excepción individual → plan del catálogo → descarte**.
4. Lo que no resuelve sale como `status: "unmapped_elements"` con dos listas:
   `unmapped_plans` (planes sin clasificar) y `unmapped_subs` (órdenes sin
   producto, o de tipo dedicado/transporte/L2, que se gestionan una a una).
5. Normaliza a los dos vocabularios de la reguladora: `TECH_MAP` colapsa la
   tecnología a **Alámbrico / Inalámbrico** y `PERSON_MAP` a **Persona Natural
   / Persona Jurídica**.
6. Produce las matrices: totales de internet por tecnología, persona, estado y
   todos sus cruces; las de TV; el conteo de transporte de datos; y la
   penetración de velocidades en seis rangos (`256 Kbps–2 Mbps`, …, `1 Gbps en
   adelante`).
7. Arma además los **formularios** (`analytics/eta_forms.py`): una fila por
   producto declarado, en tres hojas.
8. Guarda el JSON en `analyzer_eta_reporte_mensual` **salvo que el periodo esté
   bloqueado**. La tasa del BCV se guarda en su propia columna, fuera de ese
   JSON.

### Los formularios (`analytics/eta_forms.py`)

Las matrices responden a «cuántos suscriptores hay por tecnología, persona y
entidad». Los formularios preguntan otra cosa: **una fila por producto
declarado**, con su velocidad, su renta y su consumo teórico. Son tres hojas
—internet, transporte de datos y televisión—, cada una con sus columnas, y se
descargan en un solo `.xlsx` desde la barra del reporte.

**De dónde sale cada fila.** Un plan del catálogo comercial se declara por su
**plan regulador** (`Plan.regulator_plan` → `catalogo_planes_reguladores`).
Varios planes comerciales colapsan en uno: la misma velocidad con dos tarifas es
un solo producto ante la reguladora, y declararla dos veces cuenta sus
suscriptores dos veces. El regulador lleva **sus propios** campos y no los hereda
del primer plan que le cuelgue: cuando dos planes del grupo difieren en precio o
velocidad, lo declarado tiene que ser una decisión explícita.

El internet dedicado y el transporte no están en el catálogo comercial —cada
contrato tiene su velocidad y su tarifa— así que su fila se **sintetiza**
agrupando las excepciones por orden que comparten velocidad: `Internet Dedicado
10 Mbps`, `Transporte de Datos 100 Mbps`. Su renta es el promedio de la columna
`precio` de esas excepciones. Registrar un plan regulador con ese mismo nombre
lo sustituye: es la forma de corregir a mano la renta o la tecnología de un
grupo entero.

Un plan **sin plan regulador asignado** sigue contando en las matrices pero no
aparece en el formulario; sale en `planes_sin_regulador` y el botón de exportar
lo avisa.

**Los precios viajan en divisa, sin convertir.** La renta básica en bolívares es
el precio por la tasa del BCV, y la tasa se aplica **al exportar**: así un
periodo bloqueado no queda congelado a la tasa que hubiera el día del cálculo, y
corregir la tasa no obliga a recalcular el mes.

### La tasa del BCV (`analytics/bcv.py`)

Se consulta a `ve.dolarapi.com/v1/historicos/dolares/oficial/{YYYY/MM/DD}`, que
sirve el histórico del dólar oficial. De la respuesta se lee **`promedio`**:
`compra` y `venta` llegan a `null` en el histórico.

**Se pide el día 1 del mes del reporte, pero ese día no siempre existe.** El BCV
no publica fines de semana ni feriados y la API responde **404**: entre 2025 y
2026 son ocho de veinticuatro meses, un tercio. Por eso no se pide una fecha
sino que se **avanza hasta el primer día publicado del mes**, con un tope de
siete días y sin salirse del mes. El día que respondió se guarda en
`tasa_fuente` —«BCV 2026-08-03 (ve.dolarapi.com)»— para que nadie se pregunte
por qué la tasa de agosto es del día 3.

**Se sale a la red una vez por periodo, no una por visita.** `ensure_bcv_rate`
solo consulta cuando no hay nada guardado: la tasa del primer día publicado de
un mes pasado ya no cambia. Eso hace, además, que una tasa escrita a mano no se
pise sola; para volver a la oficial está el botón de consultar, que llama a
`fetch_bcv_rate`.

**Un fallo del servicio no rompe el reporte.** `ensure_bcv_rate` devuelve el
motivo como aviso en vez de propagarlo, y las rentas salen vacías, que es lo
mismo que pasaba antes de que hubiera consulta automática. El aviso se enseña
bajo la barra del reporte: si no, una tasa ausente parece una tasa de cero.

#### La tasa vigente, al lado de la del mes

`fetch_current_rate()` pregunta por `ve.dolarapi.com/v1/dolares/oficial`, que
devuelve la **última tasa publicada** sin pedir fecha, y la sirve
`GET api/eta-report/tasa/actual/` (`can_view_eta`, 10/m). Es otra pregunta que
la del mes: aquella es la que fija la declaración —el primer día publicado del
periodo— y esta es la que vale hoy.

**No se guarda en ninguna parte.** Cambia cada día, así que escribirla en
`analyzer_eta_reporte_mensual` solo serviría para pisar la tasa con la que se
declaró. Vive en la pantalla: el reporte la consulta una vez al abrirse —no una
por periodo hojeado, porque no depende del mes que se mire— y el botón de
recargar está para la página que lleva horas abierta.

**Al exportar se elige con cuál se convierte la renta.** El botón de
exportación es una cápsula partida —la misma que los filtros de la barra— con
la acción a la izquierda y un selector a la derecha: la tasa del mes por
defecto, la que se declara, o la de hoy, que responde a cuánto costaría hoy ese
mismo parque. Van juntos porque son la misma decisión, qué libro sale; en dos
controles sueltos parecían dos exportaciones distintas. Las filas son las mismas;
solo cambian las columnas en bolívares, y el archivo exportado a la tasa
vigente lleva «(tasa de hoy)» en el nombre para no confundirse con el que se
declaró. Si la consulta falló, el selector queda deshabilitado y lo dice: elegir una
tasa que no se pudo leer exportaría rentas vacías sin avisar, y esconder el
control haría cambiar de forma a la barra según responda un tercero.

Las fórmulas que pide la reguladora, y que están en `eta_forms.py`:

| Columna | Fórmula |
|---|---|
| Uplink / Downlink (Kbps) | `Mbps × 1000` |
| Velocidad promedio teórica (Kbps) | `Mbps × 0,5 × 1000` si es RF; `Mbps × 0,2 × 1000` si es FTTH |
| Promedio de consumo del plan (MB) | `((Mbps × 1000) / 8000) × 3600 × 24 × 90 × suscriptores` |
| Renta básica (Bs. sin IVA) | `precio × tasa_bcv`; vacía si la tasa no está fijada |

### El catálogo es el único sitio donde se clasifica un plan

Tecnología, persona, TV y Mbps de un plan viven solo en el catálogo.

Lo que el JSON de semilla no tenía es `Plan.declare_in_eta`, que es un
campo del catálogo.

El maestro conserva **solo sus excepciones por suscripción**
(`analyzer_eta_config_subs_individual`), que son genuinamente de cada contrato y
no tienen equivalente en el catálogo. La pestaña «planes por clasificar» sigue
existiendo —es donde se descubren los productos sin clasificar— pero **enlaza al
catálogo en vez de editar nada**.

Sus dos tablas son `DataTable`, como las del catálogo: búsqueda, orden y filtros
por columna. La de excepciones guardadas muestra la **renta** de cada contrato,
con un filtro «con renta / sin renta» — es el único sitio donde se ve que a un
dedicado le falta el precio con el que declararlo.

`es_transporte` / `es_dedicado` se derivan del nombre del plan
(`TRANSPORT_PLAN`, `DEDICATED_PLAN`): son dos planes concretos, no un atributo
que se marque por plan.

`Cancelado` entra en el mapa de planes con una clasificación vacía. No está en el
catálogo —no es un producto contratable— pero lo llevan miles de suscripciones
que siguen apareciendo en un cierre; dejarlo fuera las convertiría en planes sin
clasificar y bloquearía el reporte entero.

---

## 8. Lectura de resultados (`analytics/queries.py`)

| Función | Devuelve |
|---|---|
| `get_churn_close(periodos=None)` | Las filas de `analyzer_cierre_historico`, tipadas y ordenadas de más reciente a más antigua |
| `get_dimensions(periodos=None)` | `{periodo, dimensiones: {dim: [valores]}}` |
| `get_periods()` | Las etiquetas de periodo disponibles |
| `get_cohort_loss(primero, ultimo)` | Los activos al cierre de `primero` y cuántos no siguen activos al cierre de `ultimo` |
| `get_analytics_data(periodos)` | Composición de las anteriores |
| `get_zones_config()` | Mapa de zonas + `siteOrder` para que el cliente reagrupe sin ir al servidor |
| `get_sales_report_data(periodo, dia)` | Site → Tecnología → Nodos, con subtotales |
| `get_business_units_data(periodo, dia)` | Coordinador → Nodos, más el resumen FTTH global y el bloque RF |
| `calculate_aggregation_totals(nodos)` | Suma los absolutos y **recalcula** los porcentajes |
| `get_site_sort_index(site)` | Posición en el orden comercial del catálogo; lo desconocido va al final |

Dos detalles que importan:

- **`calculate_aggregation_totals` no promedia promedios.** Suma los valores
  absolutos y recalcula crecimiento y churn sobre esas sumas.
- **`_dimension_df(db, periodo, dia)`** es lo que hace que la barra de días
  funcione en los dos reportes: con `dia` la fuente es la fila precalculada de
  `analyzer_day_metrics`, una sola lectura, sin recalcular nada del pipeline;
  sin `dia`, la dimensión `zona_sucursal` del cierre del mes.

Una zona que no esté en el catálogo se agrupa en «Otros / Desconocido» con la
tecnología por defecto, en vez de perderse.

### El rendimiento del año (`analytics/year.py`)

El Dashboard va por año (`?year=`, por defecto el más reciente). Además de la
media mensual de sus meses muestra el **rendimiento del año** en una fila, que
calcula `year_summary(cierres)`:

- **Base inicio**: `activos_inicio` del mes más antiguo calculado del año.
- **Instalaciones del año**: la suma de `nuevos_mes`.
- **Crecimiento del año**: de la base inicio a la base final.
- **Churn promedio del año**: la media del churn bruto de cada mes.
- **Churn del año** (cohorte, `get_cohort_loss`): de los activos al cierre del
  mes más antiguo calculado, los que no están activos al cierre del último. Las
  bajas que se reactivaron dentro del año no cuentan y las instalaciones del año
  no entran en la cohorte. Se toma el cierre y no el inicio del primer mes
  porque solo el cierre guarda el listado de órdenes (`analyzer_activos_cierre`).
- **Base final**: `activos_final` del último mes calculado.

Las tarjetas del año no usan el semáforo: sus umbrales son mensuales.

---

## 9. Los catálogos de referencia (`models.py`; la pantalla vive en `services/catalogs/`)

### Los modelos

Viven en el esquema del entorno, como todo lo demás: desarrollo y producción
tienen cada uno su catálogo, y un cambio en uno no alcanza al otro.

| Modelo | Tabla | Notas |
|---|---|---|
| `State` | `catalogo_estados` | Entidad federal de una zona |
| `Site` | `catalogo_sites` | Sede regional. **`orden` no es decorativo**: es el orden comercial de presentación, antes la constante `CUSTOM_SITE_ORDER` |
| `Coordinator` | `catalogo_coordinadores` | Responsable comercial (reporte Business Units) |
| `Zone` | `catalogo_zonas` | Nodo de red. `site` y `estado` con `PROTECT`, `coordinador` con `SET_NULL` |
| `Plan` | `catalogo_planes` | Producto contratable |
| `IgnoredProduct` | `catalogo_productos_ignorados` | Nombre del export que no se registrará, por `area` (`productos`, `estructura`, `ventas`). Único por `(area, nombre)`; solo los de `productos` alimentan `fixtures.ignored_products()` |

Sobre `Plan`:

- **El nombre no es único a propósito**: el catálogo original traía el mismo plan
  dos veces cuando cambiaba de tarifa (los de Puerto Cabello tienen otra
  velocidad de referencia). La pareja `(nombre, tarifa)` sí lo es.
- `ordering = ["nombre", "tarifa"]` importa: cuando dos filas comparten nombre,
  los consumidores construyen un mapa por nombre y **gana la última**. Ordenar
  por tarifa deja ganar a la variante con tarifa propia, que es la que ganaba en
  `Planes.json` por venir después en el fichero.
- `to_fixture()` emite los valores **como texto**, porque así los leía el JSON y
  así los convierten los consumidores.

Vocabulario de tecnologías: **son dos y solo dos** (`FTTH`, `RF`). Ante la
reguladora eso se colapsa a alámbrico o inalámbrico.

### El módulo de Catálogos y su CRUD

Los catálogos fueron una pantalla de Subscriptions (`/subscriptions/config/`).
Desde que los usan dos módulos —Subscriptions y Comisiones— son un módulo
propio, `services/catalogs/`, montado en `/catalogos/` con una página por
grupo. **Los modelos no se mudaron**: siguen en `services/subscriptions/models.py`,
sus tablas ya tienen nombre propio y mover las clases de app no le daba nada a
nadie. `/subscriptions/config/` sigue respondiendo con una redirección (con
`?new_plan=` va a Productos con el formulario abierto).

| Página | Contenido | Permiso |
|---|---|---|
| `/catalogos/notificaciones/` | Por registrar (productos, zonas y personas importados que el catálogo no reconoce) e Ignorados | cualquiera de los tres; cada área solo con el suyo |
| `/catalogos/productos/` | Planes y planes reguladores. `?new_plan=` | `can_manage_operational_catalog` |
| `/catalogos/estructura/` | Zonas, sites y estados. `?new_zone=` | `can_manage_commercial_catalog` |
| `/catalogos/ventas/` | Directorio de ventas (con el site de cada coordinadora de oficina), coordinadores de unidad de negocio y objetivos, también los de ventas de las oficinas | `can_manage_sales_catalog` |

Las zonas por registrar (`zones_outside_catalog`, en `analytics/imports.py`)
**no bloquean nada**, a diferencia de los productos: sus órdenes se analizan
igual, pero se quedan sin site, estado ni coordinador.

`services/catalogs/views.py` sirve **todos los catálogos con un solo par de endpoints** en vez
de doce vistas casi iguales: lo único que cambia entre ellos es qué campos se
leen del cuerpo y cómo se serializa la fila, y eso lo declara el diccionario
`CATALOGS`. Añadir un catálogo es añadir una entrada ahí y una pestaña en la
interfaz.

**Un permiso por grupo.** Cada entrada de `CATALOGS` declara su `permiso`:
`can_manage_operational_catalog` para planes y planes reguladores,
`can_manage_commercial_catalog` para zonas, sites y estados, y
`can_manage_sales_catalog` para coordinadores, objetivos y semáforo. Los
ignorados declaran además `permiso_fila`: el de su área. Los endpoints de
escritura dejan pasar a quien tenga cualquiera de los tres y comprueban el del
`tipo` (y de la fila) concreto, respondiendo **403** si no es suyo. La
migración `config/0008` creó el de ventas copiando el comercial, así que nadie
perdió los coordinadores ni los objetivos al separarlos. La migración `config/0006` renombró el antiguo
`can_manage_catalogos` a comercial y copió su valor al operacional, así que nadie
perdió acceso con el cambio. Aquella migración nombró las dos mitades al revés;
`config/0007` intercambia los valores guardados para que cada cuenta conserve las
mismas pestañas con el nombre correcto.

- `GET /api/catalogs/notifications|products|structure|sales/` — los datos de las páginas. Productos acepta `?new_plan=<nombre>`,
  que abre el formulario de plan ya relleno; es a donde lleva el aviso de la
  importación. Notificaciones incluye los pendientes de cada área, y si una
  consulta falla no rompe la página.
- `POST /api/catalogs/save/` — alta o edición (`save-batch/` para varias filas). Valida con `_text`,
  `_number`, `_option` y `_relation`, que levantan `InvalidData` → 400. Un
  duplicado responde **409**.
- `POST /api/catalogs/delete/` — baja. Un site, estado o coordinador **con
  zonas colgando no se borra**: la zona los referencia con `PROTECT` y se
  responde 409 explicando cuál es el estorbo, en vez de un 500. Igual un site
  del que cuelga una coordinadora de oficina.

### Las coordinadoras de oficina en el Sales Report

Los equipos de ventas volvieron, con otra forma: ya no son un nombre leído de la
columna `Equipo de ventas` del import (eso se quitó en `catalogos/0005`), sino una
**agrupación de roles con sus propias condiciones de pago** (`catalogos/0006`;
ver el capítulo 15 §3). **Cada coordinadora de oficina pertenece a uno o
varios sites** (`TeamMembership.sites`, solo en ese rol; se eligen en su ficha del equipo; con varios sale en el bloque de
cada uno con las mismas cifras, y su factor es el promedio simple de sus sites) y tiene un
**objetivo de ventas**: una cantidad al mes (`OfficeSalesTarget`, Catálogos ›
Ventas › Estructura de ventas › Objetivos), general o individual, con vigencia por mes como los
objetivos comerciales. Manda el individual vigente; si no tiene, el general.

El Sales Report abre el bloque de cada site con sus coordinadoras, como
insignias bajo el título y antes del resumen —`nombre | Medio · Total |
Objetivo · %`— (`analytics/office_coordinators.py`,
`OfficeCoordinatorBadges`): de cada una, las instalaciones del mes
(`fecha_inicio`, sin Cotización ni Instalación) en que es el **`Medio`**
(propias) y en que es el **`Vendedor`** (las de su oficina), con el cruce de
siempre (`name_key`). **El % Ventas se mide contra las propias**, a petición
del usuario; las de la oficina solo se enseñan. Viajan por día de instalación y
el cliente suma hasta el corte de la barra de días. Una coordinadora sin site no
sale.

**Toda escritura llama a `fixtures.reset_cache()`.** Sin eso, una edición
tardaría hasta un minuto en verse, o no se vería nunca en el proceso que ya la
tenía leída (el worker es otro proceso).

### Los objetivos comerciales

La meta de crecimiento y el churn máximo **no alteran ningún análisis**: solo
deciden la meta y el cumplimiento de cada fila; el color lo pone aparte el
semáforo, con umbrales fijos. Por eso
no se guardan con las métricas calculadas ni exigen relanzar nada: viven en tres
tablas del catálogo (`CommercialTarget`, `MonthTarget`, `TargetsTrafficLight`),
`analytics/objetivos.get_targets_config()` los sirve en los props de
Dashboard, Analytics, Results, Sales Report y Business Units, y el cliente los
aplica al pintar (`frontend/src/features/subscriptions/lib/targets.ts`). Cambiar un
objetivo se ve al recargar la página. Si las tablas no existen (entorno sin
migrar), se sirve el 6% / 3% de siempre en vez de tumbar la página.

- **El general es uno solo y sin fecha** (restricción `objetivo_general_sin_fecha`):
  es el valor por defecto de la empresa y rige en todos los meses sin excepción,
  pasados incluidos. Para cambiar un mes concreto está `MonthTarget`, que lo
  sustituye solo en ese mes.
- **Vigencia por entidad.** Los tramos de zona, coordinador, site y estado valen
  desde su `desde` (`YYYY-MM`, nulo = siempre) hasta el siguiente de la misma
  entidad: cambiarlos no reescribe los meses que ya pasaron.
- **Manda el nivel más alto que tenga objetivo.** De más alto a más bajo:
  sucursal → estado → site → coordinador → zona → zona-sucursal (el nodo), con el
  general del mes como respaldo. El objetivo de un nivel solo rige si nada por
  encima fija uno: con la zona al 10% y su coordinador al 15%, la zona cumple
  contra el 15%; una sucursal al 8% manda sobre toda la geografía de sus nodos.
  La pestaña de objetivos avisa en «Rige hoy» en qué nodos queda anulado cada uno.
- **Sucursal y nodo.** La sucursal (`NETCOM`, `NYC`...) no es un catálogo: es el
  texto del export y se guarda en `CommercialTarget.branch`. Un nodo es su
  zona (clave ajena) más ese texto, y se cruza con la clave `"Zona - Sucursal"`
  de la dimensión `zona_sucursal`. Las que se ofrecen al elegir salen de
  `targets.known_nodes()`, los nodos de los cierres calculados.
- **Los totales ignoran los niveles por debajo del grupo.** El de un coordinador
  mira coordinador, site, estado y sucursal (la excepción de una zona o de un
  nodo no lo mueve); el de un site mira site, estado y sucursal (ni el
  coordinador ni la zona lo mueven, porque un site reparte sus zonas entre varios
  coordinadores). Los totales globales —Analytics, Results, Dashboard,
  consolidado FTTH y bloque RF— usan el general del mes.
- **Zonas sin objetivo** (`ZoneWithoutTarget`, Catálogos › Ventas › Objetivos,
  varias a la vez). Para las zonas nuevas: sin base, su meta es cero, pero sus
  instalaciones y su crecimiento entraban en las cifras de su site y de su
  coordinador e inflaban el cumplimiento. Mientras su tramo (`desde`/`hasta`,
  por mes, ambos incluidos) cubre el periodo, la zona **sigue en la tabla de su
  grupo** —«Sin objetivo», cumplimientos «—»— pero **no entra en el resumen del
  grupo**: ni en la meta, ni en la base, instalaciones, bajas, crecimiento,
  churn o cumplimientos. Los hooks suman los totales con `measuredNodes` y `meta`
  la salta y la cuenta en `Goal.zonesWithoutTarget`, que el resumen enseña. El
  consolidado FTTH de Business Units tampoco la suma (salvo el ya sumado que
  recibe una cuenta restringida). Un tramo por zona: para volver a medirla se le
  pone `hasta`, y los meses anteriores no cambian. Los totales globales
  (Analytics, Results, Dashboard) no lo aplican (no tienen el desglose por zona).
- **Un grupo tiene meta, no tasa**: la suma de la meta de cada zona resuelta
  desde el nivel del grupo. Si el grupo tiene objetivo propio eso es su base ×
  su tasa; si no, cada zona aporta la de su site o su estado.
- **Crecimiento y churn se resuelven por separado.** Un tramo puede fijar solo
  uno; dentro de una entidad gana su tramo más reciente que fije esa métrica, y
  entre niveles manda el más alto que la fije.
- **El semáforo tiene umbrales fijos**, iguales en todo el módulo y sin relación
  con el objetivo de la fila: crecimiento verde desde `crec_verde` y amarillo
  desde `crec_amarillo`; churn verde hasta `churn_verde` y amarillo hasta
  `churn_amarillo`; cumplimiento (% de la meta) verde desde `cumpl_verde`. Así el
  mismo porcentaje se pinta igual en Analytics, Results, el Dashboard y los
  reportes. Empezaron siendo distancias al objetivo; `subscriptions/0005` los
  convirtió a valores directos conservando los colores que se veían.

**En los reportes solo se ven.** En la tabla de nodos de Sales Report y Business
Units el objetivo es una insignia con el porcentaje, la meta y el nivel del que
sale, y junto al botón de exportar bajas de cada site o coordinador está el
objetivo de ese grupo. Editarlos es cosa del catálogo y de nadie más.

Se editan en la pestaña **Objetivos** del catálogo, con el permiso comercial:
el general y el semáforo como métricas (el semáforo dibujado como una barra
rojo/amarillo/verde), las excepciones por mes y los tramos por entidad como
tablas. El general no se puede borrar: es el que responde cuando nadie más lo
hace.

### `manage.py load_catalogs`

Siembra las tablas desde `data/Planes.json` y `data/Zonas.json`. **Es lo único
que sigue leyendo esos ficheros.** Idempotente: lo que ya existe no se toca
salvo que se pase `--update`, para no pisar con el fichero una corrección
hecha desde la web.

- Los nombres de coordinador del fichero traen espacios sobrantes; se recortan,
  lo que los funde en un solo coordinador (es lo que la agrupación ya hacía).
- `Cancelado` no se siembra: no es un producto contratable.
- Al terminar llama a `reset_cache()`.

---

## 10. Vistas

### `views.py`

| Ruta | Página | Permiso |
|---|---|---|
| `/dashboard/` (`/subscriptions/` redirige a la primera página visible) | `Subscriptions/Dashboard` | `can_view_subscriptions` y `can_view_subs_dashboard` |
| `/analytics/` | `Subscriptions/Analytics` | `can_view_subs_analytics` |
| `/results/` y `/results/<periodo>/` | `Subscriptions/Results` | `can_view_subs_results` |
| `/lifetime/` | `Subscriptions/Lifetime` | `can_view_subs_lifetime` |
| `/sales-report/` | `Subscriptions/SalesReport` | `can_view_subs_sales` |
| `/business-units/` | `Subscriptions/BusinessUnits` | `can_view_subs_business_units` |
| `/plan-changes/` | `Subscriptions/PlanChanges` | `can_view_subs_plan_changes` |

`analytics`, `sales_report` y `business_units` envían además `dayMetrics` (el mes
completo) en los props: **seleccionar un día es una lectura de cliente**.
`lifetime` blinda los datos a `{}` para que un fallo de lectura no reviente la
página.

`api_lifecycle_run` encola el análisis con `lanzar_analisis(request,
'subs_lifetime', requiere_periodo=False)`; se sigue con los endpoints de
`imports`, que son comunes a todos los módulos.

### `views_eta.py`

Ocho de las veintisiete vistas del módulo eran de ETA —casi la mitad del
archivo— y forman un bloque cerrado, así que viven aparte.

| Ruta | Qué hace | Permiso |
|---|---|---|
| `/eta-report/` | Calcula y renderiza el reporte | `can_view_eta` |
| `/eta-report/config/` | La pantalla de parametrización | `can_manage_eta` |
| `GET api/eta-report/data/` | Recarga sin refrescar; `?force=true` recalcula | `can_view_eta` |
| `POST api/eta-report/lock/` | Bloquea o desbloquea un periodo (al bloquear, recalcula y congela) | `can_manage_eta` |
| `POST api/eta-report/save-sub-config/` | Guarda una excepción individual | `can_manage_eta` |
| `POST api/eta-report/delete-sub-config/` | La borra | `can_manage_eta` |
