// Deja anotado quién hizo qué. `contexto` trae el usuario y la IP (ver Controlador.contexto).
// Acepta un cliente para poder anotar dentro de la misma transacción que la acción.
class BitacoraServicio {
  constructor(bitacoraRepositorio) {
    this.repositorio = bitacoraRepositorio;
  }

  async registrar(contexto, accion, pacienteId = null, detalle = null, cliente) {
    await this.repositorio.insertar(
      { usuarioId: contexto.usuarioId, accion, pacienteId, detalle, ip: contexto.ip },
      cliente
    );
  }

  listar({ pacienteId, limite }) {
    return this.repositorio.listar({
      pacienteId: pacienteId || null,
      limite: Math.min(Number(limite) || 100, 500),
    });
  }
}

module.exports = BitacoraServicio;
