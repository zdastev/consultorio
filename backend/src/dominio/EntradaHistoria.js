const { ErrorDeValidacion } = require('../errores');

// Una entrada de la historia clínica. No tiene ningún método que la modifique:
// corregirla significa crear otra entrada que apunta a esta con reemplaza_a.
class EntradaHistoria {
static TIPOS = ['motivo', 'antecedente', 'evolucion', 'orden'];

#fila;

constructor(fila) {
this.#fila = { ...fila };
}

get id() {
return this.#fila.id;
}

get pacienteId() {
return this.#fila.paciente_id;
}

get tipo() {
return this.#fila.tipo;
}

get contenido() {
return this.#fila.contenido;
}

get autorId() {
return this.#fila.autor_id;
}

get reemplazaA() {
return this.#fila.reemplaza_a || null;
}

static limpiarContenido(contenido) {
if (!contenido || !String(contenido).trim()) {
throw new ErrorDeValidacion('El contenido no puede estar vacío');
}

return String(contenido).trim();
}

static nueva({ pacienteId, tipo, contenido, autorId }) {
if (!EntradaHistoria.TIPOS.includes(tipo)) throw new ErrorDeValidacion('Tipo de entrada no válido');
return new EntradaHistoria({
paciente_id: pacienteId,
tipo,
contenido: EntradaHistoria.limpiarContenido(contenido),
autor_id: autorId,
});
}

// devuelve la entrada nueva; la original no se toca
corregir(contenido, autorId) {
return new EntradaHistoria({
paciente_id: this.pacienteId,
tipo: this.tipo,
contenido: EntradaHistoria.limpiarContenido(contenido),
autor_id: autorId,
reemplaza_a: this.id,
});
}

toJSON() {
return { ...this.#fila };
}

}

module.exports = EntradaHistoria;
