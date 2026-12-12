const express = require('express');

// Clase base de los controladores: cada uno arma su propio router de Express.
class Controlador {
constructor() {
this.router = express.Router();
}

// Express 4 no atrapa los errores de funciones async, así que los pasamos a next().
manejar(accion) {
return (req, res, next) => Promise.resolve(accion.call(this, req, res)).catch(next);
}

// Lo único de la petición que necesitan los servicios (quién y desde dónde).
contexto(req) {
return { usuarioId: req.usuario ? req.usuario.id : null, ip: req.ip };
}

}

module.exports = Controlador;
