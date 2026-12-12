const Notificador = require('./Notificador');

// Modo por defecto mientras no haya servidor de correo: solo escribe en consola.
class NotificadorSimulado extends Notificador {
async enviar({ para, asunto }) {
console.log(`[recordatorio simulado] para ${para}: ${asunto}`);
}

}

module.exports = NotificadorSimulado;
