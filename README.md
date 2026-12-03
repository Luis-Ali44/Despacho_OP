<div align="center">
  <h1>Despacho360</h1>
  <p><strong>Plataforma web para la gestión de despachos contables</strong></p>
  <p><a href="https://despacho360.vercel.app"><strong>Aplicación desplegada »</strong></a></p>
  <p>
    <strong>Next.js 16</strong> | <strong>React 19</strong> | <strong>TypeScript 5</strong> |
    <strong>PostgreSQL</strong> | <strong>Supabase</strong>
  </p>
</div>

---

## Descripción

Despacho360 es una aplicación web para organizar la atención de clientes en los despacho contable. Permite administrar usuarios y catálogos, recibir solicitudes de servicio, gestionar cotizaciones, dar seguimiento a actividades y compartir documentos relacionados.

La aplicación cuenta con espacios de trabajo para administradores, contadores y clientes. También incluye un panel de supervisión de organizaciones.

## Funcionalidades principales

- Inicio de sesión y navegación según el tipo de usuario.
- Administración de usuarios, clientes, contadores y asignaciones.
- Administración de catálogos de servicios, regímenes fiscales y tipos de documentos.
- Creación de solicitudes de cotización, asignación de precios y respuesta del cliente.
- Creación de una actividad cuando una cotización es aceptada.
- Consulta de cartera, actividades y resultados.
- Carga y consulta de documentos asociados a clientes y actividades.
- Panel de métricas y supervisión de organizaciones.

## Base de datos

El esquema de PostgreSQL en Supabase contiene las siguientes tablas y atributos. `PK` indica clave primaria y `FK` clave foránea.

| Tabla | Atributos |
| :--- | :--- |
| `rol` | `id` (UUID, PK), `nombre` (varchar(255)) |
| `estatus_usuario` | `id` (UUID, PK), `nombre` (varchar(255)) |
| `estatus_cotizacion` | `id` (UUID, PK), `nombre` (varchar(255)) |
| `estatus_actividad` | `id` (UUID, PK), `nombre` (varchar(255)) |
| `regimen_fiscal` | `id` (UUID, PK), `nombre` (varchar(255)), `activo` (boolean) |
| `especialidad_contador` | `id` (UUID, PK), `nombre` (varchar(255)), `activo` (boolean) |
| `categoria_servicio` | `id` (UUID, PK), `nombre` (varchar(255)) |
| `servicio` | `id` (UUID, PK), `nombre` (varchar(255)), `activo` (boolean) |
| `servicio_categoria` | `id` (UUID, PK), `categoria_servicio_id` (UUID, FK → `categoria_servicio.id`), `servicio_id` (UUID, FK → `servicio.id`) |
| `tipo_documento` | `id` (UUID, PK), `nombre` (varchar(255)), `activo` (boolean) |
| `despacho` | `id` (UUID, PK), `nombre` (varchar(255)) |
| `usuario` | `id` (UUID, PK, FK → `auth.users.id`), `nombre` (varchar(255)), `apellido_paterno` (varchar(255)), `apellido_materno` (varchar(255)), `email` (varchar(255)), `rfc` (varchar(25)), `estatus_id` (UUID, FK → `estatus_usuario.id`), `regimen_fiscal_id` (UUID, FK → `regimen_fiscal.id`), `rol_id` (UUID, FK → `rol.id`), `contador_id` (UUID, FK → `usuario.id`), `despacho_id` (UUID, FK → `despacho.id`), `fecha_creacion` (timestamp) |
| `cotizacion` | `id` (UUID, PK), `despacho_id` (UUID, FK → `despacho.id`), `titulo` (varchar(255)), `descripcion` (text), `precio` (numeric(10,2)), `cliente_id` (UUID, FK → `usuario.id`), `estatus_id` (UUID, FK → `estatus_cotizacion.id`), `servicio_categoria_id` (UUID, FK → `servicio_categoria.id`), `fecha_creacion` (timestamp) |
| `actividad` | `id` (UUID, PK), `despacho_id` (UUID, FK → `despacho.id`), `cotizacion_id` (UUID, FK → `cotizacion.id`), `cliente_id` (UUID, FK → `usuario.id`), `contador_id` (UUID, FK → `usuario.id`), `titulo` (varchar(255)), `descripcion` (text), `precio` (numeric(10,2)), `estatus_id` (UUID, FK → `estatus_actividad.id`), `fecha_creacion` (timestamp) |
| `carpeta` | `id` (UUID, PK), `despacho_id` (UUID, FK → `despacho.id`), `cliente_id` (UUID, FK → `usuario.id`), `nombre` (varchar(255)), `fecha_creacion` (timestamp) |
| `documento` | `id` (UUID, PK), `despacho_id` (UUID, FK → `despacho.id`), `cliente_id` (UUID, FK → `usuario.id`), `subido_por_id` (UUID, FK → `usuario.id`), `carpeta_id` (UUID, FK → `carpeta.id`), `actividad_id` (UUID, FK → `actividad.id`), `tipo_documento_id` (UUID, FK → `tipo_documento.id`), `nombre_archivo` (varchar(255)), `ruta_archivo` (text), `fecha_creacion` (timestamp) |

### Diagrama entidad-relación

El diagrama muestra las tablas, sus atributos, claves y relaciones. `AUTH_USERS` representa `auth.users`, la tabla de autenticación de Supabase referenciada por `usuario.id`.

```mermaid
erDiagram
    AUTH_USERS {
        uuid id PK
    }
    ROL {
        uuid id PK
        varchar nombre
    }
    ESTATUS_USUARIO {
        uuid id PK
        varchar nombre
    }
    ESTATUS_COTIZACION {
        uuid id PK
        varchar nombre
    }
    ESTATUS_ACTIVIDAD {
        uuid id PK
        varchar nombre
    }
    REGIMEN_FISCAL {
        uuid id PK
        varchar nombre
        boolean activo
    }
    ESPECIALIDAD_CONTADOR {
        uuid id PK
        varchar nombre
        boolean activo
    }
    CATEGORIA_SERVICIO {
        uuid id PK
        varchar nombre
    }
    SERVICIO {
        uuid id PK
        varchar nombre
        boolean activo
    }
    SERVICIO_CATEGORIA {
        uuid id PK
        uuid categoria_servicio_id FK
        uuid servicio_id FK
    }
    TIPO_DOCUMENTO {
        uuid id PK
        varchar nombre
        boolean activo
    }
    DESPACHO {
        uuid id PK
        varchar nombre
    }
    USUARIO {
        uuid id PK
        varchar nombre
        varchar apellido_paterno
        varchar apellido_materno
        varchar email
        varchar rfc
        uuid estatus_id FK
        uuid regimen_fiscal_id FK
        uuid rol_id FK
        uuid contador_id FK
        uuid despacho_id FK
        timestamp fecha_creacion
    }
    COTIZACION {
        uuid id PK
        uuid despacho_id FK
        varchar titulo
        text descripcion
        numeric precio
        uuid cliente_id FK
        uuid estatus_id FK
        uuid servicio_categoria_id FK
        timestamp fecha_creacion
    }
    ACTIVIDAD {
        uuid id PK
        uuid despacho_id FK
        uuid cotizacion_id FK
        uuid cliente_id FK
        uuid contador_id FK
        varchar titulo
        text descripcion
        numeric precio
        uuid estatus_id FK
        timestamp fecha_creacion
    }
    CARPETA {
        uuid id PK
        uuid despacho_id FK
        uuid cliente_id FK
        varchar nombre
        timestamp fecha_creacion
    }
    DOCUMENTO {
        uuid id PK
        uuid despacho_id FK
        uuid cliente_id FK
        uuid subido_por_id FK
        uuid carpeta_id FK
        uuid actividad_id FK
        uuid tipo_documento_id FK
        varchar nombre_archivo
        text ruta_archivo
        timestamp fecha_creacion
    }

    AUTH_USERS ||--o| USUARIO : "1:1 perfil"
    ROL ||--o{ USUARIO : "1:N asigna"
    ESTATUS_USUARIO o|--o{ USUARIO : "1:N estado"
    REGIMEN_FISCAL o|--o{ USUARIO : "1:N regimen"
    DESPACHO o|--o{ USUARIO : "1:N pertenece"
    USUARIO o|--o{ USUARIO : "1:N contador-clientes"
    CATEGORIA_SERVICIO o|--o{ SERVICIO_CATEGORIA : "1:N categoria"
    SERVICIO o|--o{ SERVICIO_CATEGORIA : "1:N servicio"
    DESPACHO ||--o{ COTIZACION : "1:N recibe"
    USUARIO ||--o{ COTIZACION : "1:N solicita"
    ESTATUS_COTIZACION o|--o{ COTIZACION : "1:N estado"
    SERVICIO_CATEGORIA o|--o{ COTIZACION : "1:N cotizada"
    DESPACHO ||--o{ ACTIVIDAD : "1:N organiza"
    COTIZACION ||--o{ ACTIVIDAD : "1:N origina"
    USUARIO ||--o{ ACTIVIDAD : "1:N cliente"
    USUARIO ||--o{ ACTIVIDAD : "1:N contador"
    ESTATUS_ACTIVIDAD o|--o{ ACTIVIDAD : "1:N estado"
    DESPACHO ||--o{ CARPETA : "1:N contiene"
    USUARIO ||--o{ CARPETA : "1:N pertenece"
    DESPACHO ||--o{ DOCUMENTO : "1:N almacena"
    USUARIO ||--o{ DOCUMENTO : "1:N cliente"
    USUARIO ||--o{ DOCUMENTO : "1:N subido-por"
    CARPETA o|--o{ DOCUMENTO : "1:N organiza"
    ACTIVIDAD o|--o{ DOCUMENTO : "1:N adjunta"
    TIPO_DOCUMENTO o|--o{ DOCUMENTO : "1:N clasifica"
```

En las relaciones, `||` significa uno obligatorio, `o|` cero o uno y `o{` cero o muchos. La relación **M:N** entre `SERVICIO` y `CATEGORIA_SERVICIO` se implementa mediante `SERVICIO_CATEGORIA`, que forma dos relaciones `1:N`. La relación entre `COTIZACION` y `ACTIVIDAD` se muestra como `1:N` porque `actividad.cotizacion_id` no tiene una restricción `UNIQUE` en la base de datos.

## Tecnologías

| Componente | Tecnología | Versión |
| :--- | :--- | :--- |
| Framework web y API | Next.js | 16.3.0 |
| Interfaz | React / React DOM | 19.2.8 |
| Lenguaje | TypeScript | ^5 |
| Estilos | Tailwind CSS | ^4 |
| Base de datos | PostgreSQL en Supabase | Administrada |
| SDK de Supabase | `@supabase/supabase-js` | ^2.112.2 |
| Integración SSR de Supabase | `@supabase/ssr` | ^0.12.4 |
| Validación de datos | Zod | ^4.6.5 |

## Requisitos

- Node.js 20.9 o posterior.
- npm.
- Un proyecto de Supabase para la base de datos y la autenticación.

## Instalación y ejecución local

### 1. Clonar el repositorio

```bash
git clone https://github.com/Luis-Ali44/Despacho_OP.git
cd Despacho_OP
```

### 2. Instalar dependencias

```bash
npm ci
```

### 3. Configurar el entorno

Copia el archivo de ejemplo y completa los valores de tu proyecto:

```powershell
Copy-Item .env.example .env.local
```

`NEXT_PUBLIC_SITE_URL` se usa para formar enlaces de recuperación de contraseña. Para desarrollo local, utiliza `http://localhost:3000`.

### 4. Preparar la base de datos

Los scripts SQL se encuentran en el [repositorio de la base de datos](https://github.com/Luis-Ali44/Despacho_OP_DB). En el editor SQL de Supabase, aplica los scripts en este orden:

1. `01_tablas.sql`
2. `02_rls.sql`
3. `03_funciones_y_triggers.sql`
4. Crea en Supabase Storage el bucket `documentos`.
5. `04_storage.sql`
6. `05_datos_iniciales.sql`

Los datos iniciales cargan catálogos y despachos de demostración. Las cuentas de usuario se gestionan mediante el flujo de autenticación de la aplicación.

### 5. Iniciar el servidor de desarrollo

```bash
npm run dev
```

Abre [http://localhost:3000]
## Comandos disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia Next.js en modo desarrollo. |
| `npm run lint` | Ejecuta ESLint. |
| `npm run build` | Genera la compilación de producción. |
| `npm run start` | Inicia el servidor con la compilación generada. |

## Estructura del proyecto

```text
app/
├── (admin)/, (cliente)/, (contador)/, (superadmin)/   # Vistas por tipo de usuario
├── api/                                               # Rutas HTTP de la aplicación
└── components/                                        # Componentes de interfaz
components/                                            # Componentes compartidos
core/
├── db/                                                # Clientes y sesión de Supabase
├── middleware/                                        # Lógica de acceso y navegación
├── repositories/                                      # Consultas a datos
├── schemas/                                           # Esquemas de validación
└── services/                                          # Reglas y flujos de aplicación
public/                                                # Imágenes y recursos estáticos
types/                                                 # Tipos compartidos
```

## Documentación adicional

- [API.md](./API.md): rutas HTTP y ejemplos de solicitudes.
- [DATABASE.md](./DATABASE.md): tablas, relaciones y comportamiento de la base de datos.
- [Repositorio de scripts SQL](https://github.com/Luis-Ali44/Despacho_OP_DB): estructura y configuración de la base.
