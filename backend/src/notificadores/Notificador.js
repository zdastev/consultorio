// Contrato de cualquier canal por el que se pueda avisar a un paciente.
// El servicio de recordatorios solo conoce esta clase; no sabe si el aviso sale
// por correo, por consola o por otro canal. Para sumar WhatsApp o SMS basta
// con crear otra subclase que implemente enviar().
class Notificador {
// mensaje = { para, asunto, texto }
async enviar(mensaje) {
throw new Error(`${this.constructor.name} debe implementar enviar()`);
}

}

module.exports = Notificador;
