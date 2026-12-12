const Controlador = require('../base/Controlador');

class HistoriaControlador extends Controlador {
  constructor(historia, seguridad) {
    super();
    this.historia = historia;
    // la historia clínica solo la ve y la escribe el profesional
    this.router.use(seguridad.soloRol('profesional'));
    this.router.get('/:pacienteId', this.manejar(this.obtener));
    this.router.post('/:pacienteId', this.manejar(this.crear));
    this.router.post('/entradas/:id/corregir', this.manejar(this.corregir));
  }

  async obtener(req, res) {
    res.json(await this.historia.obtener(req.params.pacienteId, this.contexto(req)));
  }

  async crear(req, res) {
    res.status(201).json(await this.historia.crear(req.params.pacienteId, req.body, this.contexto(req)));
  }

  async corregir(req, res) {
    res.status(201).json(await this.historia.corregir(req.params.id, req.body, this.contexto(req)));
  }
}

module.exports = HistoriaControlador;
