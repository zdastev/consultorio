// Clase base de los servicios. Aquí vive el manejo de transacciones para no repetirlo.
class Servicio {
constructor(pool) {
this.pool = pool;
}

// Corre `trabajo` dentro de una transacción: si algo lanza un error, se deshace todo.
async enTransaccion(trabajo) {
const cliente = await this.pool.connect();

try {
await cliente.query('BEGIN');
const resultado = await trabajo(cliente);

await cliente.query('COMMIT');
return resultado;
} catch (e) {
await cliente.query('ROLLBACK').catch(() => {});
throw e;
} finally {
cliente.release();
}

}

}

module.exports = Servicio;
