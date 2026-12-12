const Repositorio = require('../base/Repositorio');

class RecordatorioRepositorio extends Repositorio {
  async crear(citaId, enviarEn, cliente) {
    await this.ejecutor(cliente).query('INSERT INTO recordatorios (cita_id, enviar_en) VALUES ($1, $2)', [
      citaId,
      enviarEn,
    ]);
  }

  async cancelarPendientes(citaId, cliente) {
    await this.ejecutor(cliente).query(
      `UPDATE recordatorios SET estado = 'cancelado' WHERE cita_id = $1 AND estado = 'pendiente'`,
      [citaId]
    );
  }

  // los que ya llegaron a su hora y cuya cita sigue activa
  async pendientesListos(limite) {
    const r = await this.pool.query(
      `SELECT r.id, r.intentos, c.fecha_hora, p.nombre, p.email
       FROM recordatorios r
       JOIN citas c ON c.id = r.cita_id
       JOIN pacientes p ON p.id = c.paciente_id
       WHERE r.estado = 'pendiente' AND r.enviar_en <= NOW()
         AND c.estado IN ('programada', 'confirmada', 'reprogramada')
       ORDER BY r.enviar_en
       LIMIT $1`,
      [limite]
    );
    return r.rows;
  }

  async marcarEnviado(id) {
    await this.pool.query(`UPDATE recordatorios SET estado = 'enviado', enviado_en = NOW() WHERE id = $1`, [id]);
  }

  async marcarFallido(id, { intentos = null, error }) {
    await this.pool.query(
      `UPDATE recordatorios SET estado = 'fallido', intentos = COALESCE($2, intentos), error = $3 WHERE id = $1`,
      [id, intentos, error]
    );
  }

  // se deja pendiente y se vuelve a intentar en unos minutos
  async reprogramarIntento(id, { intentos, error, minutos }) {
    await this.pool.query(
      `UPDATE recordatorios
       SET intentos = $2, error = $3, enviar_en = NOW() + make_interval(mins => $4)
       WHERE id = $1`,
      [id, intentos, error, minutos]
    );
  }
}

module.exports = RecordatorioRepositorio;
