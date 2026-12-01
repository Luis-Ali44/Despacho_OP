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
