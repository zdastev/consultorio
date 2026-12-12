const Repositorio = require('../base/Repositorio');
const { Conflicto } = require('../errores');

class PacienteRepositorio extends Repositorio {
  async buscar(texto) {
    const r = await this.pool.query(
      `SELECT id, documento, nombre, telefono, email, fecha_nacimiento, autoriza_datos
       FROM pacientes
       WHERE $1 = '' OR nombre ILIKE '%' || $1 || '%' OR documento LIKE $1 || '%'
       ORDER BY nombre
       LIMIT 100`,
      [texto]
    );
    return r.rows;
  }

  async buscarPorId(id, cliente) {
    const r = await this.ejecutor(cliente).query('SELECT * FROM pacientes WHERE id = $1', [id]);
    return r.rows[0] || null;
  }

  async existe(id, cliente) {
    const r = await this.ejecutor(cliente).query('SELECT 1 FROM pacientes WHERE id = $1', [id]);
    return r.rows.length > 0;
  }

  // recibe un objeto Paciente del dominio
  async insertar(paciente) {
    try {
      const r = await this.pool.query(
        `INSERT INTO pacientes (documento, nombre, telefono, email, fecha_nacimiento, autoriza_datos)
         VALUES ($1, $2, $3, $4, $5, TRUE) RETURNING *`,
        [paciente.documento, paciente.nombre, paciente.telefono, paciente.email, paciente.fechaNacimiento]
      );
      return r.rows[0];
    } catch (e) {
      // 23505 = llave única repetida (documento)
      if (e.code === '23505') throw new Conflicto('Ya existe un paciente con ese documento');
      throw e;
    }
  }

  async actualizar(id, { nombre, telefono, email, fecha_nacimiento }) {
    const r = await this.pool.query(
      `UPDATE pacientes SET nombre = COALESCE($1, nombre), telefono = $2, email = $3,
              fecha_nacimiento = $4
       WHERE id = $5 RETURNING *`,
      [nombre || null, telefono || null, email || null, fecha_nacimiento || null, id]
    );
    return r.rows[0] || null;
  }
}

module.exports = PacienteRepositorio;
