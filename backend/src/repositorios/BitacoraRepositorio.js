const Repositorio = require('../base/Repositorio');

class BitacoraRepositorio extends Repositorio {
  async insertar({ usuarioId, accion, pacienteId, detalle, ip }, cliente) {
    await this.ejecutor(cliente).query(
      `INSERT INTO bitacora (usuario_id, accion, paciente_id, detalle, ip)
       VALUES ($1, $2, $3, $4, $5)`,
      [usuarioId, accion, pacienteId, detalle, ip]
    );
  }

  async listar({ pacienteId, limite }) {
    const r = await this.pool.query(
      `SELECT b.id, b.accion, b.detalle, b.ip, b.creado_en, b.paciente_id,
              u.nombre AS usuario, p.nombre AS paciente
       FROM bitacora b
       LEFT JOIN usuarios u ON u.id = b.usuario_id
       LEFT JOIN pacientes p ON p.id = b.paciente_id
       WHERE ($1::int IS NULL OR b.paciente_id = $1)
       ORDER BY b.id DESC
       LIMIT $2`,
      [pacienteId, limite]
    );
    return r.rows;
  }
}

module.exports = BitacoraRepositorio;
