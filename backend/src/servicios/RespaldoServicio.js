const fs = require('fs');
const path = require('path');
const cron = require('node-cron');
const Servicio = require('../base/Servicio');
const { ErrorDeValidacion } = require('../errores');

// el orden importa por las llaves foráneas
const TABLAS = ['usuarios', 'pacientes', 'citas', 'citas_historial', 'historia_entradas', 'bitacora', 'recordatorios'];

class RespaldoServicio extends Servicio {
  constructor(pool, { carpeta }) {
    super(pool);
    this.carpeta = carpeta;
  }

  async crear() {
    fs.mkdirSync(this.carpeta, { recursive: true });

    const contenido = { creado_en: new Date().toISOString(), tablas: {} };
    for (const tabla of TABLAS) {
      // le pedimos a postgres que arme el json para que las fechas queden exactas
      const r = await this.pool.query(`SELECT COALESCE(json_agg(t ORDER BY t.id), '[]'::json) AS filas FROM ${tabla} t`);
      contenido.tablas[tabla] = r.rows[0].filas;
    }

    const nombre = `respaldo-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    fs.writeFileSync(path.join(this.carpeta, nombre), JSON.stringify(contenido));

    return { nombre, registros: this.#resumir(contenido.tablas) };
  }

  listar() {
    if (!fs.existsSync(this.carpeta)) return [];
    return fs
      .readdirSync(this.carpeta)
      .filter((f) => /^respaldo-.*\.json$/.test(f))
      .map((f) => ({ nombre: f, tamano: fs.statSync(path.join(this.carpeta, f)).size }))
      .sort((a, b) => b.nombre.localeCompare(a.nombre));
  }

  async restaurar(nombre) {
    // el nombre se valida para que nadie pueda pedir una ruta rara
    if (!/^respaldo-[\w.-]+\.json$/.test(nombre)) throw new ErrorDeValidacion('Nombre de respaldo no válido');
    const ruta = path.join(this.carpeta, nombre);
    if (!fs.existsSync(ruta)) throw new ErrorDeValidacion('No existe ese respaldo');

    const datos = JSON.parse(fs.readFileSync(ruta, 'utf8'));
    for (const tabla of TABLAS) {
      if (!Array.isArray(datos.tablas && datos.tablas[tabla])) {
        throw new ErrorDeValidacion(`El respaldo está incompleto (falta ${tabla})`);
      }
    }

    const cliente = await this.pool.connect();
    try {
      await cliente.query('BEGIN');
      await cliente.query(`TRUNCATE ${TABLAS.join(', ')} RESTART IDENTITY CASCADE`);

      for (const tabla of TABLAS) {
        const filas = datos.tablas[tabla];
        if (filas.length === 0) continue;
        await cliente.query(`INSERT INTO ${tabla} SELECT * FROM json_populate_recordset(null::${tabla}, $1::json)`, [
          JSON.stringify(filas),
        ]);
        // las secuencias quedan en cero tras el truncate, las ponemos al día
        await cliente.query(`SELECT setval(pg_get_serial_sequence('${tabla}', 'id'), (SELECT MAX(id) FROM ${tabla}))`);
      }
      await cliente.query('COMMIT');
    } catch (e) {
      await cliente.query('ROLLBACK');
      throw e;
    } finally {
      cliente.release();
    }

    return { nombre, registros: this.#resumir(datos.tablas) };
  }

  // cuántas filas trae cada tabla
  #resumir(tablas) {
    const resumen = {};
    for (const tabla of TABLAS) resumen[tabla] = tablas[tabla].length;
    return resumen;
  }

  // todos los días a las 2 de la mañana, y se dejan los últimos 14 respaldos
  iniciarDiario() {
    cron.schedule('0 2 * * *', async () => {
      try {
        const r = await this.crear();
        console.log('Respaldo automático creado:', r.nombre);
        this.listar()
          .slice(14)
          .forEach((f) => fs.unlinkSync(path.join(this.carpeta, f.nombre)));
      } catch (e) {
        console.error('Falló el respaldo automático:', e.message);
      }
    });
  }
}

module.exports = RespaldoServicio;
