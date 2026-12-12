const { ErrorDeValidacion } = require('../errores');

// Un paciente que se va a registrar. La regla principal es la de la Ley 1581 de 2012:
// no se guarda a nadie que no haya autorizado el tratamiento de sus datos.
class Paciente {
constructor({ documento, nombre, telefono, email, fechaNacimiento }) {
this.documento = documento;
this.nombre = nombre;
this.telefono = telefono;
this.email = email;
this.fechaNacimiento = fechaNacimiento;
}

static registrar({ documento, nombre, telefono, email, fecha_nacimiento, autoriza_datos }) {
const doc = typeof documento === 'string' ? documento.trim() : '';
const nom = typeof nombre === 'string' ? nombre.trim() : '';
if (!doc || !nom) {
throw new ErrorDeValidacion('El documento y el nombre son obligatorios');
}

// sin autorización no se pueden guardar datos personales
if (autoriza_datos !== true) {
throw new ErrorDeValidacion('El paciente debe autorizar el tratamiento de sus datos');
}

return new Paciente({
documento: doc,
nombre: nom,
telefono: telefono || null,
email: email || null,
fechaNacimiento: fecha_nacimiento || null,
});
}

}

module.exports = Paciente;
