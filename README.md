# Consultorio: gestión de citas e historias clínicas

Prototipo funcional para un consultorio odontológico: agenda de citas sin cruces, historia clínica que no se altera,
bitácora de accesos, recordatorios por correo y copias de seguridad. Proyecto de la actividad 5 (implementación y manual técnico).

- **Aplicación desplegada:** https://consultorio-ochre.vercel.app
- **API (estado):** https://consultorio-dmy3.onrender.com/api/salud

> El plan gratuito de Render duerme el servidor: el primer acceso puede tardar cerca de un minuto.
> La base gratuita de Render caduca a los 30 días de creada.

## Cuentas de prueba (datos ficticios)

| Perfil | Correo | Contraseña |
| --- | --- | --- |
| Profesional | profesional@consultorio.test | Profesional123 |
| Auxiliar | auxiliar@consultorio.test | Auxiliar123 |

## Tecnologías

JavaScript con clases sobre Node.js 18 o superior · Express 4 · PostgreSQL 14 o superior (`pg`) · bcryptjs y jsonwebtoken ·
node-cron · nodemailer · React 18 con Vite 5. Pruebas con el ejecutor de Node (`node --test`).

## Cómo ejecutarlo en local

1. Crear las bases en `psql`:
   ```sql
   CREATE USER citas WITH PASSWORD 'citas123';
   CREATE DATABASE consultorio OWNER citas;
   CREATE DATABASE consultorio_test OWNER citas;
   ```
2. Backend (`backend/`): copiar `.env.example` como `.env` y ejecutar
   ```
   npm install
   npm run crear-bd   # crea las tablas y los datos de prueba
   npm start          # http://localhost:4000
   ```
3. Frontend (`frontend/`), en otra terminal:
   ```
   npm install
   npm run dev        # http://localhost:5173
   ```
4. Pruebas: `npm test` dentro de `backend/` (32 pruebas) y dentro de `frontend/` (8 pruebas).
5. Copias por consola: `npm run respaldo` crea una copia; `npm run restaurar -- respaldo-XXXX.json` la restaura.

## Estructura

```
backend/
  db/schema.sql          esquema de la base (7 tablas y el trigger de la historia clínica)
  scripts/               crearBD.js y respaldo.js
  src/
    base/                Controlador, Repositorio y Servicio (clases base)
    controladores/       HTTP: un controlador por módulo
    servicios/           casos de uso y transacciones
    repositorios/        el único lugar con SQL
    dominio/             Cita, EntradaHistoria y Paciente: las reglas de negocio
    notificadores/       Notificador, NotificadorCorreo y NotificadorSimulado
    app.js, contenedor.js, db.js, errores.js, index.js, seguridad.js
  test/                  api.test.js (API, 26 pruebas) y cita.test.js (dominio, 6 pruebas)
frontend/
  src/paginas/           Agenda, Pacientes, Historia, Bitácora, Respaldos y Login
  src/utilidades/        sugerirHorario.js
  test/                  sugerirHorario.test.js (8 pruebas)
```

## Despliegue

Backend en Render (variables `DATABASE_URL`, `DATABASE_SSL=true`, `JWT_SECRET`, `FRONTEND_URL`) y frontend en Vercel
(variable `VITE_API_URL` con la dirección del backend). Las tablas y los usuarios de prueba se crean una vez con
`npm run crear-bd` apuntando a la base de Render.
