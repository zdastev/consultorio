const {
ErrorDeValidacion,
Conflicto,
TransicionInvalida,
CitaNoHaComenzado,
ConfirmacionRequerida,
} = require('../errores');

// Una cita y todas las reglas que la gobiernan. Su estado es privado: la única manera
// de cambiarlo es con los métodos de abajo, que validan antes de tocar nada.
// Los métodos que cambian algo devuelven un "cambio" (qué pasó y con qué datos)
// para que el servicio lo guarde en citas_historial.
class Cita {
static ESTADOS = ['programada', 'confirmada', 'reprogramada', 'cancelada', 'atendida', 'no_asistio'];
static ACTIVOS = ['programada', 'confirmada', 'reprogramada'];
static DEFINITIVOS = ['cancelada', 'atendida', 'no_asistio'];

// marcar que se atendió o que faltó solo tiene sentido si la cita ya empezó
static EXIGEN_CITA_INICIADA = ['atendida', 'no_asistio'];

// a qué estados se puede pasar desde cada uno
// ('reprogramada' no está porque eso se hace con su propio método)
static TRANSICIONES = Object.freeze({
programada: ['confirmada', 'cancelada', 'atendida', 'no_asistio'],
reprogramada: ['confirmada', 'cancelada', 'atendida', 'no_asistio'],
confirmada: ['cancelada', 'atendida', 'no_asistio'],
cancelada: [],
atendida: [],
no_asistio: [],
});
static DURACION_MIN = 10;
static DURACION_MAX = 240;
static LARGO_MAX_TEXTO = 200;

#fila;

// recibe una fila tal como sale de la tabla citas
constructor(fila) {
this.#fila = { ...fila };
}

get id() {
return this.#fila.id;
}

get pacienteId() {
return this.#fila.paciente_id;
}

get fechaHora() {
return this.#fila.fecha_hora;
}

get duracionMin() {
return this.#fila.duracion_min;
}

get estado() {
return this.#fila.estado;
}

get motivo() {
return this.#fila.motivo;
}

get creadoPor() {
return this.#fila.creado_por;
}

get activa() {
return Cita.ACTIVOS.includes(this.estado);
}

haComenzado(ahora = new Date()) {
return new Date(this.fechaHora) <= ahora;
}

// ---------- creación y validaciones de entrada ----------
static interpretarFecha(texto) {
const fecha = new Date(texto);

return texto && !isNaN(fecha.getTime()) ? fecha : null;
}

static fechaFutura(texto, ahora = new Date()) {
const fecha = Cita.interpretarFecha(texto);

if (!fecha || fecha <= ahora) throw new ErrorDeValidacion('Escriba una fecha futura válida');
return fecha;
}

static validarEstado(estado) {
if (!Cita.ESTADOS.includes(estado)) throw new ErrorDeValidacion('Estado no válido');
}

// devuelve la nota limpia, o null si vino vacía
static normalizarNota(nota) {
const limpia = typeof nota === 'string' ? nota.trim() : '';
if (limpia.length > Cita.LARGO_MAX_TEXTO) {
throw new ErrorDeValidacion(`La nota no puede pasar de ${Cita.LARGO_MAX_TEXTO} caracteres`);
}

return limpia || null;
}

static programar({ pacienteId, fechaHora, duracionMin, motivo, creadoPor }, ahora = new Date()) {
const fecha = Cita.interpretarFecha(fechaHora);

if (!pacienteId || !fecha) {
throw new ErrorDeValidacion('Falta el paciente o la fecha de la cita no es válida');
}

if (fecha <= ahora) throw new ErrorDeValidacion('No se puede agendar una cita en el pasado');
const duracion = Number(duracionMin || 30);

if (!Number.isInteger(duracion) || duracion < Cita.DURACION_MIN || duracion > Cita.DURACION_MAX) {
throw new ErrorDeValidacion(
`La duración debe estar entre ${Cita.DURACION_MIN} y ${Cita.DURACION_MAX} minutos`
);
}

if (motivo && motivo.length > Cita.LARGO_MAX_TEXTO) {
throw new ErrorDeValidacion(`El motivo no puede pasar de ${Cita.LARGO_MAX_TEXTO} caracteres`);
}

return new Cita({
paciente_id: pacienteId,
fecha_hora: fecha,
duracion_min: duracion,
estado: 'programada',
motivo: motivo || null,
creado_por: creadoPor,
});
}

// ---------- comportamiento ----------
// Confirmar, cancelar, marcar atendida o marcar que no asistió.
// Las reglas se revisan en este orden: transición válida, cita ya iniciada
// (solo atendida / no asistió) y confirmación explícita (estados definitivos).
cambiarEstado(nuevo, { ahora = new Date(), confirmado = false, nota } = {}) {
if (!Cita.TRANSICIONES[this.estado].includes(nuevo)) {
throw new TransicionInvalida(this.estado, nuevo);
}

if (Cita.EXIGEN_CITA_INICIADA.includes(nuevo) && !this.haComenzado(ahora)) {
throw new CitaNoHaComenzado();
}

if (Cita.DEFINITIVOS.includes(nuevo) && confirmado !== true) {
throw new ConfirmacionRequerida();
}

return this.#aplicar(nuevo, this.fechaHora, Cita.normalizarNota(nota));
}

validarReprogramable() {
if (!this.activa) throw new Conflicto(`No se puede reprogramar una cita ${this.estado}`);
}

reprogramar(nuevaFecha, { ahora = new Date(), nota } = {}) {
this.validarReprogramable();
if (!(nuevaFecha instanceof Date) || nuevaFecha <= ahora) {
throw new ErrorDeValidacion('Escriba una fecha futura válida');
}

return this.#aplicar('reprogramada', nuevaFecha, Cita.normalizarNota(nota));
}

// Nota que queda visible en el historial de la cita sin cambiar su estado.
// Es la forma de corregir algo en una cita que ya está en un estado definitivo.
agregarNota(nota) {
const limpia = Cita.normalizarNota(nota);

if (!limpia) throw new ErrorDeValidacion('Escriba la nota');
return {
estadoAnterior: this.estado,
estadoNuevo: this.estado,
fechaAnterior: this.fechaHora,
fechaNueva: this.fechaHora,
nota: limpia,
};

}

#aplicar(estadoNuevo, fechaNueva, nota) {
const cambio = {
estadoAnterior: this.estado,
estadoNuevo,
fechaAnterior: this.fechaHora,
fechaNueva,
nota,
};

this.#fila.estado = estadoNuevo;
this.#fila.fecha_hora = fechaNueva;
return cambio;
}

// lo que se envía al frontend: la misma forma que tiene la fila en la base
toJSON() {
return { ...this.#fila };
}

}

module.exports = Cita;
