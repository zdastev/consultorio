// Clase base de los repositorios. Un repositorio es el único que escribe SQL.
// Todos los métodos aceptan un cliente opcional para poder correr dentro de una transacción.
class Repositorio {
constructor(pool) {
this.pool = pool;
}

ejecutor(cliente) {
return cliente || this.pool;
}

}

module.exports = Repositorio;
