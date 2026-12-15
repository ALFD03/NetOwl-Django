# Arquitectura

NetOwl es un panel analítico interno para Netcom Plus VE. Procesa exportaciones CSV de Odoo y presenta indicadores de churn, lifetime, CRM, soporte, comisiones y reportes regulatorios. La aplicación combina una SPA en React con una API JSON en Django y PostgreSQL. Celery ejecuta los análisis largos; Redis transporta las tareas. Vault guarda la configuración sensible.

## Componentes

- `frontend/`: aplicación React 18, TypeScript y Vite. React Router controla las rutas, permisos y navegación.
- `backend/`: Django 5.2 y Django REST Framework. Publica la API JSON bajo `/api/`.
- `backend/core/`: configuración desde Vault, acceso a base de datos, periodos, nombres de tablas y catálogos compartidos.
- `backend/services/`: dominios de negocio, como suscripciones, CRM, soporte, importaciones, catálogos, comisiones, encuestas, configuración y auditoría.
- PostgreSQL: almacena los datos analíticos y los datos gestionados por Django.
- Celery y Redis: ejecutan análisis en segundo plano y distribuyen sus tareas.

## Límites entre capas

La SPA solicita datos a la API; la API coordina cada dominio y delega el cálculo a su capa de analítica. La dependencia fluye en una sola dirección:

```text
frontend (pages → features → shared)
    ↓ JSON por /api/
services/<dominio>/views*.py
    ↓
services/<dominio>/analytics/ (pandas y SQL)
    ↓
core/ (base de datos, configuración y catálogos)
```

Las vistas deben ser finas: la lógica de cálculo vive en `analytics/`, no en la vista. `core/` no importa de `services/`, y las aplicaciones de dominio no se importan entre sí. La excepción deliberada es `services/imports/views.py`, que coordina los importadores de todos los dominios. La funcionalidad compartida entre aplicaciones pertenece a `services/config/` o `core/`.

Cada dominio suele organizar su analítica en `config`, `loader`, `dimensions`, `analyzer` y `queries`. Sus responsabilidades son definir vocabularios, cargar datos, preparar dimensiones, calcular y persistir resultados, y consultar lo que muestran las vistas. Suscripciones amplía esta estructura con análisis de lifetime, ETA y objetivos.

## Datos

### Exportaciones CSV

Los CSV de Odoo se leen mediante `core.exports` (`ExportSpec`, `read_export` e `iter_export`). La especificación valida las cabeceras obligatorias, tolera variaciones definidas, convierte vacíos en nulos y aplica tipos. El importador de cada dominio contiene las reglas propias de su exportación. Una exportación con columnas obligatorias ausentes produce `MissingColumns`, que la vista traduce a una respuesta HTTP 400.

### Base analítica

La analítica usa `DBConnector` (`core/database.py`) y nombres de tabla centralizados en `TableNames` (`core/config.py`). Las tablas se declaran con tipos en `services/<dominio>/analytics/tables.py`; `migrate` las sincroniza y elimina las que ya no están declaradas.

Las escrituras analíticas usan `core.tables` dentro de `db.transaction()`: `replace` para reemplazar un resultado, `upsert` para actualizar filas por clave y `COPY` como mecanismo de carga. El ORM de Django se reserva para usuarios, permisos, trabajos de análisis, bitácora, catálogos, comisiones y auditoría. Sus migraciones son versionadas; las migraciones de `services/imports` requieren especial cuidado porque calculan el esquema de `db_table`.

Todo valor derivado de pandas que se envíe como JSON pasa por `clean_json_props` o `clean_json_nullable`, según si `NaN` representa ausencia de valor.

## API y autenticación

Toda la API vive bajo `/api/` y devuelve JSON. Sus rutas y esquemas existentes se mantienen estables. Los clientes pueden autenticarse con sesión y CSRF, o con `Authorization: Bearer` mediante un `ApiToken` con permiso `can_use_api`. Las peticiones autenticadas con token quedan registradas en auditoría.

Las vistas se declaran con `@endpoint(...)` en `services/config/api`: ahí se indican método, permisos, límite de peticiones, modelos de consulta o cuerpo y errores. La vista devuelve datos, un código de estado junto con los datos, `None` para una respuesta 204, o lanza `ApiError`.

Los nombres de rutas, claves JSON, consultas y cuerpos de API están en inglés. Cada dominio declara un `KeyMap` en `api_keys.py` para traducir las claves de los datos internos. La vista traduce los cuerpos entrantes con `MAPA.back(...)`. Toda clave interna nueva que llegue a la API debe añadirse al mapa; los valores persistidos, como dimensiones, roles o slugs, no se traducen.

El frontend usa un proxy de mismo origen para `/api/`, por lo que no necesita CORS. `/api/auth/me/` establece la cookie CSRF incluso cuando responde 401 y expone su nombre mediante `X-CSRF-Cookie`. Otros clientes pueden usar Bearer contra la API pública.

## Permisos

El catálogo único de permisos está en `services/config/models.py`, en `VIEW_PERMISSION_FIELDS` y `ACTION_PERMISSION_FIELDS`. Los permisos se cierran por defecto y se comparten entre `Profile` y `PermissionGroup`. La API los aplica en `@endpoint(perms=...)` y responde 403 cuando faltan. La navegación y las rutas del frontend también aplican los permisos recibidos por la aplicación.

Cuando se agrega un permiso hay que actualizar el modelo, crear su migración y mantener sincronizada la lista `INITIAL_PERMISSIONS` de `frontend/src/shared/constants/permissions.ts`. La lista del frontend debe coincidir con la del backend porque el formulario de usuarios nuevos envía la matriz completa.

## Análisis en segundo plano

Los análisis que tardan minutos se ejecutan en Celery, nunca dentro de la petición web. `launch_analysis()` valida la solicitud, rechaza con HTTP 409 un trabajo duplicado del mismo módulo y periodo, crea `AnalysisJob` y encola `imports.run_analysis` (`services/imports/tasks.py`). Para registrar un análisis se añade su función al diccionario `RUNNERS`; no se crea una tarea nueva.

`AnalysisJob` es la fuente de verdad del estado; Celery no usa backend de resultados. El frontend consulta `/api/imports/jobs/<uuid>/`. Un cerrojo Redis (`module_lock()`) evita que se solapen dos análisis del mismo módulo. Los analizadores informan progreso con `print`, capturado por `capture_console()` (`core/utils.py`); los pasos contables usan `progress(done, total, label)`.

La cola incluye el sufijo de `DB_SCHEMA`, y cada entorno usa su propio índice Redis. Un worker consume solo las tareas de su esquema.

## Desarrollo y despliegue

`make dev` conserva el flujo local: carga configuración de Vault, aplica migraciones, inicia Django y Vite, abre el túnel SSH opcional a Redis y ejecuta el worker de Celery. `make worker` inicia solo el worker. La configuración de Vault sigue siendo necesaria: `.env` contiene el arranque de Vault, `DB_SCHEMA` y `REDIS_URL`; el resto de secretos y parámetros se validan en `core/vault.py`.

En Compose:

- `db` usa PostgreSQL 18 y conserva el volumen existente `aflores_postgres_data`.
- `frontend` construye la SPA con Vite y la sirve con `vite preview` detrás del Nginx existente en `localhost:8000`. Nginx debe conservar `Host` y el protocolo original. `FRONTEND_HOST` indica el DNS público.
- `backend` ejecuta Gunicorn en el puerto interno 5173 y aplica las migraciones.
- `redis` conserva AOF y solo se publica en loopback para el túnel SSH.
- `worker` usa la misma imagen del backend y es necesario para procesar análisis en cola.

En Compose, configura `FRONTEND_HOST` con el nombre público. `COMPOSE_REDIS_URL` es opcional. Para inicializar una base vacía, configura `POSTGRES_PASSWORD`; si Django usa esa base, el host en Vault es `db`. Consulta los pasos en [Operación](12-operacion.md).

Producción usa Python 3.11 y Django 5.2. El entorno virtual local puede tener versiones más nuevas; el código debe seguir siendo compatible con las versiones de producción.

## Referencias

- [Frontend](09-frontend.md): rutas, permisos, cliente API, CSRF y estructura React.
- [Glosario](13-glosario.md): vocabulario de negocio para métricas y reportes.
- [README de frontend](../frontend/src/README.md): reglas normativas para implementar interfaces.
