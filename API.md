# API Reference

Base URL: `http://localhost:3000/api`

Todos los endpoints marcados con 🔒 requieren header:
```
Authorization: Bearer <token>
```

---

## AUTH

### `POST /auth/login`
Inicia sesión y devuelve el token.
```json
{
    "email": "usuario@ejemplo.com",
    "password": "Qwerty12345"
}
```

### `POST /auth/singup`
> Solo developers. Registra un administrador.
```json
{
    "nombre": "Ali",
    "apellido_paterno": "García",
    "apellido_materno": "López",
    "email": "ali@despacho.com",
    "password": "Qwerty12345",
    "rol_id": "<uuid del rol admin>"
}
```

### `POST /auth/logout` 🔒
Cierra sesión. Sin body.

### `POST /auth/recuperar-password`
Manda un email con link de recuperación.
```json
{
    "email": "usuario@ejemplo.com"
}
```

### `POST /auth/cambiar-password` 🔒
Cambia la contraseña estando logueado. Verifica la contraseña actual antes de cambiar.
```json
{
    "password_actual": "Qwerty12345",
    "password_nueva": "NuevaPassword123"
}
```

---

## USUARIOS 🔒

### `GET /users`
Admin lista todos los usuarios de su organización. Sin body.

### `GET /users/contadores`
Lista los contadores activos de la organización. Sin body.

### `GET /users/:id`
Obtiene un usuario específico por UUID. Sin body.

### `POST /users`
Admin crea un cliente o contador en su organización.
```json
{
    "nombre": "Juan",
    "apellido_paterno": "García",
    "apellido_materno": "López",
    "email": "juan@ejemplo.com",
    "password": "Qwerty12345",
    "rfc": "GALJ900101ABC",
    "rol_id": "<uuid del rol>",
    "regimen_fiscal_id": "<uuid>",
    "contador_id": "<uuid del contador>"
}
```

### `DELETE /users/:id`
Baja lógica — cambia estatus a inactivo. Sin body.

### `PUT /users/:id/asignar-contador`
Asigna o reasigna el contador responsable de un cliente y actualiza también el campo `contador_id` de todas las actividades de ese cliente, de forma transaccional. Solo puede ejecutarlo un administrador; el contador debe pertenecer al mismo despacho.
```json
{
    "contador_id": "<uuid del contador>"
}
```

---

## CATÁLOGOS 🔒

Tipos válidos para `:tipo_catalogo`:
- `regimen_fiscal`
- `especialidad_contador`
- `servicio`
- `tipo_documento`

### `GET /catalogos/:tipo_catalogo`
Lista todos los registros del catálogo. Sin body.

### `POST /catalogos/:tipo_catalogo`
Agrega un nuevo registro al catálogo.
```json
{
    "nombre": "Personas Morales"
}
```

### `PATCH /catalogos/:tipo_catalogo/:id`
Activa o desactiva un registro.
```json
{
    "activo": false
}
```

### `GET /catalogos/servicios`
Lista los servicios activos relacionados con su categoría mediante `servicio_categoria`.

---

## COTIZACIONES 🔒

### `GET /cotizaciones`
Admin lista las cotizaciones pendientes de su organización. Sin body.

### `POST /cotizaciones`
Cliente crea una cotización para un servicio-categoría. El precio se asigna después por el administrador.
```json
{
    "titulo": "Contabilidad mensual",
    "descripcion": "Contexto opcional",
    "servicio_categoria_id": "<uuid de servicio_categoria>",
    "notas_cliente": "Nota opcional"
}
```

### `PUT /cotizaciones/:id/precio`
Admin fija el precio de una cotización.
```json
{
    "precio": 1500.00
}
```

### `PUT /cotizaciones/:id/respuesta`
Cliente acepta o rechaza la cotización.
```json
{
    "respuesta": "aceptada"
}
```
Valores válidos: `"aceptada"` | `"rechazada"`

---

## ACTIVIDADES 🔒

### `GET /actividades/resultados`
Cliente consulta sus actividades con documentos y estatus. Sin body.

### `GET /actividades/:id/insumos`
Contador consulta las notas y documentos del cliente para una actividad. Sin body.

### `PUT /actividades/:id/estatus`
Contador cambia el estatus de una actividad.
```json
{
    "estatus": "en_proceso"
}
```
Valores válidos: `"en_proceso"` | `"bloqueada"` | `"completada"`

### `POST /actividades/:id/documentos`
Cliente registra un archivo ya subido a Storage. Recibe JSON:
```json
{
    "file": {
        "path": "actividades/<actividad_id>/<uuid>.pdf",
        "name": "documento.pdf",
        "size": 1024,
        "type": "application/pdf"
    },
    "tipo_documento_id": null
}
```

### `POST /actividades/:id/entregables`
Contador registra uno o más archivos ya subidos a Storage. Recibe `{ "files": [...] }` con los datos de archivo indicados arriba; al registrarlos, la actividad se marca como completada.

---

## CARPETAS 🔒

### `POST /carpetas/archivos`
Registra un archivo ya subido a Storage. Recibe `{ "file": {...}, "tipo_documento_id": "<uuid>" }`; el tipo de documento es opcional.

## SUBIDA DE ARCHIVOS 🔒

### `POST /documentos/upload-url`
Prepara URLs firmadas para subir directamente al bucket privado `documentos`, sin enviar el archivo a través de Vercel.

```json
{
    "purpose": "carpeta_general",
    "files": [{ "name": "documento.pdf", "size": 1024, "type": "application/pdf" }]
}
```

Los propósitos de actividad son `actividad_insumo` y `actividad_entregable`; ambos requieren `actividad_id`. La respuesta contiene `data.uploads` con `path`, `token` y `contentType`. El cliente usa estos datos para cargar el archivo con `uploadToSignedUrl` y después envía el path junto con sus metadatos al endpoint de registro correspondiente.

Formatos permitidos: PDF, XML, JPG/JPEG, PNG, XLS, CSV y DOCX. El límite es 25 MiB por archivo. El bucket debe mantenerse privado y configurarse con el mismo límite y los MIME permitidos; las políticas de `storage.objects` deben autorizar la inserción en las rutas de carpeta/actividad para los usuarios correspondientes.
