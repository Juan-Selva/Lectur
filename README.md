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

El segundo comando crea las tablas, carga los 56 textos con sus preguntas, el diccionario propio y los usuarios de prueba. Para comprobar que la API está levantada, abrí http://localhost:3000/api/health (responde `{"ok":true}`).

Opcional, para una demo con progreso ya cargado (rachas, alumnos en verde, amarillo y rojo, alertas):

```bash
docker compose exec api node src/seed-progreso.js
```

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

Contraseña de todos: `lectur1234`

| Rol | Email | Curso |
|---|---|---|
| Docente (Valentina Gómez) | `docente@lectur.test` | 2.° A y 3.° B |
| Alumno | `mateo@lectur.test` | 2.° A |
| Alumno | `sofia@lectur.test` | 2.° A |
| Alumno | `lucas@lectur.test` | 3.° B |
| Alumno (solo con `seed-progreso.js`) | `renata@lectur.test` | 3.° B |
| Alumno (solo con `seed-progreso.js`) | `joaquin@lectur.test` | 3.° B |
| Alumno (solo con `seed-progreso.js`) | `camila@lectur.test` | 3.° B |

En el primer ingreso de cada usuario aparece la pantalla de términos y privacidad: hay que aceptarla para continuar.

Estas cuentas son solo para desarrollo y demostración.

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
npm run seed:demo        # migraciones, textos, diccionario y usuarios de prueba
npm run seed:progreso    # opcional: datos de progreso para la demo
npm run dev
```

Variables de entorno (`backend/.env.example`): `PORT`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CORS_ORIGIN` y `DICCIONARIO_EXTERNO` (`false` desactiva la consulta a la RAE). En producción hay que cambiar `JWT_SECRET`.

## Estructura

```
backend/
  migrations/     # esquema de la base (001 a 011)
  src/routes/     # auth, textos, cursos, docente, alumno, práctica, alertas, diccionario
  src/seed*.js    # textos, diccionario y usuarios de prueba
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
