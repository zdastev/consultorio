const cron = require('node-cron');
const Servicio = require('../base/Servicio');

// Programa y envía los recordatorios. No sabe por qué canal sale el aviso:
// llama a notificador.enviar() y funciona igual con cualquier subclase de Notificador.
class RecordatorioServicio extends Servicio {
  constructor(pool, { recordatorios, notificador, horasAntes = 24, maxIntentos = 3, minutosEntreIntentos = 5 }) {
    super(pool);
    this.recordatorios = recordatorios;
    this.notificador = notificador;
    this.horasAntes = horasAntes;
    this.maxIntentos = maxIntentos;
    this.minutosEntreIntentos = minutosEntreIntentos;
  }

  // crea el recordatorio de una cita; si queda muy cerca, sale de una vez
  async programar(citaId, fechaHora, cliente) {
    const cita = new Date(fechaHora);
    if (cita <= new Date()) return;

    let cuando = new Date(cita.getTime() - this.horasAntes * 60 * 60 * 1000);
    if (cuando < new Date()) cuando = new Date();

    await this.recordatorios.crear(citaId, cuando, cliente);
  }

  cancelarPendientes(citaId, cliente) {
    return this.recordatorios.cancelarPendientes(citaId, cliente);
  }

  // Lo que corre cada minuto: envía los pendientes cuya hora ya llegó.
  async enviarPendientes() {
    const pendientes = await this.recordatorios.pendientesListos(20);

    for (const r of pendientes) {
      if (!r.email) {
        await this.recordatorios.marcarFallido(r.id, { error: 'El paciente no tiene correo' });
        continue;
      }

      const fecha = new Date(r.fecha_hora).toLocaleString('es-CO', {
        timeZone: 'America/Bogota',
        dateStyle: 'full',
        timeStyle: 'short',
      });

      try {
        await this.notificador.enviar({
          para: r.email,
          asunto: 'Recordatorio de su cita',
          texto: `Hola ${r.nombre}, le recordamos que tiene una cita el ${fecha}. Si no puede asistir, por favor avísenos con tiempo.`,
        });
        await this.recordatorios.marcarEnviado(r.id);
      } catch (e) {
        const intentos = r.intentos + 1;
        const error = String(e.message).slice(0, 250);
        if (intentos >= this.maxIntentos) {
          await this.recordatorios.marcarFallido(r.id, { intentos, error });
        } else {
          await this.recordatorios.reprogramarIntento(r.id, { intentos, error, minutos: this.minutosEntreIntentos });
        }
      }
    }
  }

  iniciar() {
    cron.schedule('* * * * *', () => {
      this.enviarPendientes().catch((e) => console.error('Error enviando recordatorios:', e.message));
    });
  }
}

module.exports = RecordatorioServicio;
