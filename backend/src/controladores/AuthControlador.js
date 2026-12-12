const Controlador = require('../base/Controlador');

class AuthControlador extends Controlador {
  constructor(autenticacion) {
    super();
    this.autenticacion = autenticacion;
    this.router.post('/login', this.manejar(this.login));
  }

  async login(req, res) {
    res.json(await this.autenticacion.iniciarSesion(req.body, req.ip));
  }
}

module.exports = AuthControlador;
