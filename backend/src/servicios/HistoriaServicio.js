const Servicio = require('../base/Servicio');
const EntradaHistoria = require('../dominio/EntradaHistoria');
const { NoEncontrado, Conflicto } = require('../errores');

// La historia clínica no se altera: se agregan entradas y se corrigen con otra entrada nueva.
class HistoriaServicio extends Servicio {
  constructor(pool, { historia, pacientes, bitacora }) {
    super(pool);
    this.historia = historia;
    this.pacientes = pacientes;
    this.bitacora = bitacora;
  }

  async obtener(pacienteId, contexto) {
    const p = await this.pacientes.buscarPorId(pacienteId);
    if (!p) throw new NoEncontrado('Paciente no encontrado');

    const entradas = await this.historia.listarPorPaciente(p.id);

    // cada vez que alguien abre una historia queda anotado
    await this.bitacora.registrar(contexto, 'consulta_historia', p.id);
    return {
      paciente: { id: p.id, documento: p.documento, nombre: p.nombre, fecha_nacimiento: p.fecha_nacimiento },
      entradas,
    };
  }

  async crear(pacienteId, { tipo, contenido }, contexto) {
    const nueva = EntradaHistoria.nueva({ pacienteId: Number(pacienteId), tipo, contenido, autorId: contexto.usuarioId });
    if (!(await this.pacientes.existe(pacienteId))) throw new NoEncontrado('Paciente no encontrado');

    const entrada = await this.historia.insertar(nueva);
    await this.bitacora.registrar(contexto, 'crea_entrada_historia', entrada.pacienteId, `entrada ${entrada.id}`);
    return entrada;
  }

  // corregir = crear una entrada nueva que reemplaza a la anterior
  async corregir(entradaId, { contenido }, contexto) {
    EntradaHistoria.limpiarContenido(contenido);

    return this.enTransaccion(async (cliente) => {
      const original = await this.historia.buscarEntrada(entradaId, { cliente, bloquear: true });
      if (!original) throw new NoEncontrado('Entrada no encontrada');

      if (await this.historia.existeCorreccion(original.id, cliente)) {
        throw new Conflicto('Esa entrada ya fue corregida, corrija la versión más reciente');
      }

      const entrada = await this.historia.insertar(original.corregir(contenido, contexto.usuarioId), cliente);
      await this.bitacora.registrar(
        contexto,
        'corrige_entrada_historia',
        original.pacienteId,
        `entrada ${original.id} -> ${entrada.id}`,
        cliente
      );
      return entrada;
    });
  }
}

module.exports = HistoriaServicio;
