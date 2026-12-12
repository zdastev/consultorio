const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { ErrorDeNegocio, ErrorDeValidacion } = require('../errores');

// Inicio de sesión (bcrypt) y manejo del token de 8 horas.
class AutenticacionServicio {
  constructor({ usuarios, bitacora, secreto }) {
    this.usuarios = usuarios;
    this.bitacora = bitacora;
    this.secreto = secreto;
  }

  async iniciarSesion({ email, password }, ip) {
    if (!email || !password) throw new ErrorDeValidacion('Escriba el correo y la contraseña');

    const usuario = await this.usuarios.buscarPorEmail(email.trim().toLowerCase());
    const claveCorrecta = usuario && (await bcrypt.compare(password, usuario.password_hash));

    if (!claveCorrecta) {
      await this.bitacora.registrar({ usuarioId: null, ip }, 'login_fallido', null, `correo: ${email}`.slice(0, 250));
      throw new ErrorDeNegocio('Correo o contraseña incorrectos', 401);
    }

    await this.bitacora.registrar({ usuarioId: usuario.id, ip }, 'login');

    return {
      token: this.crearToken(usuario),
      usuario: { id: usuario.id, nombre: usuario.nombre, rol: usuario.rol },
    };
  }

  crearToken(usuario) {
    return jwt.sign({ id: usuario.id, nombre: usuario.nombre, rol: usuario.rol }, this.secreto, { expiresIn: '8h' });
  }

  // lanza un error si el token no es válido o ya venció
  verificarToken(token) {
    return jwt.verify(token, this.secreto);
  }
}

module.exports = AutenticacionServicio;
