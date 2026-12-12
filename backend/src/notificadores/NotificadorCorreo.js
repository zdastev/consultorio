const nodemailer = require('nodemailer');
const Notificador = require('./Notificador');

// Envío real por SMTP (variables SMTP_* del .env).
class NotificadorCorreo extends Notificador {
constructor({ host, puerto = 587, usuario, clave, remitente }) {
super();
this.remitente = remitente;
this.transporte = nodemailer.createTransport({
host,
port: Number(puerto),
auth: { user: usuario, pass: clave },
});
}

async enviar({ para, asunto, texto }) {
await this.transporte.sendMail({ from: this.remitente, to: para, subject: asunto, text: texto });
}

}

module.exports = NotificadorCorreo;
