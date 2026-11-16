# Esquema de base de datos

La aplicación se conecta a Supabase usando el esquema singular siguiente. Las claves primarias son UUID; `usuario.id` referencia `auth.users.id`.

## Tablas y relaciones

### Catálogos

- `rol`: roles asignables a usuarios.
- `estatus_usuario`, `estatus_cotizacion`, `estatus_actividad`: estados de usuarios, cotizaciones y actividades.
- `regimen_fiscal`, `especialidad_contador`, `categoria_servicio`, `servicio`, `tipo_documento`: catálogos generales.
- `servicio_categoria`: relación muchos-a-muchos entre `servicio` y `categoria_servicio`.
- `despacho`: despachos a los que pertenecen usuarios y registros de operación.

### Operación

- `usuario`: datos del perfil, rol y estatus; `contador_id` asigna un contador a un cliente y `despacho_id` relaciona al usuario con un despacho.
- `cotizacion`: solicitud de un cliente para un `servicio_categoria`; incluye despacho, estatus, precio y fecha de creación.
- `actividad`: trabajo derivado de una cotización; relaciona el despacho, la cotización, el cliente y el contador asignado.
- `carpeta`: carpeta de un cliente dentro de un despacho.
- `documento`: archivo de un cliente; relaciona quién lo subió, su carpeta opcional, actividad opcional y tipo de documento.

## Relaciones principales

```text
servicio ──< servicio_categoria >── categoria_servicio
usuario ── rol
usuario ── estatus_usuario
usuario ── regimen_fiscal
usuario ── despacho
usuario.contador_id ── usuario.id
cotizacion ── usuario (cliente)
cotizacion ── despacho
cotizacion ── servicio_categoria
cotizacion ── estatus_cotizacion
actividad ── cotizacion
actividad ── usuario (cliente y contador)
actividad ── despacho
actividad ── estatus_actividad
carpeta ── usuario (cliente) / despacho
documento ── usuario (cliente y quien lo subió)
documento ── carpeta / actividad / tipo_documento / despacho
```

## Comportamiento de la aplicación

- Una cotización corresponde a un servicio-categoría y usa `servicio_categoria_id`.
- Los documentos usan `tipo_documento_id`, `fecha_creacion` y `ruta_archivo`.
- Al reasignar un cliente, [`fn_reasignar_contador_cliente`](./supabase/migrations/20261201103300_reasignar_contador_cliente.sql) actualiza en una sola transacción `usuario.contador_id` y `actividad.contador_id` de todas sus actividades. La migración debe aplicarse en Supabase y requiere las políticas RLS compartidas.
- Notificaciones y conversaciones/chat no forman parte del esquema ni de la aplicación.
- La creación automática de perfiles `usuario` al registrarse y de `actividad` al aceptar una cotización depende de las funciones y triggers instalados en Supabase.
