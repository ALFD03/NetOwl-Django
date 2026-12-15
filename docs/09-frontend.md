# Frontend

NetOwl usa una SPA de React 18, TypeScript y Vite. Django entrega la API JSON; la aplicación frontend se compila y se sirve como archivos estáticos en producción. La entrada de la SPA es un HTML independiente.

## Rutas y permisos

React Router define las páginas y la navegación. Las rutas deben conservar los paths de página existentes (`/<modulo>/<pagina>`). El router consulta la sesión y los permisos para mostrar la navegación y resolver las páginas permitidas; los permisos se obtienen del contexto de autenticación y deben coincidir con los declarados por el backend.

Las páginas en `pages/` son entradas ligeras: conectan la ruta con su feature y reciben los datos iniciales correspondientes. La lógica de cada área vive en `features/`. Los componentes y utilidades compartidos viven en `shared/`.

```text
pages → features → shared
```

`shared/` nunca importa desde `features/` ni desde `pages/`. Antes de crear markup, revisa los componentes disponibles en `shared/ui` y la tabla de componentes del [README de frontend](../frontend/src/README.md).

## Datos y cliente API

La API está bajo `/api/`. El cliente HTTP compartido está en `shared/lib/api/client.ts`; usa el origen actual y el proxy de Vite para reenviar `/api/` al backend. En despliegue, frontend y API quedan bajo el mismo origen y no requieren CORS.

`/api/auth/me/` establece la cookie CSRF también cuando la respuesta es 401 y devuelve el nombre de la cookie en `X-CSRF-Cookie`. El cliente usa esa información para las solicitudes que cambian datos. La autenticación del navegador usa sesión y CSRF; otros clientes pueden acceder a la API con Bearer cuando el usuario tiene `can_use_api`.

Los datos de página llegan como props desde la carga de ruta o se leen mediante `usePageProps()`. Las funciones de `useAuth()` y `usePermissions()` exponen sesión y permisos; `useVisit()` permite cambiar el periodo visitado. Evita recargas manuales.

## Carga y caché

Las consultas de servidor usan TanStack Query. El router carga el código y los datos de la página activa; el skeleton señala la espera inicial. Las escrituras exitosas y los análisis completados invalidan la caché mediante `onDataChanged`, definido en `shared/lib/api/client.ts`, para que los datos visibles se soliciten de nuevo. Cualquier caché local fuera de TanStack Query debe suscribirse a `onDataChanged`.

Los endpoints de sondeo de trabajos no tienen límite de peticiones por diseño. Las demás mutaciones declaran su límite en el backend con `rate=`.

## Desarrollo y compilación

`make dev` inicia el servidor de desarrollo de Vite en el puerto 8000 junto con Django y los servicios locales necesarios. Vite reenvía las solicitudes `/api/` al backend en el puerto 5173. La entrada es `frontend/index.html` y Vite también atiende los enlaces directos a páginas de la SPA.

Comandos disponibles desde la raíz:

- `make check`: comprobaciones Django, TypeScript, Ruff y ESLint sin escribir cambios.
- `make lint`: ejecuta Ruff y ESLint.
- `make format`: aplica Ruff y Prettier y modifica archivos.
- `make build`: compila el bundle de producción en `frontend/dist`.

No hay batería de pruebas de frontend. `make check` es la comprobación integrada del proyecto.

## Convenciones

- El código, los nombres de componentes, hooks, tipos, variables y claves de API van en inglés.
- Los textos visibles y mensajes dirigidos al usuario van en español.
- Los componentes de página conectan la ruta con su feature; coloca la lógica de interfaz en features y reutiliza `shared/ui`.
- La sesión y los permisos vienen de `useAuth()` y `usePermissions()`; no dupliques su estado.
- No agregues cachés paralelas a TanStack Query salvo que se conecten a `onDataChanged`.
- Consulta el [README normativo](../frontend/src/README.md) antes de cambiar React.
