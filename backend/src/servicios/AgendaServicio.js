const Servicio = require('../base/Servicio');
const Cita = require('../dominio/Cita');
const { NoEncontrado, CruceDeHorario } = require('../errores');

// Coordina los casos de uso de la agenda. Las reglas de la cita viven en Cita;
// aquí solo se abre la transacción, se guarda el resultado y se anotan historial,
// recordatorio y bitácora.
class AgendaServicio extends Servicio {
  constructor(pool, { citas, pacientes, recordatorios, bitacora, reloj = () => new Date() }) {
    super(pool);
    this.citas = citas;
    this.pacientes = pacientes;
    this.recordatorios = recordatorios;
    this.bitacora = bitacora;
    this.reloj = reloj;
  }

  listar({ desde, hasta } = {}) {
    // por defecto muestra desde hoy hasta dentro de 30 días
    const hoy = this.reloj();
    hoy.setHours(0, 0, 0, 0);
    const inicio = Cita.interpretarFecha(desde) || hoy;
    const fin = Cita.interpretarFecha(hasta) || new Date(inicio.getTime() + 30 * 24 * 3600 * 1000);
    return this.citas.listar(inicio, fin);
  }

  async crear({ paciente_id, fecha_hora, duracion_min, motivo }, contexto) {
    const nueva = Cita.programar(
      { pacienteId: paciente_id, fechaHora: fecha_hora, duracionMin: duracion_min, motivo, creadoPor: contexto.usuarioId },
      this.reloj()
    );

    return this.enTransaccion(async (cliente) => {
      // si dos personas piden el mismo hueco a la vez, la segunda espera aquí
      // y cuando entra vuelve a revisar y ya lo encuentra ocupado
      await this.citas.bloquearAgenda(cliente);

      if (!(await this.pacientes.existe(nueva.pacienteId, cliente))) {
        throw new NoEncontrado('Paciente no encontrado');
      }

      if (await this.citas.existeCruce(nueva.fechaHora, nueva.duracionMin, 0, cliente)) {
        throw new CruceDeHorario();
      }

      const cita = await this.citas.insertar(nueva, cliente);
      await this.citas.registrarCambio(
        cita.id,
        { estadoNuevo: 'programada', fechaNueva: cita.fechaHora },
        contexto.usuarioId,
        cliente
      );
      await this.recordatorios.programar(cita.id, cita.fechaHora, cliente);
      await this.bitacora.registrar(contexto, 'crea_cita', cita.pacienteId, `cita ${cita.id}`, cliente);
      return cita;
    });
  }

  // confirmar, cancelar, marcar atendida o marcar que no asistió
  async cambiarEstado(id, { estado, nota, confirmado }, contexto) {
    Cita.validarEstado(estado);

    return this.enTransaccion(async (cliente) => {
      const cita = await this.citas.buscarPorId(id, { cliente, bloquear: true });
      if (!cita) throw new NoEncontrado('Cita no encontrada');

      const cambio = cita.cambiarEstado(estado, { ahora: this.reloj(), confirmado, nota });

      await this.citas.guardar(cita, cliente);
      await this.citas.registrarCambio(cita.id, cambio, contexto.usuarioId, cliente);
      // si ya no va a pasar, el recordatorio sobra
      if (!cita.activa) await this.recordatorios.cancelarPendientes(cita.id, cliente);
      await this.bitacora.registrar(
        contexto,
        'estado_cita',
        cita.pacienteId,
        `cita ${cita.id}: ${cambio.estadoAnterior} -> ${estado}`,
        cliente
      );
      return { id: cita.id, estado: cita.estado };
    });
  }

  async reprogramar(id, { fecha_hora, nota }, contexto) {
    const fecha = Cita.fechaFutura(fecha_hora, this.reloj());

    return this.enTransaccion(async (cliente) => {
      await this.citas.bloquearAgenda(cliente);

      const cita = await this.citas.buscarPorId(id, { cliente, bloquear: true });
      if (!cita) throw new NoEncontrado('Cita no encontrada');
      cita.validarReprogramable();

      // la propia cita no cuenta como cruce
      if (await this.citas.existeCruce(fecha, cita.duracionMin, cita.id, cliente)) {
        throw new CruceDeHorario();
      }

      const cambio = cita.reprogramar(fecha, { ahora: this.reloj(), nota });

      await this.citas.guardar(cita, cliente);
      await this.citas.registrarCambio(cita.id, cambio, contexto.usuarioId, cliente);
      // el recordatorio viejo ya no sirve, se crea uno con la fecha nueva
      await this.recordatorios.cancelarPendientes(cita.id, cliente);
      await this.recordatorios.programar(cita.id, cita.fechaHora, cliente);
      await this.bitacora.registrar(contexto, 'reprograma_cita', cita.pacienteId, `cita ${cita.id}`, cliente);
      return { id: cita.id, estado: cita.estado, fecha_hora: cita.fechaHora };
    });
  }

  // nota correctiva: queda en el historial de la cita, sin cambiar su estado
  async agregarNota(id, { nota }, contexto) {
    return this.enTransaccion(async (cliente) => {
      const cita = await this.citas.buscarPorId(id, { cliente, bloquear: true });
      if (!cita) throw new NoEncontrado('Cita no encontrada');

      const cambio = cita.agregarNota(nota);

      await this.citas.registrarCambio(cita.id, cambio, contexto.usuarioId, cliente);
      await this.bitacora.registrar(contexto, 'nota_cita', cita.pacienteId, `cita ${cita.id}`, cliente);
      return { id: cita.id, estado: cita.estado, nota: cambio.nota };
    });
  }

  historial(id) {
    return this.citas.historial(id);
  }
}

module.exports = AgendaServicio;
