const Controlador = require('../base/Controlador');

class RespaldosControlador extends Controlador {
  constructor(respaldos, bitacora, seguridad) {
    super();
    this.respaldos = respaldos;
    this.bitacora = bitacora;
    this.router.use(seguridad.soloRol('profesional'));
    this.router.get('/', this.manejar(this.listar));
    this.router.post('/', this.manejar(this.crear));
    this.router.post('/:nombre/restaurar', this.manejar(this.restaurar));
  }

  async listar(req, res) {
    res.json(this.respaldos.listar());
  }

  async crear(req, res) {
    const r = await this.respaldos.crear();
    await this.bitacora.registrar(this.contexto(req), 'crea_respaldo', null, r.nombre);
    res.status(201).json(r);
  }

  async restaurar(req, res) {
    const r = await this.respaldos.restaurar(req.params.nombre);
    // la bitácora quedó con lo que traía el respaldo, anotamos la restauración al final
    await this.bitacora.registrar(this.contexto(req), 'restaura_respaldo', null, r.nombre);
    res.json(r);
  }
}

module.exports = RespaldosControlador;
