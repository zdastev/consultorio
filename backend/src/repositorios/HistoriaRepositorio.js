const Repositorio = require('../base/Repositorio');
const EntradaHistoria = require('../dominio/EntradaHistoria');

class HistoriaRepositorio extends Repositorio {
  // entradas de un paciente, con el autor y si es la versión vigente
  async listarPorPaciente(pacienteId) {
    const r = await this.pool.query(
      `SELECT h.id, h.tipo, h.contenido, h.reemplaza_a, h.creado_en, u.nombre AS autor,
              NOT EXISTS (SELECT 1 FROM historia_entradas x WHERE x.reemplaza_a = h.id) AS vigente
       FROM historia_entradas h JOIN usuarios u ON u.id = h.autor_id
       WHERE h.paciente_id = $1
       ORDER BY h.creado_en, h.id`,
      [pacienteId]
    );
    return r.rows;
  }

  async buscarEntrada(id, { cliente, bloquear = false } = {}) {
    const r = await this.ejecutor(cliente).query(
      `SELECT * FROM historia_entradas WHERE id = $1${bloquear ? ' FOR UPDATE' : ''}`,
      [id]
    );
    return r.rows[0] ? new EntradaHistoria(r.rows[0]) : null;
  }

  async existeCorreccion(entradaId, cliente) {
    const r = await this.ejecutor(cliente).query('SELECT 1 FROM historia_entradas WHERE reemplaza_a = $1', [entradaId]);
    return r.rows.length > 0;
  }

  // recibe una EntradaHistoria nueva y devuelve la que quedó guardada
  async insertar(entrada, cliente) {
    const r = await this.ejecutor(cliente).query(
      `INSERT INTO historia_entradas (paciente_id, tipo, contenido, autor_id, reemplaza_a)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [entrada.pacienteId, entrada.tipo, entrada.contenido, entrada.autorId, entrada.reemplazaA]
    );
    return new EntradaHistoria(r.rows[0]);
  }
}

module.exports = HistoriaRepositorio;
