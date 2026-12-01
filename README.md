# Lectur

Herramienta gratuita para detectar dificultades de comprensión lectora en primer ciclo (1.º a 3.º grado). Proyecto del Seminario de Integración Profesional I, UADE (Grupo 9).

## Ingresar a la app

**https://lectur-theta.vercel.app**

La primera carga puede tardar cerca de 1 minuto si la API estaba dormida.

## Credenciales de prueba

Contraseña de todas las cuentas: `lectur1234`

| Rol | Email | Curso |
|---|---|---|
| Docente (Valentina Gómez) | `docente@lectur.test` | 1.° A y 3.° C |
| Alumna (Martina Benítez) | `familia.benitez.1a01@lectur.test` | 1.° A |
| Alumno (Bautista Herrera) | `familia.herrera.1a02@lectur.test` | 1.° A |
| Alumna (Emma Giménez) | `familia.gimenez.3c01@lectur.test` | 3.° C |
| Alumno (Thiago Sosa) | `familia.sosa.3c02@lectur.test` | 3.° C |

Los emails de los alumnos son los de su familia, con el formato `familia.<apellido>.<curso><número>@lectur.test`. Son cuentas ficticias, solo para desarrollo y demostración.

## Stack

- Frontend: React 19, Vite, Tailwind CSS v4, React Router, jsPDF.
- Backend: Node 22, Express 5, JWT, Zod.
- Base de datos: PostgreSQL.
- Despliegue: Vercel (frontend), Render (API) y Neon (base de datos).

La documentación de la API está en [backend/README.md](backend/README.md).

## Correrlo en local

Requisitos: [Docker Desktop](https://www.docker.com/products/docker-desktop/) y Node.js 22 o superior.

**Backend (API + base de datos)**

```bash
cd backend
docker compose up --build -d
docker compose exec api node src/seed.js --demo
```

Crea las tablas y carga los textos, el diccionario y los datos de la demo. La API queda en http://localhost:3000/api/health.

**Frontend**

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Abrí http://localhost:5173.

Si cambiás algo en `backend/`, volvé a correr `docker compose up --build -d`. Para apagar todo: `docker compose down` (con `-v` también borra la base de datos).

## Deploy (Vercel + Render + Neon)

1. **Neon:** creá un proyecto y copiá la cadena de conexión (termina en `?sslmode=require`).
2. **Datos de la demo:** desde `backend/`, con `DATABASE_URL` apuntando a Neon, corré `npm install` y `npm run seed:demo`. Si la corrección es días después, volvé a correrlo para actualizar las fechas.
3. **Render:** *New > Web Service*, entorno Docker, *Root Directory* `backend`, *Health Check Path* `/api/health`. Variables: `DATABASE_URL`, `JWT_SECRET` (texto largo y secreto) y `CORS_ORIGIN` (la URL de Vercel, sin barra final).
4. **Vercel:** *Root Directory* `frontend` y variable `VITE_API_URL` con `https://<tu-api>.onrender.com/api`.

El servicio gratuito de Render se duerme a los 15 minutos sin tráfico: conviene abrir la app un par de minutos antes de mostrarla.
