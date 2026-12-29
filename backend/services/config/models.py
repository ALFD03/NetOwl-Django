"""Perfiles, permisos y la tabla de sesiones del entorno.

Tres cosas, todas de infraestructura y ninguna de negocio:

* el **catalogo unico de permisos** (`VIEW_PERMISSION_FIELDS` y
  `ACTION_PERMISSION_FIELDS`), que recorren el middleware, la pantalla de
  administracion y los decoradores en vez de repetir los nombres campo a campo;
* `Profile` y `PermissionGroup`, que comparten esa matriz;
* `SchemaSession`, la tabla de sesiones cualificada por esquema.

Como todo lo demas, usuarios, perfiles y permisos viven en el esquema del
entorno (DB_SCHEMA): una cuenta de desarrollo no existe en produccion, ni al
reves.
"""

import hashlib
import secrets

from django.contrib.auth.models import User
from django.contrib.sessions.base_session import AbstractBaseSession
from django.db import models
from django.db.models.signals import post_save
from django.dispatch import receiver
from django.utils import timezone

from core.config import DB_SCHEMA
from services.config.units import saved_units

# --- CATALOGO UNICO DE PERMISOS ---
# Profile y PermissionGroup comparten exactamente la misma matriz. Declararla
# aqui evita que una lista se quede corta al agregar un permiso nuevo: el
# middleware, la vista de administracion y la sincronizacion de grupos la
# recorren en lugar de repetir los nombres campo por campo.

# Permisos de lectura. **Por defecto cerrados**, igual que los de accion.
# Nacian abiertos, asi que cualquier cuenta recien creada veia de inmediato
# churn, CRM, soporte, importaciones y el reporte de la reguladora: todo el
# negocio. Conceder es ahora un acto explicito. Las cuentas que ya existian
# conservan lo que tenian: la migracion 0003 les fija los diecisiete campos a
# True antes de que el nuevo valor por defecto pueda afectarlas.
VIEW_PERMISSION_FIELDS = [
    'can_view_subscriptions', 'can_view_crm', 'can_view_imports', 'can_view_support',
    # El dashboard de cada modulo, aparte de entrar en el (ver `PermissionMatrix`).
    'can_view_subs_dashboard', 'can_view_crm_dashboard', 'can_view_support_dashboard',
    'can_view_subs_analytics', 'can_view_subs_results', 'can_view_subs_lifetime',
    'can_view_subs_sales', 'can_view_subs_business_units', 'can_view_subs_plan_changes', 'can_view_eta',
    'can_view_crm_analytics',
    'can_view_crm_results', 'can_view_support_analytics', 'can_view_support_results',
    # Los tickets abiertos de hoy, de los logs de etapa. No abre pagina: recorta
    # lo que ensena el Dashboard de soporte.
    'can_view_support_open',
    # Paginas del modulo de Importaciones (una por pestana).
    'can_view_imports_subs', 'can_view_imports_crm', 'can_view_imports_support',
    'can_view_import_history',
    'can_view_commissions',
    'can_view_surveys', 'can_view_project', 'can_view_imports_project',
    # Profundidad historica: todos los periodos evaluados o solo el ultimo.
    'can_view_all_periods',
    # Unidades de negocio: todas, o solo las de `business_units` (+ RF).
    'can_view_all_business_units',
    # Administracion: ver la pantalla de cuentas y grupos, y el registro de
    # auditoria.
    'can_view_users', 'can_view_audit',
    # Usar la API con un token propio.
    'can_use_api',
]

# Permisos de accion: por defecto cerrados (False), como los de lectura.
ACTION_PERMISSION_FIELDS = [
    'can_import_data', 'can_run_calculations', 'can_run_lifetime',
    'can_manage_eta',
    'can_manage_commercial_catalog', 'can_manage_operational_catalog',
    'can_manage_sales_catalog',
    'can_manage_support_users', 'can_manage_project_catalog',
    'can_manage_commissions', 'can_reopen_commissions', 'can_delete_commissions',
    'can_answer_surveys', 'can_manage_surveys', 'can_delete_surveys',
    # Administracion de cuentas, un permiso por accion (antes `can_manage_users`).
    'can_create_users', 'can_edit_user_permissions', 'can_change_passwords',
    'can_delete_users', 'can_manage_groups',
    # Crear y revocar tokens de API de otras cuentas.
    'can_manage_api_tokens',
    # Cargas de CSV, una por modulo de origen.
    'can_import_project',
    'can_import_subs', 'can_import_crm', 'can_import_support',
    # Ejecucion de cada motor de analisis por separado.
    'can_run_project_analysis',
    'can_run_subs_analysis', 'can_run_crm_analysis', 'can_run_support_analysis',
]

PERMISSION_FIELDS = VIEW_PERMISSION_FIELDS + ACTION_PERMISSION_FIELDS

# Con lo que nace una cuenta nueva. Solo el modulo de suscripciones y su
# dashboard: `services/subscriptions/views.py:dashboard` exige los dos. Las
# demas paginas del modulo (analytics, results, lifetime, sales, ETA) quedan
# cerradas. Lo demas se concede a mano desde `/auth/users/`.
#
# `frontend/src/shared/constants/permissions.ts` repite esta lista: es el espejo que
# abre el formulario de "Nuevo Usuario", y el formulario manda la matriz entera,
# asi que las dos tienen que decir lo mismo (ver CLAUDE.md).
INITIAL_PERMISSIONS = ['can_view_subscriptions', 'can_view_subs_dashboard']


class PermissionMatrix(models.Model):
    """Campos booleanos compartidos por Profile y PermissionGroup.

    Los permisos globales `can_import_data` y `can_run_calculations` siguen
    existiendo y actuan como comodin: en el modulo de Importaciones cada
    endpoint acepta su permiso granular *o* el global (ver los decoradores en
    `services/imports/views.py`), de modo que las cuentas que ya los tenian no
    pierden acceso.
    """

    # --- Modulos principales (navegacion) ---
    can_view_subscriptions = models.BooleanField(default=False)
    can_view_crm = models.BooleanField(default=False)
    can_view_imports = models.BooleanField(default=False)
    can_view_support = models.BooleanField(default=False)

    # --- Dashboards ---
    # Entrar en un modulo ya no abre su dashboard: es una pagina mas, con su
    # propio permiso, para poder dar a alguien una sola pagina concreta del
    # modulo. El permiso del modulo sigue siendo la puerta (el dashboard exige
    # los dos, como las pestanas de Importaciones). La migracion 0012 se lo
    # concedio a quien ya entraba en el modulo, asi que nadie perdio nada.
    can_view_subs_dashboard = models.BooleanField(default=False)
    can_view_crm_dashboard = models.BooleanField(default=False)
    can_view_support_dashboard = models.BooleanField(default=False)

    # --- Paginas de metricas ---
    can_view_subs_analytics = models.BooleanField(default=False)
    can_view_subs_results = models.BooleanField(default=False)
    can_view_subs_lifetime = models.BooleanField(default=False)
    can_view_subs_sales = models.BooleanField(default=False)
    # Unidades de negocio. Compartia `can_view_subs_sales` con el Reporte de
    # ventas; se separo para poder dar una sin la otra. La migracion 0015 se lo
    # concedio a quien tenia el de ventas.
    can_view_subs_business_units = models.BooleanField(default=False)
    # Cambios de plan (upgrade/downgrade) y cruce con clientes EVPET.
    can_view_subs_plan_changes = models.BooleanField(default=False)
    can_view_eta = models.BooleanField(default=False)

    can_view_crm_analytics = models.BooleanField(default=False)
    can_view_crm_results = models.BooleanField(default=False)

    can_view_support_analytics = models.BooleanField(default=False)
    can_view_support_results = models.BooleanField(default=False)
    # El bloque de abiertos del Dashboard. La migracion 0017 se lo concedio a
    # quien ya veia el dashboard o Analytics de soporte.
    can_view_support_open = models.BooleanField(default=False, db_column="can_view_support_abiertos")

    # --- Paginas del modulo de Importaciones ---
    can_view_imports_subs = models.BooleanField(default=False)
    can_view_imports_crm = models.BooleanField(default=False)
    can_view_imports_support = models.BooleanField(default=False)
    can_view_import_history = models.BooleanField(default=False)

    # --- Periodos evaluados ---
    # Sin el, Suscripciones, CRM y Soporte ensenan solo el ultimo periodo
    # calculado (`services/config/periods.py`). La migracion 0013 se lo dio a
    # todas las cuentas que ya existian; una cuenta nueva nace sin el.
    can_view_all_periods = models.BooleanField(default=False)

    # --- Unidades de negocio ---
    # Con `can_view_all_business_units`, la pagina Unidades de negocio entera.
    # Sin el, solo las unidades de la lista del usuario (`Profile.business_units`)
    # y el consolidado FTTH, que se ve siempre. La migracion 0014 dio el
    # interruptor a todas las cuentas existentes.
    can_view_all_business_units = models.BooleanField(default=False)

    # --- Comisiones ---
    # Ver el informe. Calcularlo, revisar sus casos, cerrarlo y configurar los
    # supervisores de cada UN y las condiciones de pago es `can_manage_commissions`.
    can_view_commissions = models.BooleanField(default=False, db_column="can_view_comisiones")
    # Reabrir un periodo cerrado. Va aparte de `can_manage_commissions` porque
    # deshace una nomina ya pagada: el cierre queda archivado
    # (`ComisionCierreArchivado`), pero la decision no es de quien calcula.
    can_reopen_commissions = models.BooleanField(default=False, db_column="can_reopen_comisiones")
    # Borrar un informe en borrador con todo lo decidido en el (revisiones,
    # ventas a mano, indicadores). Aparte de gestionar: no se deshace.
    can_delete_commissions = models.BooleanField(default=False, db_column="can_delete_comisiones")

    # --- Encuestas ---
    # Ver las encuestas y sus resultados. Abrir el mes y registrar lo que
    # contesta cada cliente es `can_answer_surveys`; editar preguntas y opciones,
    # `can_manage_surveys`: quien llama no decide qué se pregunta. Borrar un mes
    # con sus respuestas va aparte porque no se deshace.
    can_view_surveys = models.BooleanField(default=False)
    can_view_project = models.BooleanField(default=False)
    can_view_imports_project = models.BooleanField(default=False)
    can_import_project = models.BooleanField(default=False)
    can_run_project_analysis = models.BooleanField(default=False)
    can_manage_project_catalog = models.BooleanField(default=False)
    can_answer_surveys = models.BooleanField(default=False)
    can_manage_surveys = models.BooleanField(default=False)
    can_delete_surveys = models.BooleanField(default=False)

    # --- Administracion de cuentas ---
    # `can_manage_users` era un solo interruptor para todo: ver, crear, borrar,
    # cambiar contrasenas y editar matrices y grupos. Se parte por accion, de
    # menor a mayor riesgo. Ninguno de ellos deja conceder lo que quien actua
    # no tiene, ni tocar una cuenta con mas permisos que la suya (ver
    # `services/config/auth.py:can_act_on`).
    can_view_users = models.BooleanField(default=False)
    can_create_users = models.BooleanField(default=False)
    can_edit_user_permissions = models.BooleanField(default=False)
    can_change_passwords = models.BooleanField(default=False)
    can_delete_users = models.BooleanField(default=False)
    can_manage_groups = models.BooleanField(default=False)
    # El registro de auditoria (`services/auditoria`): quien hizo que y cuando.
    can_view_audit = models.BooleanField(default=False, db_column="can_view_auditoria")

    # --- API ---
    # `can_use_api`: el dueño de un token puede usarlo. `can_manage_api_tokens`:
    # crear y revocar tokens para otras cuentas.
    can_use_api = models.BooleanField(default=False)
    can_manage_api_tokens = models.BooleanField(default=False)

    # --- Acciones globales ---
    can_import_data = models.BooleanField(default=False)
    can_run_calculations = models.BooleanField(default=False)
    can_run_lifetime = models.BooleanField(default=False)
    can_manage_eta = models.BooleanField(default=False)
    # Catalogos de referencia: un permiso por grupo del modulo de Catalogos,
    # porque los mantienen equipos distintos. Los nombres son anteriores al
    # modulo y se conservan. El comercial es la Estructura: como se reparte la
    # red (zonas, sites, estados). El operacional son los Productos: planes,
    # planes reguladores y sus productos por registrar e ignorados. Ventas son
    # los coordinadores, los objetivos comerciales y el directorio de
    # vendedores, que lleva quien paga comisiones y no quien reparte la red.
    can_manage_commercial_catalog = models.BooleanField(default=False, db_column="can_manage_catalogo_comercial")
    can_manage_operational_catalog = models.BooleanField(default=False, db_column="can_manage_catalogo_operacional")
    can_manage_sales_catalog = models.BooleanField(default=False, db_column="can_manage_catalogo_ventas")
    # Directorio de usuarios de soporte y sus departamentos. Va aparte de los
    # catalogos de suscripciones: quien los mantiene no es necesariamente quien
    # sabe quien trabaja en soporte.
    can_manage_support_users = models.BooleanField(default=False)
    can_manage_commissions = models.BooleanField(default=False, db_column="can_manage_comisiones")

    # --- Cargas de CSV por modulo ---
    can_import_subs = models.BooleanField(default=False)
    can_import_crm = models.BooleanField(default=False)
    can_import_support = models.BooleanField(default=False)

    # --- Ejecucion de analisis por motor ---
    can_run_subs_analysis = models.BooleanField(default=False)
    can_run_crm_analysis = models.BooleanField(default=False)
    can_run_support_analysis = models.BooleanField(default=False)

    class Meta:
        abstract = True


def default_permissions(full_access: bool = False) -> dict:
    """Matriz inicial de una cuenta: `INITIAL_PERMISSIONS`, o todo con `full_access`.

    Antes la lectura se concedia entera sin preguntar y solo las acciones
    dependian del rol. Ahora una cuenta nueva nace con un unico modulo —el de
    suscripciones— y el resto se concede a mano desde `/auth/users/`.
    """
    if full_access:
        return {field: True for field in PERMISSION_FIELDS}
    return {field: field in INITIAL_PERMISSIONS for field in PERMISSION_FIELDS}


class PermissionGroup(PermissionMatrix):
    """Modelo para crear plantillas de grupos de permisos reutilizables."""
    name = models.CharField(max_length=60, unique=True)
    description = models.CharField(max_length=255, blank=True, default="")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name


class Profile(PermissionMatrix):
    """La ficha de permisos de una cuenta.

    `role` es solo descriptivo: quien decide el acceso es la matriz. Si el perfil
    pertenece a un grupo, **toda comprobacion se delega en el grupo**; los campos
    propios se conservan sincronizados para poder desvincularlo despues sin
    perder la configuracion.
    """

    ROLE_CHOICES = [
        ('admin', 'Administrador'),
        ('analyst', 'Analista'),
        ('viewer', 'Visualizador (Solo Lectura)'),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='viewer')

    group = models.ForeignKey(PermissionGroup, on_delete=models.SET_NULL, null=True, blank=True, related_name='members')

    # Las unidades de negocio que ve sin `can_view_all_business_units`. Son del
    # usuario y no de la matriz: un grupo no las lleva ni las sincroniza (ver
    # `services/config/units.py`). Es una relacion con el catalogo y no un
    # permiso por unidad, porque las unidades cambian; por id, asi que renombrar
    # una no se la quita a nadie.
    business_units = models.ManyToManyField(
        'subscriptions.Coordinator', blank=True, related_name='+', through='ProfileUnit',
    )
    # El bloque RF no es un coordinador: agrupa todas las zonas RF.
    rf_unit = models.BooleanField(default=False, db_column='unidad_rf')

    def has_permission(self, perm_name: str) -> bool:
        """Si esta cuenta tiene el permiso indicado.

        Los superusuarios de Django pasan siempre; un perfil con grupo pregunta al
        grupo y no a sus propios campos.
        """
        if self.user.is_superuser:
            return True
        if self.group:
            return getattr(self.group, perm_name, False)
        return getattr(self, perm_name, False)

    def unit_scope(self):
        """Las unidades de negocio que ve la cuenta, o None si las ve todas."""
        if self.has_permission('can_view_all_business_units'):
            return None
        return saved_units(self)

    def sync_permissions_from_group(self):
        """Copia al perfil la matriz de su grupo. Sin grupo no hace nada."""
        if self.group:
            for field in PERMISSION_FIELDS:
                setattr(self, field, getattr(self.group, field, False))
            self.save()

    def __str__(self):
        group_str = f" [{self.group.name}]" if self.group else ""
        return f"{self.user.username}{group_str} - {self.get_role_display()}"


@receiver(post_save, sender=User)
def create_user_profile(sender, instance, created, **kwargs):
    """Crea el perfil al dar de alta un usuario.

    **El primero del sistema queda como administrador con la matriz completa**;
    el resto nacen como visualizadores con `INITIAL_PERMISSIONS`: el modulo de
    suscripciones y nada mas.
    """
    if created:
        is_first = User.objects.count() == 1
        Profile.objects.create(
            user=instance,
            role='admin' if is_first else 'viewer',
            **default_permissions(full_access=is_first),
        )


@receiver(post_save, sender=User)
def save_user_profile(sender, instance, **kwargs):
    """Garantiza el perfil y lo guarda junto al usuario.

    Cubre las cuentas creadas antes de que existiera el perfil o por una via que
    no disparo `create_user_profile`.
    """
    if not hasattr(instance, 'profile'):
        is_first = User.objects.count() == 1
        Profile.objects.create(
            user=instance,
            role='admin' if is_first else 'viewer',
            **default_permissions(full_access=is_first),
        )
    instance.profile.save()


class ProfileUnit(models.Model):
    """Una unidad de negocio de un perfil (la tabla del M2M `Profile.business_units`)."""

    profile = models.ForeignKey(Profile, on_delete=models.CASCADE, db_column='profile_id')
    unit = models.ForeignKey('subscriptions.Coordinator', on_delete=models.CASCADE, db_column='coordinador_id')

    class Meta:
        db_table = 'config_profile_unidades_negocio'
        unique_together = [('profile', 'unit')]


# --- Sesiones del entorno ---
# Nacio cuando usuarios y permisos se compartian en `public` y la tabla de
# sesiones era lo unico propio de cada esquema; por eso cualifica su `db_table`
# con DB_SCHEMA y es `managed = False`. Hoy todo el entorno vive en su esquema
# y esta es la misma `<esquema>.django_session` que crea la migracion de
# `django.contrib.sessions`.
class SchemaSession(AbstractBaseSession):
    # AbstractBaseSession marca expire_date con db_index, y el nombre que Django
    # autogenera es un hash del nombre de la tabla: seria distinto en cada
    # esquema y `makemigrations --check` reportaria cambios pendientes para
    # siempre. Mismo motivo por el que AnalysisJob nombra su indice a mano.
    """La tabla de sesiones del esquema del entorno.

    `managed = False`: la tabla la crea la migracion de `django.contrib.sessions`
    dentro del esquema del entorno, y este modelo solo la lee.
    """

    expire_date = models.DateTimeField(db_index=False)

    class Meta:
        managed = False
        db_table = f'"{DB_SCHEMA}"."django_session"' if DB_SCHEMA else 'django_session'
        verbose_name = 'sesion'
        verbose_name_plural = 'sesiones'

    @classmethod
    def get_session_store_class(cls):
        """El backend de sesiones que escribe en esta tabla."""
        from services.config.sessions import SessionStore

        return SessionStore


class ApiToken(models.Model):
    """Token de API de una cuenta. Actúa con los permisos vigentes de `user`.

    Solo se guarda el hash SHA-256: el token en claro se muestra una vez al
    crearlo. `prefix` lo identifica en pantalla y en auditoría. No se borra: se
    revoca, para que la auditoría siga apuntando a él.
    """

    PREFIX = "nwl"

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="api_tokens")
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, related_name="+")
    name = models.CharField(max_length=80)
    prefix = models.CharField(max_length=12, unique=True)
    key_hash = models.CharField(max_length=64, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    revoked_at = models.DateTimeField(null=True, blank=True)
    last_used_at = models.DateTimeField(null=True, blank=True)
    last_used_ip = models.GenericIPAddressField(null=True, blank=True)

    class Meta:
        db_table = "config_api_token"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.prefix} ({self.user.username})"

    @staticmethod
    def hash(raw: str) -> str:
        return hashlib.sha256(raw.encode()).hexdigest()

    @classmethod
    def issue(cls, *, user: User, created_by: User, name: str, expires_at=None) -> tuple["ApiToken", str]:
        """Crea un token y devuelve `(token, valor_en_claro)`."""
        prefix = secrets.token_hex(4)
        raw = f"{cls.PREFIX}_{prefix}_{secrets.token_urlsafe(32)}"
        token = cls.objects.create(
            user=user, created_by=created_by, name=name, prefix=prefix,
            key_hash=cls.hash(raw), expires_at=expires_at,
        )
        return token, raw

    @property
    def is_active(self) -> bool:
        if self.revoked_at is not None:
            return False
        return self.expires_at is None or self.expires_at > timezone.now()
