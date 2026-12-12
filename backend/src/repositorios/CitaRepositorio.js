const Repositorio = require('../base/Repositorio');
const Cita = require('../dominio/Cita');

class CitaRepositorio extends Repositorio {
  // un solo profesional: un bloqueo único para toda la agenda.
  // Dura hasta que termina la transacción.
  async bloquearAgenda(cliente) {
    await cliente.query('SELECT pg_advisory_xact_lock(1)');
  }

  // ¿hay una cita activa que se solape con este horario? (excluirId sirve al reprogramar)
  async existeCruce(fechaHora, duracion, excluirId = 0, cliente) {
    const r = await this.ejecutor(cliente).query(
      `SELECT id FROM citas
       WHERE estado = ANY($4) AND id <> $3
         AND fecha_hora < $1::timestamptz + make_interval(mins => $2)
         AND fecha_hora + make_interval(mins => duracion_min) > $1::timestamptz
       LIMIT 1`,
      [fechaHora, duracion, excluirId, Cita.ACTIVOS]
    );
    return r.rows.length > 0;
  }

  async buscarPorId(id, { cliente, bloquear = false } = {}) {
    const r = await this.ejecutor(cliente).query(`SELECT * FROM citas WHERE id = $1${bloquear ? ' FOR UPDATE' : ''}`, [
      id,
    ]);
    return r.rows[0] ? new Cita(r.rows[0]) : null;
  }

  // recibe una Cita nueva y devuelve la que quedó guardada (con su id)
  async insertar(cita, cliente) {
    const r = await this.ejecutor(cliente).query(
      `INSERT INTO citas (paciente_id, fecha_hora, duracion_min, motivo, creado_por)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [cita.pacienteId, cita.fechaHora, cita.duracionMin, cita.motivo, cita.creadoPor]
    );
    return new Cita(r.rows[0]);
  }

  async guardar(cita, cliente) {
    await this.ejecutor(cliente).query('UPDATE citas SET estado = $1, fecha_hora = $2 WHERE id = $3', [
      cita.estado,
      cita.fechaHora,
      cita.id,
    ]);
  }

  // una fila en citas_historial por cada cambio (o nota)
  async registrarCambio(citaId, cambio, usuarioId, cliente) {
    await this.ejecutor(cliente).query(
      `INSERT INTO citas_historial (cita_id, estado_anterior, estado_nuevo, fecha_anterior, fecha_nueva, nota, usuario_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        citaId,
        cambio.estadoAnterior || null,
        cambio.estadoNuevo,
        cambio.fechaAnterior || null,
        cambio.fechaNueva || null,
        cambio.nota || null,
        usuarioId,
      ]
    );
  }

  async listar(desde, hasta) {
    const r = await this.pool.query(
      `SELECT c.id, c.fecha_hora, c.duracion_min, c.estado, c.motivo,
              p.id AS paciente_id, p.nombre AS paciente, p.telefono,
              (SELECT estado FROM recordatorios WHERE cita_id = c.id ORDER BY id DESC LIMIT 1) AS recordatorio
       FROM citas c JOIN pacientes p ON p.id = c.paciente_id
       WHERE c.fecha_hora >= $1 AND c.fecha_hora < $2
       ORDER BY c.fecha_hora`,
      [desde, hasta]
    );
    return r.rows;
  }

  async historial(citaId) {
    const r = await this.pool.query(
      `SELECT h.*, u.nombre AS usuario
       FROM citas_historial h LEFT JOIN usuarios u ON u.id = h.usuario_id
       WHERE h.cita_id = $1 ORDER BY h.id`,
      [citaId]
    );
    return r.rows;
  }
}

module.exports = CitaRepositorio;
