"""El decorador `@endpoint`: todo lo común de una vista de la API.

Una vista decorada solo lee sus datos y los devuelve. El decorador se encarga de:

* método HTTP (405),
* autenticación por sesión o por token (401) y permisos (403),
* límite de peticiones por token, usuario o IP (429),
* validar `query` (GET) y `body` (JSON o formulario) con pydantic (400),
* convertir el resultado en JSON (NaN de pandas incluidos) y cualquier error
  en una respuesta uniforme: `{"error": {"message": ..., "details": ...}}`,
* con `keys`, traducir las claves al inglés (ver `keys.py`).

La vista puede devolver un dict/list (200), `(datos, status)`, `None` (204) o
una respuesta HTTP para casos como una descarga.
"""

from __future__ import annotations

import logging
import types
import typing
from collections.abc import Callable, Iterable
from functools import wraps
from typing import Any

from django.core.exceptions import ObjectDoesNotExist, PermissionDenied
from django.core.serializers.json import DjangoJSONEncoder
from django.http import Http404, HttpResponseBase, JsonResponse
from django_ratelimit.core import is_ratelimited
from pydantic import BaseModel, ValidationError
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import ParseError, UnsupportedMediaType
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.renderers import JSONRenderer
from rest_framework.response import Response
from rest_framework.views import APIView

from core.utils import clean_json_nullable, clean_json_props
from netowl_web.ratelimit import client_ip
from services.config.auth import has_permission

from .keys import KeyMap

logger = logging.getLogger(__name__)

INTERNAL_ERROR = "Error interno del servidor. Consulte el registro de la aplicación."


class ApiError(Exception):
    """Error esperado: su mensaje llega al cliente con el status indicado."""

    def __init__(self, message: str, status: int = 400, details: Any = None):
        super().__init__(message)
        self.message = message
        self.status = status
        self.details = details


def _error_data(message: str, details: Any = None) -> dict:
    error = {"message": message}
    if details is not None:
        error["details"] = details
    return {"error": error}


def error_response(message: str, status: int, details: Any = None) -> JsonResponse:
    return JsonResponse(_error_data(message, details), status=status)


class MiddlewareAuthentication(BaseAuthentication):
    """Usa la identidad que Django y ApiTokenMiddleware ya resolvieron."""

    def authenticate(self, request):
        user = request._request.user
        if user.is_authenticated:
            return user, getattr(request, "api_token", None)


class EndpointJSONRenderer(JSONRenderer):
    encoder_class = DjangoJSONEncoder


class EndpointView(APIView):
    authentication_classes = [MiddlewareAuthentication]
    parser_classes = [JSONParser, FormParser, MultiPartParser]
    renderer_classes = [EndpointJSONRenderer]

    def perform_content_negotiation(self, request, force=False):
        # La API siempre entrega JSON, incluso al abrir la ruta en el navegador.
        renderer = self.get_renderers()[0]
        return renderer, renderer.media_type

    @property
    def default_response_headers(self):
        return {}

    def http_method_not_allowed(self, request, *args, **kwargs):
        return Response(
            _error_data("Método no permitido."),
            status=405,
            headers={"Allow": ", ".join(self.allowed_methods)},
        )

    def handle_exception(self, exc):
        if isinstance(exc, ValidationError):
            return Response(
                _error_data("Parámetros inválidos.", _validation_details(exc)), status=400
            )
        if isinstance(exc, ApiError):
            return Response(_error_data(exc.message, exc.details), status=exc.status)
        if isinstance(exc, ParseError):
            return Response(_error_data("No se pudo leer el cuerpo de la petición."), status=400)
        if isinstance(exc, UnsupportedMediaType):
            return Response(_error_data("Tipo de contenido no admitido."), status=415)
        if isinstance(exc, PermissionDenied):
            return Response(_error_data(str(exc) or "Acceso denegado."), status=403)
        if isinstance(exc, (Http404, ObjectDoesNotExist)):
            return Response(_error_data("No encontrado."), status=404)
        logger.exception("Error en %s %s", self.request.method, self.request.path)
        return Response(_error_data(INTERNAL_ERROR), status=500)

    def finalize_response(self, request, response, *args, **kwargs):
        response = super().finalize_response(request, response, *args, **kwargs)
        if isinstance(response, Response):
            try:
                response.render()
            except Exception:
                logger.exception("Error al generar el JSON de %s %s", request.method, request.path)
                return error_response(INTERNAL_ERROR, 500)
        return response


def _rate_key(group: str, request) -> str:
    token = getattr(request, "api_token", None)
    if token is not None:
        return f"token:{token.pk}"
    if request.user.is_authenticated:
        return f"user:{request.user.pk}"
    return f"ip:{client_ip(request)}"


def _is_list_field(model: type[BaseModel], name: str) -> bool:
    field = model.model_fields.get(name)
    if field is None:
        return False
    annotation = field.annotation
    if typing.get_origin(annotation) in (typing.Union, types.UnionType):
        annotation = next(
            (a for a in typing.get_args(annotation) if a is not type(None)), annotation
        )
    return typing.get_origin(annotation) in (list, tuple, set)


def _query_data(request, model: type[BaseModel]) -> dict:
    params = request.query_params
    return {
        key: params.getlist(key) if _is_list_field(model, key) else params.get(key)
        for key in params
    }


def json_body(request) -> dict:
    """El cuerpo JSON como dict, para las vistas que leen campos sueltos. 400 si no lo es."""
    data = _body_data(request)
    if not isinstance(data, dict):
        raise ApiError("El cuerpo debe ser un objeto JSON.")
    return data


def _body_data(request) -> Any:
    content_type = request._request.content_type
    if content_type == "application/json":
        try:
            return request.data
        except ParseError as exc:
            raise ApiError("El cuerpo no es un JSON válido.") from exc
    if request.method == "POST" and content_type in {
        "application/x-www-form-urlencoded",
        "multipart/form-data",
    }:
        return request.POST.dict()
    return {}


def _validation_details(exc: ValidationError) -> list[dict]:
    return [
        {"field": ".".join(str(p) for p in err["loc"]), "message": err["msg"]}
        for err in exc.errors(include_url=False)
    ]


def _to_response(result: Any, nullable: bool, keys: KeyMap | None = None) -> HttpResponseBase:
    if isinstance(result, HttpResponseBase):
        return result
    status = 200
    if isinstance(result, tuple):
        result, status = result
    if result is None:
        return Response(status=204)
    if isinstance(result, BaseModel):
        result = result.model_dump(mode="json")
    if keys is not None:
        result = keys.out(result)
    clean = clean_json_nullable if nullable else clean_json_props
    return Response(clean(result), status=status)


BODY_METHODS = frozenset({"POST", "PUT", "PATCH"})


def _per_method(value, method: str):
    """`value` tal cual, o su entrada para `method` si es un dict por método."""
    return value.get(method) if isinstance(value, dict) else value


def endpoint(
    *,
    methods: Iterable[str] = ("GET",),
    perms: Iterable[str] | dict[str, Iterable[str]] = (),
    require_all: bool = False,
    login: bool = True,
    session_only: bool = False,
    rate: str | dict[str, str] | None = None,
    query: type[BaseModel] | None = None,
    body: type[BaseModel] | None = None,
    nullable: bool = False,
    keys: KeyMap | None = None,
) -> Callable:
    """Declara una vista de la API.

    - `perms`: basta uno, o todos con `require_all=True`. Un dict los da por método.
    - `login=False`: vista pública (solo el login).
    - `session_only`: rechaza tokens (gestión de tokens, cierre de sesión).
    - `rate`: "2/m", "60/m"…, contado por token, usuario o IP; un dict, por método.
    - `query` / `body`: modelos pydantic; la vista los recibe como `query=` y `body=`.
      `body` solo se lee en POST, PUT y PATCH.
    - `nullable`: NaN → null en vez de 0 (ver `core.utils.clean_json_nullable`).
    - `keys`: traduce al inglés las claves de la respuesta (ver `keys.py`).
    """
    allowed = tuple(method.lower() for method in methods)

    def decorator(view: Callable) -> Callable:
        group = f"api:{view.__module__}.{view.__name__}"

        def handle(self, request, *args, **kwargs):
            if login and not request.user.is_authenticated:
                raise ApiError("Autenticación requerida.", 401)
            if session_only and request.auth is not None:
                raise ApiError("Esta operación no admite token de API.", 403)
            needed = tuple(_per_method(perms, request.method) or ())
            if needed:
                combine = all if require_all else any
                if not combine(has_permission(request.user, p) for p in needed):
                    joiner = " y " if require_all else " o "
                    raise ApiError(f"Acceso denegado. Se requiere: {joiner.join(needed)}.", 403)

            limit = _per_method(rate, request.method)
            if limit and is_ratelimited(
                request,
                group=f"{group}:{request.method}",
                key=_rate_key,
                rate=limit,
                increment=True,
            ):
                raise ApiError("Demasiadas peticiones. Espera un momento antes de reintentar.", 429)

            if query is not None:
                kwargs["query"] = query.model_validate(_query_data(request, query))
            if body is not None and request.method in BODY_METHODS:
                kwargs["body"] = body.model_validate(_body_data(request))
            return _to_response(view(request, *args, **kwargs), nullable, keys)

        view_class = type(
            view.__name__,
            (EndpointView,),
            {
                "__module__": view.__module__,
                "http_method_names": allowed,
                **dict.fromkeys(allowed, handle),
            },
        )
        callback = wraps(view)(view_class.as_view())
        # Django comprueba CSRF también antes de iniciar sesión. El middleware
        # del token exime únicamente las peticiones Bearer autenticadas.
        callback.csrf_exempt = False
        return callback

    return decorator


def csrf_failure(request, reason: str = ""):
    """Respuesta para peticiones de sesión que no pasan CSRF."""
    return error_response("Token CSRF inválido o ausente.", 403)
