const Controlador = require('../base/Controlador');

class CitasControlador extends Controlador {
  constructor(agenda, seguridad) {
    super();
    this.agenda = agenda;
    this.router.get('/', this.manejar(this.listar));
    this.router.post('/', this.manejar(this.crear));
    this.router.patch('/:id/estado', this.manejar(this.cambiarEstado));
    this.router.patch('/:id/reprogramar', this.manejar(this.reprogramar));
    this.router.get('/:id/historial', this.manejar(this.historial));
    // las notas correctivas solo las agrega el profesional
    this.router.post('/:id/notas', seguridad.soloRol('profesional'), this.manejar(this.agregarNota));
  }

  async listar(req, res) {
    res.json(await this.agenda.listar(req.query));
  }

  async crear(req, res) {
    res.status(201).json(await this.agenda.crear(req.body, this.contexto(req)));
  }

  async cambiarEstado(req, res) {
    res.json(await this.agenda.cambiarEstado(req.params.id, req.body, this.contexto(req)));
  }

  async reprogramar(req, res) {
    res.json(await this.agenda.reprogramar(req.params.id, req.body, this.contexto(req)));
  }

  async agregarNota(req, res) {
    res.status(201).json(await this.agenda.agregarNota(req.params.id, req.body, this.contexto(req)));
  }

  async historial(req, res) {
    res.json(await this.agenda.historial(req.params.id));
  }
}

module.exports = CitasControlador;
