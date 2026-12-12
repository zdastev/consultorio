const Repositorio = require('../base/Repositorio');

class UsuarioRepositorio extends Repositorio {
  async buscarPorEmail(email) {
    const r = await this.pool.query('SELECT * FROM usuarios WHERE email = $1', [email]);
    return r.rows[0] || null;
  }
}

module.exports = UsuarioRepositorio;
