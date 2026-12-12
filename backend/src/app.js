const express = require('express');
const cors = require('cors');
const { ErrorDeNegocio } = require('./errores');
const AuthControlador = require('./controladores/AuthControlador');
const PacientesControlador = require('./controladores/PacientesControlador');
const CitasControlador = require('./controladores/CitasControlador');
const HistoriaControlador = require('./controladores/HistoriaControlador');
const BitacoraControlador = require('./controladores/BitacoraControlador');
const RespaldosControlador = require('./controladores/RespaldosControlador');

// Arma la aplicación Express con los servicios que trae el contenedor.
function crearApp(contenedor) {
  const { seguridad } = contenedor;
  const app = express();

  app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
  app.use(express.json());

  app.get('/api/salud', (req, res) => res.json({ ok: true }));

  app.use('/api/auth', new AuthControlador(contenedor.autenticacion).router);

  // todo lo que sigue necesita sesión
  app.use('/api', seguridad.requiereLogin);
  app.use('/api/pacientes', new PacientesControlador(contenedor.pacientes).router);
  app.use('/api/citas', new CitasControlador(contenedor.agenda, seguridad).router);
  app.use('/api/historia', new HistoriaControlador(contenedor.historia, seguridad).router);
  app.use('/api/bitacora', new BitacoraControlador(contenedor.bitacora, seguridad).router);
  app.use('/api/respaldos', new RespaldosControlador(contenedor.respaldos, contenedor.bitacora, seguridad).router);

  // los errores de negocio traen su propio código HTTP; cualquier otro es un fallo inesperado
  app.use((err, req, res, next) => {
    if (err instanceof ErrorDeNegocio) {
      return res.status(err.estado).json({ error: err.message });
    }
    console.error(err);
    res.status(500).json({ error: 'Error interno del servidor' });
  });

  return app;
}

module.exports = crearApp;
