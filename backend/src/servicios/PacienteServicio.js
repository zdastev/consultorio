const Paciente = require('../dominio/Paciente');
const { NoEncontrado } = require('../errores');

class PacienteServicio {
  constructor({ pacientes, bitacora }) {
    this.pacientes = pacientes;
    this.bitacora = bitacora;
  }

  listar(texto) {
    return this.pacientes.buscar((texto || '').trim());
  }

  async obtener(id) {
    const paciente = await this.pacientes.buscarPorId(id);
    if (!paciente) throw new NoEncontrado('Paciente no encontrado');
    return paciente;
  }

  async crear(datos, contexto) {
    // la regla de la autorización de datos vive en Paciente.registrar
    const paciente = Paciente.registrar(datos);
    const guardado = await this.pacientes.insertar(paciente);
    await this.bitacora.registrar(contexto, 'crea_paciente', guardado.id);
    return guardado;
  }

  async actualizar(id, datos, contexto) {
    const paciente = await this.pacientes.actualizar(id, datos);
    if (!paciente) throw new NoEncontrado('Paciente no encontrado');
    await this.bitacora.registrar(contexto, 'edita_paciente', paciente.id);
    return paciente;
  }
}

module.exports = PacienteServicio;
