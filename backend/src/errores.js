// Errores de negocio. Cada uno sabe con qué código HTTP se responde,
// así los servicios solo lanzan el error y app.js lo traduce en un solo lugar.
class ErrorDeNegocio extends Error {
constructor(mensaje, estado = 400) {
super(mensaje);
this.name = this.constructor.name;
this.estado = estado;
}

}

class ErrorDeValidacion extends ErrorDeNegocio {
constructor(mensaje) {
super(mensaje, 400);
}

}

class NoEncontrado extends ErrorDeNegocio {
constructor(mensaje) {
super(mensaje, 404);
}

}

class Conflicto extends ErrorDeNegocio {
constructor(mensaje) {
super(mensaje, 409);
}

}

class CruceDeHorario extends Conflicto {
constructor() {
super('Ese horario se cruza con otra cita');
}

}

class TransicionInvalida extends Conflicto {
constructor(actual, nuevo) {
super(`Una cita ${actual} no puede pasar a ${nuevo}`);
}

}

class CitaNoHaComenzado extends Conflicto {
constructor() {
super('No se puede marcar como atendida ni como no asistida una cita que todavía no ha empezado');
}

}

class ConfirmacionRequerida extends ErrorDeValidacion {
constructor() {
super('Pasar a un estado definitivo requiere confirmación explícita');
}

}

module.exports = {
ErrorDeNegocio,
ErrorDeValidacion,
NoEncontrado,
Conflicto,
CruceDeHorario,
TransicionInvalida,
CitaNoHaComenzado,
ConfirmacionRequerida,
};
