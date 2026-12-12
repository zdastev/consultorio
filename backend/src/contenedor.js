const path = require('path');
const CitaRepositorio = require('./repositorios/CitaRepositorio');
const PacienteRepositorio = require('./repositorios/PacienteRepositorio');
const HistoriaRepositorio = require('./repositorios/HistoriaRepositorio');
const RecordatorioRepositorio = require('./repositorios/RecordatorioRepositorio');
const UsuarioRepositorio = require('./repositorios/UsuarioRepositorio');
const BitacoraRepositorio = require('./repositorios/BitacoraRepositorio');
const NotificadorCorreo = require('./notificadores/NotificadorCorreo');
const NotificadorSimulado = require('./notificadores/NotificadorSimulado');
const BitacoraServicio = require('./servicios/BitacoraServicio');
const AutenticacionServicio = require('./servicios/AutenticacionServicio');
const RecordatorioServicio = require('./servicios/RecordatorioServicio');
const AgendaServicio = require('./servicios/AgendaServicio');
const PacienteServicio = require('./servicios/PacienteServicio');
const HistoriaServicio = require('./servicios/HistoriaServicio');
const RespaldoServicio = require('./servicios/RespaldoServicio');
const Seguridad = require('./seguridad');

// El único lugar donde se crean los objetos y se les entregan sus dependencias.
class Contenedor {
  constructor(pool, env) {
    const repositorios = {
      citas: new CitaRepositorio(pool),
      pacientes: new PacienteRepositorio(pool),
      historia: new HistoriaRepositorio(pool),
      recordatorios: new RecordatorioRepositorio(pool),
      usuarios: new UsuarioRepositorio(pool),
      bitacora: new BitacoraRepositorio(pool),
    };

    // con SMTP configurado se envía correo real; sin él, los avisos salen por consola
    const notificador = env.SMTP_HOST
      ? new NotificadorCorreo({
          host: env.SMTP_HOST,
          puerto: env.SMTP_PORT,
          usuario: env.SMTP_USER,
          clave: env.SMTP_PASS,
          remitente: env.SMTP_FROM,
        })
      : new NotificadorSimulado();

    this.bitacora = new BitacoraServicio(repositorios.bitacora);
    this.autenticacion = new AutenticacionServicio({
      usuarios: repositorios.usuarios,
      bitacora: this.bitacora,
      secreto: env.JWT_SECRET || 'solo-para-desarrollo',
    });
    this.seguridad = new Seguridad(this.autenticacion);
    this.recordatorios = new RecordatorioServicio(pool, {
      recordatorios: repositorios.recordatorios,
      notificador,
      horasAntes: Number(env.HORAS_RECORDATORIO || 24),
    });
    this.agenda = new AgendaServicio(pool, {
      citas: repositorios.citas,
      pacientes: repositorios.pacientes,
      recordatorios: this.recordatorios,
      bitacora: this.bitacora,
    });
    this.pacientes = new PacienteServicio({ pacientes: repositorios.pacientes, bitacora: this.bitacora });
    this.historia = new HistoriaServicio(pool, {
      historia: repositorios.historia,
      pacientes: repositorios.pacientes,
      bitacora: this.bitacora,
    });
    this.respaldos = new RespaldoServicio(pool, {
      carpeta: env.RESPALDOS_DIR || path.join(__dirname, '..', 'backups'),
    });
  }
}

module.exports = Contenedor;
