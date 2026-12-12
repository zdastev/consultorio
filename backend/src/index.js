require('dotenv').config();
const pool = require('./db');
const Contenedor = require('./contenedor');
const crearApp = require('./app');

const contenedor = new Contenedor(pool, process.env);
const app = crearApp(contenedor);
const puerto = process.env.PORT || 4000;

app.listen(puerto, () => {
  console.log(`API escuchando en el puerto ${puerto}`);
  contenedor.recordatorios.iniciar();
  contenedor.respaldos.iniciarDiario();
});
