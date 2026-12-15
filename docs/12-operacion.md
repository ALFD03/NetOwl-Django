# 12 · Operación

## Desarrollo

Configura `.env` con las variables de Vault, `DB_SCHEMA` y `REDIS_URL`. Ejecuta `make dev` y abre `http://localhost:8000`. Vite sirve la SPA y reenvía `/api/` a Django en `127.0.0.1:5173`. Si `REDIS_SSH_HOST` está definido y Redis aún no responde, el comando abre el túnel SSH. Celery arranca cuando Redis responde. Ctrl+C cierra los procesos iniciados por el script.

| Comando | Qué hace |
|---|---|
| `make check` | Comprueba Django, TypeScript, Ruff y ESLint |
| `make lint` / `make format` | Revisa / aplica el formato de código |
| `make build` | Compila el frontend en `frontend/dist/` |
| `make migrate` | Aplica las migraciones del esquema configurado |
| `make makemigrations` | Genera migraciones para revisar antes del commit |
| `make worker` | Arranca solo Celery |

Para verificar si los modelos requieren migraciones, usa `python manage.py makemigrations --check --dry-run` desde `backend/` con el entorno virtual activo. Para consultar el estado en PostgreSQL, usa `python manage.py showmigrations --plan`.

## Producción y QA

1. Configura `.env` para el entorno. Fija `FRONTEND_HOST` al dominio público sin esquema ni puerto. Usa el dominio en `ALLOWED_HOSTS` de Vault y su origen HTTPS en `CSRF_TRUSTED_ORIGINS`. El backend y el worker usan `COMPOSE_REDIS_URL`, cuyo valor por defecto es `redis://redis:6379/0`.
2. Conserva el volumen externo `aflores_postgres_data`. Para un entorno vacío créalo con `docker volume create aflores_postgres_data` y define `POSTGRES_PASSWORD` para inicializar la base. Si usas PostgreSQL de Compose, configura `DB_HOST=db` en Vault y usa las credenciales de esa base. El modo SSL debe coincidir con el servidor configurado.
3. Ejecuta `docker compose up -d --build`. El backend aplica las migraciones al arrancar. El frontend construye la SPA con Vite y la sirve con `vite preview` detrás del Nginx existente. Django queda en la red interna. PostgreSQL conserva el puerto 5432 para los entornos de desarrollo que comparten esa base. Redis se publica en loopback para el túnel SSH.
4. Nginx sigue apuntando al puerto 8000 del host y termina TLS. Mantén las cabeceras `Host`, `X-Forwarded-Proto` y `X-Forwarded-For`. En Vault, usa `DJANGO_SECURE_SSL=true` en producción.

El worker comparte la imagen del backend y consume la cola de Redis. Sin Celery, las solicitudes de análisis pueden quedar encoladas y la API sigue atendiendo consultas y CRUD.

### Comandos de gestión

En Compose, ejecútalos con `docker compose exec backend python manage.py <comando>`. En desarrollo, ejecútalos desde `backend/` con el entorno virtual activo.

| Comando | Uso |
|---|---|
| `check_env` | Diagnostica Vault, base de datos, Redis y ajustes de Django |
| `create_admin --username <nombre>` | Crea la primera cuenta administradora |
| `load_catalogs [--update]` | Siembra los catálogos desde `backend/data/` |
| `copy_from_public [--schema <esquema>] [--dry-run]` | Copia las tablas heredadas de `public` a un esquema vacío |
| `reset_sales` | Restablece los datos de ventas que administra ese comando |

### Diagnóstico

| Síntoma | Dónde mirar |
|---|---|
| Django o Celery no arrancan | `docker compose logs backend worker`; revisa la conexión a Vault y PostgreSQL |
| El dominio devuelve 403 antes de abrir la SPA | Comprueba `FRONTEND_HOST` y la cabecera `Host` que envía Nginx |
| Hay redirecciones HTTPS repetidas o errores CSRF | Comprueba `X-Forwarded-Proto`, `ALLOWED_HOSTS` y `CSRF_TRUSTED_ORIGINS` |
| Los análisis permanecen en cola | Comprueba Redis, el estado del worker y que ambos procesos usen el mismo `DB_SCHEMA` y la misma URL Redis |
| Una página devuelve 502 | Revisa `docker compose logs frontend backend` y que el backend haya terminado las migraciones |

Los logs del backend y del worker también se guardan en el volumen `netowl_logs`. Consulta los detalles de Vault, cookies y cola en la [guía de configuración](02-configuracion.md).
