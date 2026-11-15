# Estado de la API

Este documento describe las rutas que existen actualmente en `app/api`. La presencia de una ruta no sustituye las pruebas contra Supabase.

## Rutas disponibles

- **Autenticación:** `/auth/login`, `/auth/logout`, `/auth/session`, `/auth/callback`, `/auth/singup`, `/auth/recuperar-password` y `/auth/cambiar-password`.
- **Usuarios:** `/users`, `/users/:id`, `/users/:id/asignar-contador`, `/users/:id/reactivar`, `/users/contadores`, `/users/mis-clientes`, `/users/perfil` y `/users/roles`.
- **Catálogos:** `/catalogos/:tipo`, `/catalogos/:tipo/:id` y `/catalogos/servicios`.
- **Cotizaciones:** `/cotizaciones`, `/cotizaciones/:id/precio`, `/cotizaciones/:id/respuesta`, `/cotizaciones/:id/rechazar` y `/cotizaciones/mis-cotizaciones`.
- **Actividades:** `/actividades/:id/documentos`, `/actividades/:id/entregables`, `/actividades/:id/estatus`, `/actividades/:id/insumos`, `/actividades/mis-actividades` y `/actividades/resultados`.
- **Documentos y carpetas:** `/documentos/:id/url-firmada`, `/carpetas/archivos` y `/carpetas/admin`.
- **Administración:** `/admin/actividades`, `/admin/metrics`, `/superadmin/organizaciones` y `/superadmin/organizaciones/:id`.

No existen rutas de notificaciones ni de conversaciones/chat; esas funciones fueron retiradas.

## Conexión con el esquema actual

Los repositorios y servicios deben usar las tablas singulares definidas en [DATABASE.md](./DATABASE.md), entre ellas `usuario`, `rol`, `despacho`, `cotizacion`, `actividad`, `carpeta` y `documento`. Las cotizaciones usan `servicio_categoria_id`; los documentos, `tipo_documento_id` y `fecha_creacion`.

## Automatizaciones externas por confirmar

El esquema compartido no incluye triggers ni funciones. Por lo tanto, no se puede asumir solo con ese DDL que:

- se cree automáticamente una fila de `usuario` al registrar una cuenta en `auth.users`;
- se cree una fila de `actividad` cuando se acepta una cotización.

Si la instalación de Supabase requiere esas automatizaciones, sus triggers deben existir y estar adaptados a los nombres y columnas nuevos. Tampoco se validaron las políticas RLS ni una conexión a la base real.
