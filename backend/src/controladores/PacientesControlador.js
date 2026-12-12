const Controlador = require('../base/Controlador');

class PacientesControlador extends Controlador {
  constructor(pacientes) {
    super();
    this.pacientes = pacientes;
    this.router.get('/', this.manejar(this.listar));
    this.router.get('/:id', this.manejar(this.obtener));
    this.router.post('/', this.manejar(this.crear));
    this.router.put('/:id', this.manejar(this.actualizar));
  }

  async listar(req, res) {
    res.json(await this.pacientes.listar(req.query.q));
  }

  async obtener(req, res) {
    res.json(await this.pacientes.obtener(req.params.id));
  }

  async crear(req, res) {
    res.status(201).json(await this.pacientes.crear(req.body, this.contexto(req)));
  }

  async actualizar(req, res) {
    res.json(await this.pacientes.actualizar(req.params.id, req.body, this.contexto(req)));
  }
}

module.exports = PacientesControlador;
