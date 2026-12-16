#!/usr/bin/env bash
#
# Levanta el entorno de desarrollo completo con un solo comando.
#
# Ejecuta Vite, Django y el worker con un túnel SSH opcional a Redis.

set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

PYTHON="${PYTHON:-python}"
[[ -x .venv/bin/python ]] && PYTHON="${PYTHON_OVERRIDE:-$PWD/.venv/bin/python}"

if [[ ! -d frontend/node_modules ]]; then
  echo "==> frontend/node_modules no existe; ejecutando npm ci"
  (cd frontend && npm ci)
fi

# La app lee sus secretos de Vault al importar settings.py: sin estas variables
# de arranque no levanta ni el runserver ni ningun comando de gestion.
if [[ ! -f .env ]]; then
  echo "ERROR: falta el archivo .env con las variables VAULT_* y DB_SCHEMA." >&2
  echo "       Copia .env.example y rellenalo. Sin acceso a Vault la app no arranca." >&2
  exit 1
fi

pids=()

shutdown() {
  trap - INT TERM EXIT
  echo ""
  echo "==> apagando..."
  for pid in "${pids[@]}"; do
    kill "$pid" 2>/dev/null || true
  done
  wait 2>/dev/null || true
}
trap shutdown INT TERM EXIT

# Cada esquema lleva su propia django_migrations: aplicarlas deja el entorno
# completo, incluido uno recien creado. Sin nada pendiente no hace nada.
(cd backend && "$PYTHON" manage.py migrate --noinput)

# `stdbuf -oL` evita que el prefijo salga a bloques por el buffer de la tuberia.
(cd backend && exec stdbuf -oL "$PYTHON" manage.py runserver 127.0.0.1:5173) > >(sed -u 's/^/[django] /') 2>&1 &
pids+=($!)

(cd frontend && exec stdbuf -oL ./node_modules/.bin/vite) > >(sed -u 's/^/[vite]   /') 2>&1 &
pids+=($!)

# Los analisis (churn, CRM, soporte, ciclo de vida) corren en el worker, no en
# la peticion: sin el, el boton de calcular deja el trabajo encolado y nada mas.
redis_ready() {
  "$PYTHON" -c 'import os, sys, redis; from dotenv import load_dotenv; load_dotenv(); sys.exit(0 if redis.Redis.from_url(os.getenv("REDIS_URL", "redis://localhost:6379/0")).ping() else 1)' 2>/dev/null
}

# Lee una variable del .env, que aqui no esta en el entorno del shell.
read_env() {
  "$PYTHON" -c "import os, sys; from dotenv import load_dotenv; load_dotenv(); print(os.getenv(sys.argv[1]) or sys.argv[2])" "$1" "${2:-}"
}

# En desarrollo el Redis no es local: vive en la MV de produccion y se llega a
# el por un tunel SSH. Abrirlo a mano en otra terminal era un paso suelto que
# se olvidaba, y entonces los analisis se quedaban encolados sin explicacion.
# Si REDIS_SSH_HOST esta en el .env, el tunel lo levanta este script y lo cierra
# con todo lo demas al hacer Ctrl-C.
#
# El puerto local sale de REDIS_URL para que no haya dos sitios donde equivocarse.
REDIS_SSH_HOST="$(read_env REDIS_SSH_HOST)"

if redis_ready; then
  # Ya responde: o hay un Redis local, o el tunel quedo abierto de antes. En
  # cualquier caso abrir otro solo daria "address already in use".
  tunnel_message="==> Redis   ya responde en REDIS_URL"
elif [[ -n "$REDIS_SSH_HOST" ]]; then
  # El puerto local sale de REDIS_URL, que ya dice a donde se va a conectar la
  # app: tenerlo escrito dos veces es tenerlo mal una de las dos.
  local_port="$("$PYTHON" -c 'import os; from urllib.parse import urlparse; from dotenv import load_dotenv; load_dotenv(); print(urlparse(os.getenv("REDIS_URL", "redis://localhost:6379/0")).port or 6379)' 2>/dev/null || true)"
  remote_port="$(read_env REDIS_SSH_REMOTE_PORT 6379)"

  # Si REDIS_URL no trae puerto legible, parar aqui: seguir con la variable
  # vacia construye un `-L :localhost:6379` que ssh acepta como puerto al azar,
  # y el tunel quedaria escuchando donde nadie lo busca.
  if [[ ! "$local_port" =~ ^[0-9]+$ ]]; then
    echo "ERROR: no se pudo leer el puerto de REDIS_URL para abrir el tunel." >&2
    exit 1
  fi

  echo "==> abriendo tunel SSH a $REDIS_SSH_HOST (localhost:$local_port -> :$remote_port)"
  # ExitOnForwardFailure evita el peor caso: un ssh vivo que no reenvia nada,
  # con el worker esperando a un Redis que nunca va a contestar.
  #
  # La salida va por sustitucion de proceso y no por una tuberia a proposito: en
  # una tuberia `$!` es el pid del `sed`, y matar el sed dejaria el tunel abierto
  # despues del Ctrl-C. Asi `$!` es el del propio ssh, que es lo que hay que matar.
  stdbuf -oL ssh -N \
    -o ExitOnForwardFailure=yes \
    -o ServerAliveInterval=30 \
    -o ServerAliveCountMax=3 \
    -L "${local_port}:localhost:${remote_port}" \
    "$REDIS_SSH_HOST" > >(sed -u 's/^/[tunel]  /') 2>&1 &
  pids+=($!)

  # El tunel tarda en negociar; se le dan unos segundos antes de rendirse.
  for _ in $(seq 1 20); do
    redis_ready && break
    sleep 0.5
  done

  if redis_ready; then
    tunnel_message="==> Redis   por tunel SSH a $REDIS_SSH_HOST"
  else
    tunnel_message="==> Redis   el tunel a $REDIS_SSH_HOST no respondio (revisa la clave SSH o el puerto)"
  fi
else
  tunnel_message="==> Redis   sin conexion: define REDIS_SSH_HOST en .env para abrir el tunel solo"
fi

if redis_ready; then
  (cd backend && exec stdbuf -oL "$PYTHON" -m celery -A netowl_web worker \
    --loglevel=info) > >(sed -u 's/^/[worker] /') 2>&1 &
  pids+=($!)
  # El nombre de la cola sale de DB_SCHEMA (ver settings.py): asi el worker de
  # desarrollo no puede consumir un analisis encolado por produccion. Se lee del
  # .env con la misma normalizacion, porque aqui no esta en el entorno.
  queue=$("$PYTHON" -c 'import os, re; from dotenv import load_dotenv; load_dotenv(); print("analisis_" + re.sub(r"[^A-Za-z0-9_-]", "_", os.getenv("DB_SCHEMA", "")))')
  worker_message="==> Worker  cola $queue (Celery)"
else
  worker_message="==> Worker  sin arrancar: no hay Redis en REDIS_URL, los analisis quedaran en cola"
fi

echo "==> Django  http://localhost:5173"
echo "==> Vite    http://localhost:8000"
echo "$tunnel_message"
echo "$worker_message"
echo "==> Ctrl-C para pararlos todos"

wait
