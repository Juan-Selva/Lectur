# Lectur

Herramienta gratuita para detectar dificultades de comprensión lectora en primer ciclo (1.º a 3.º grado). El docente asigna lecturas con cuestionario, el alumno lee y responde, y un semáforo le muestra al docente quién necesita ayuda y en qué habilidad.

Proyecto del Seminario de Integración Profesional I, UADE (Grupo 9).

## Cómo correrlo

Requisitos: [Docker Desktop](https://www.docker.com/products/docker-desktop/) y Node.js 22 o superior.

### 1. Backend (API + base de datos)

```bash
cd backend
docker compose up --build -d
docker compose exec api node src/seed.js --demo
```

El segundo comando crea las tablas, carga los 56 textos con sus preguntas, el diccionario propio y los datos de la demo. Para comprobar que la API está levantada, abrí http://localhost:3000/api/health (responde `{"ok":true}`).

La demo carga una docente con dos cursos (1.° A con 28 alumnos y 3.° C con 32), con lecturas, resultados, rachas y palabras buscadas. Las fechas se calculan hacia atrás desde el día en que se corre, así que conviene correr este comando el mismo día de la demo (o el anterior). Se puede repetir las veces que haga falta: borra los alumnos anteriores y los vuelve a crear.

### 2. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Abrí http://localhost:5173.

Si cambiás algo en `backend/` o hacés `git pull`, volvé a correr `docker compose up --build -d` desde `backend/` (la imagen copia el código al construirse). Para sumar textos o definiciones nuevas, además corré de nuevo `docker compose exec api node src/seed.js`.

Para apagar todo: `docker compose down` (con `-v` se borra también la base de datos).

## Credenciales de prueba

Contraseña de todas las cuentas: `lectur1234`

| Rol | Email | Curso | Perfil |
|---|---|---|---|
| Docente (Valentina Gómez) | `docente@lectur.test` | 1.° A y 3.° C | Ve los dos cursos |
| Alumna: Martina Benítez | `familia.benitez.1a01@lectur.test` | 1.° A | En verde, racha larga, una lectura sin hacer |
| Alumno: Bautista Herrera | `familia.herrera.1a02@lectur.test` | 1.° A | En amarillo, racha corta, una lectura sin hacer |
| Alumna: Emma Giménez | `familia.gimenez.3c01@lectur.test` | 3.° C | En verde, racha larga, una lectura sin hacer |
| Alumno: Thiago Sosa | `familia.sosa.3c02@lectur.test` | 3.° C | En rojo, racha perdida, una lectura sin hacer |

Los emails de los alumnos son los de su familia (el adulto responsable que acepta los términos y la privacidad), con el formato `familia.<apellido>.<curso><número>@lectur.test`; no llevan el nombre del chico. Los otros 56 alumnos de la demo siguen ese formato y también tienen la contraseña `lectur1234`: se ven desde la cuenta de la docente.

En la demo, todos los usuarios ya aceptaron los términos. Un usuario nuevo ve la pantalla de aceptación en su primer ingreso.

Estas cuentas son solo para desarrollo y demostración.

## Qué muestra la demo

- Semáforo en los tres estados en ambos cursos (1.° A: 12 en verde, 9 en amarillo y 7 en rojo; 3.° C: 14, 10 y 8).
- Todos los alumnos tienen al menos 3 lecturas completadas, con resultados distintos.
- Rachas largas (10 días o más), medias, cortas y perdidas, con las alertas correspondientes para la docente.
- Alumnos con la última lectura asignada sin hacer.
- Palabras más buscadas en el diccionario, distintas en cada curso.

## Qué hace

**Alumno**

- Ve solo las lecturas que le asignó su docente, las lee sin límite de tiempo y responde el cuestionario (opción múltiple y ordenar hechos o palabras). Una vez enviado, no se modifica.
- Práctica libre con textos de su grado: no entra en el semáforo, pero suma a la racha.
- Racha de días de lectura, historial de aciertos y diccionario integrado.

**Docente**

- Semáforo por alumno y por curso: En nivel (7 o más), A seguir (de 4 a menos de 7), Atención (menos de 4). Indica qué habilidad reforzar.
- Asigna lecturas a un alumno o a todo el curso. Solo puede asignar textos del mismo grado que los alumnos.
- Cursos, alta de alumnos (también por carga masiva desde Excel o CSV) y ficha con historial por pregunta.
- Textos y preguntas propios, o copia de los de Lectur.
- Alertas configurables (cuestionarios en rojo seguidos, días sin leer, racha perdida, caída de puntaje).
- Nota por alumno, palabras más buscadas e informe imprimible en PDF para la familia.

**Contenido**

- 56 textos precargados de 1.º, 2.º y 3.º grado (ficción, historia, deporte, ciencia, naturaleza, biografía), cada uno con sus preguntas.
- Seis habilidades evaluadas: dato explícito, estructura, convenciones, inferencia, idea principal y vocabulario por contexto.
- Diccionario propio con definiciones simples (más de 2000 palabras). Todas las palabras de los textos precargados están definidas. Si una palabra no está, consulta la RAE.

## Stack

- Frontend: React 19, Vite, Tailwind CSS v4, React Router, jsPDF.
- Backend: Node 22, Express 5, PostgreSQL, JWT, Zod.
- Docker Compose para la base de datos y la API.

## Deploy (Vercel + Render + Neon)

Pensado para dejar la app disponible para su corrección, con planes gratuitos y solo datos ficticios.

| Parte | Servicio | Qué se despliega |
|---|---|---|
| Base de datos | [Neon](https://neon.com) | PostgreSQL |
| API | [Render](https://render.com) | `backend/` con su `Dockerfile` (`render.yaml`) |
| Frontend | [Vercel](https://vercel.com) | `frontend/` (`vercel.json` redirige todas las rutas a `index.html`) |

1. **Neon:** creá un proyecto y copiá la cadena de conexión (`postgresql://...`). Tiene que terminar en `?sslmode=require`.
2. **Cargar los datos de la demo** desde tu computadora, con la cadena de Neon (crea las tablas, los textos, el diccionario y los usuarios de prueba):

   ```powershell
   cd backend
   npm install
   $env:DATABASE_URL = "postgresql://...?sslmode=require"
   npm run seed:demo
   ```

3. **Render:** *New > Blueprint*, elegí el repositorio (toma `render.yaml`). Cuando lo pida, cargá `DATABASE_URL` (la de Neon) y `CORS_ORIGIN` (por ahora cualquier valor; se corrige en el paso 5). `JWT_SECRET` se genera solo. Al terminar, probá `https://<tu-api>.onrender.com/api/health`: tiene que responder `{"ok":true}`.
4. **Vercel:** *Add New > Project*, elegí el repositorio y en *Root Directory* poné `frontend`. En *Environment Variables* cargá `VITE_API_URL` con `https://<tu-api>.onrender.com/api` y desplegá.
5. **CORS:** en Render, editá `CORS_ORIGIN` con la URL que te dio Vercel (por ejemplo `https://lectur.vercel.app`, sin barra final; se pueden poner varias separadas por coma) y guardá para que se vuelva a desplegar.
6. **Probar:** abrí la URL de Vercel e ingresá con las credenciales de prueba.

Para tener en cuenta:

- El servicio gratuito de Render se duerme a los 15 minutos sin tráfico y tarda alrededor de 1 minuto en despertar. Abrí la app un par de minutos antes de mostrarla.
- Las fechas de la demo se calculan desde el día en que se corre `npm run seed:demo`. Si la corrección es días después, volvé a correrlo (paso 2) para que las rachas y los resultados estén al día.
- Si cambia algo del frontend, hay que volver a desplegar en Vercel; si cambian las variables `VITE_*`, también.

## Pruebas, lint y build

```bash
cd backend
npm install
npm test          # 50 pruebas; levantan un PostgreSQL embebido, no hace falta Docker

cd ../frontend
npm test          # 19 pruebas
npm run lint
npm run build     # build de producción
```

## Correr el backend sin Docker

Necesitás un PostgreSQL local con una base `lectur` y usuario `lectur` (clave `lectur`), o ajustar `DATABASE_URL`.

```bash
cd backend
cp .env.example .env
npm install
npm run seed:demo        # migraciones, textos, diccionario y datos de la demo
npm run dev
```

Variables de entorno (`backend/.env.example`): `PORT`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN` y `DICCIONARIO_EXTERNO` (`false` desactiva la consulta a la RAE). En producción hay que cambiar `JWT_SECRET`.

## Estructura

```
backend/
  migrations/     # esquema de la base (001 a 011)
  src/routes/     # auth, textos, cursos, docente, alumno, práctica, alertas, diccionario
  src/seed*.js    # textos, diccionario y datos de la demo
  test/           # pruebas de la API
frontend/
  src/pages/      # pantallas de docente y de alumno
  src/lib/        # api, semáforo, informe PDF, racha
```

La documentación de la API (endpoints, racha, alertas, habilidades y protección de datos de menores) está en [backend/README.md](backend/README.md).

## Limitaciones conocidas

- La aceptación de términos se exige en la interfaz; la API no la bloquea.
- La RAE se consulta con una librería no oficial; el resultado se guarda en la base.
- No hay asignación automática de nivel: el docente elige qué lee cada alumno.
- Falta, fuera del código, la inscripción de la base ante la DNPDP y el consentimiento de las familias gestionado por la escuela.
