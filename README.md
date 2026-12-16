# NetOwl

Panel interno de Netcom Plus VE para analizar suscripciones, churn, CRM, soporte, proyectos y comisiones a partir de exportaciones de Odoo. También gestiona encuestas y el reporte ETA.

| Servicio | Qué hace | Puerto |
|---|---|---|
| Frontend | Vite sirve la SPA de React y reenvía `/api/` | 8000 |
| Backend | Django REST Framework expone la API y gestiona los datos | 5173 |
| PostgreSQL | Guarda las cuentas, los catálogos y los resultados analíticos | 5432 |
| Redis y Celery | Encolan y procesan los análisis largos | 6379 para Redis |

## Desarrollo

Instala Python 3.11 y Node 22. Desde la raíz, ejecuta:

```bash
python3.11 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements.txt -r backend/requirements-dev.txt
cp .env.example .env
```

Completa `VAULT_*`, `DB_SCHEMA` y `REDIS_URL` en `.env`. El secreto de Vault contiene la conexión PostgreSQL y la configuración de Django. Define `REDIS_SSH_HOST` si accedes a Redis a través de un túnel.

```bash
make dev
```

Abre `http://localhost:8000`. El comando instala las dependencias de Node si faltan, aplica migraciones y levanta Django y Vite. Si Redis está disponible, también inicia Celery.

Ejecuta `make check` para validar Django, TypeScript, Ruff y ESLint. `make build` deja los archivos de la SPA en `frontend/dist/`.

## Producción y QA

Configura `.env` y el secreto de cada entorno. Conserva el volumen PostgreSQL existente y el proxy Nginx hacia el puerto 8000.

```bash
docker compose up -d --build
```

Compose inicia el frontend, el backend, PostgreSQL, Redis y el worker. Celery consume los análisis que la API encola. Las páginas, archivos de la SPA y peticiones a la API comparten el dominio público.

## Dónde encontrar cada cosa

- `frontend/src/` contiene las páginas, los componentes y el cliente HTTP.
- `backend/services/` contiene las rutas de API y la lógica de los dominios.
- `backend/core/` contiene Vault, el acceso a datos y las utilidades compartidas.

- Guía de despliegue, diagnóstico y administración. [Operación](docs/12-operacion.md)
- Configuración del entorno, de PostgreSQL y de Redis. [Configuración](docs/02-configuracion.md)
- Permisos, parámetros y respuestas para clientes HTTP. [API](docs/11-api-endpoints.md)
- Módulos del producto y convenciones del proyecto. [Índice de documentación](docs/README.md)
