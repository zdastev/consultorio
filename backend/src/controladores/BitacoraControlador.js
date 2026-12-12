const Controlador = require('../base/Controlador');

class BitacoraControlador extends Controlador {
  constructor(bitacora, seguridad) {
    super();
    this.bitacora = bitacora;
    this.router.use(seguridad.soloRol('profesional'));
    this.router.get('/', this.manejar(this.listar));
  }

  async listar(req, res) {
    res.json(await this.bitacora.listar({ pacienteId: req.query.paciente_id, limite: req.query.limite }));
  }
}

module.exports = BitacoraControlador;
