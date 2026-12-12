// Pruebas de la clase Cita: son del dominio, no necesitan base de datos ni servidor.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Cita = require('../src/dominio/Cita');
const { TransicionInvalida, CitaNoHaComenzado, ConfirmacionRequerida, ErrorDeValidacion, Conflicto } = require('../src/errores');

const ahora = new Date('2026-11-10T15:00:00Z');
const haceUnaHora = new Date(ahora.getTime() - 60 * 60 * 1000);
const enUnaHora = new Date(ahora.getTime() + 60 * 60 * 1000);

// arma una cita como si viniera de la base
function cita(estado = 'programada', fecha = enUnaHora) {
  return new Cita({ id: 1, paciente_id: 1, fecha_hora: fecha, duracion_min: 30, estado, motivo: null, creado_por: 1 });
}

test('CP-23 los estados definitivos no tienen salida en la máquina de estados', () => {
  assert.ok(Object.isFrozen(Cita.TRANSICIONES));
  for (const estado of Cita.DEFINITIVOS) {
    assert.deepEqual(Cita.TRANSICIONES[estado], []);
    assert.throws(() => cita(estado, haceUnaHora).cambiarEstado('confirmada', { ahora }), TransicionInvalida);
    assert.throws(() => cita(estado, haceUnaHora).reprogramar(enUnaHora, { ahora }), Conflicto);
  }
});

test('CP-23b el estado de una cita no se puede cambiar desde afuera (encapsulamiento)', () => {
  const c = cita();
  assert.throws(() => {
    c.estado = 'atendida';
  }, TypeError);
  assert.equal(c.estado, 'programada');
  // la copia que sale por toJSON tampoco modifica la cita
  c.toJSON().estado = 'atendida';
  assert.equal(c.estado, 'programada');
  assert.equal(c.fila, undefined);
});

test('CP-23c marcar atendida o no asistió exige que la cita ya haya empezado', () => {
  for (const estado of ['atendida', 'no_asistio']) {
    assert.throws(() => cita().cambiarEstado(estado, { ahora, confirmado: true }), CitaNoHaComenzado);
    const iniciada = cita('programada', haceUnaHora);
    assert.equal(iniciada.cambiarEstado(estado, { ahora, confirmado: true }).estadoNuevo, estado);
  }
});

test('CP-23d cancelar, atendida y no asistió exigen confirmación; confirmar no', () => {
  for (const estado of Cita.DEFINITIVOS) {
    assert.throws(() => cita('programada', haceUnaHora).cambiarEstado(estado, { ahora }), ConfirmacionRequerida);
    assert.throws(() => cita('programada', haceUnaHora).cambiarEstado(estado, { ahora, confirmado: 'si' }), ConfirmacionRequerida);
  }
  assert.equal(cita().cambiarEstado('confirmada', { ahora }).estadoNuevo, 'confirmada');
  assert.ok(ConfirmacionRequerida.prototype instanceof ErrorDeValidacion);
});

test('CP-23e un cambio de estado devuelve el estado anterior para el historial', () => {
  const c = cita();
  const cambio = c.cambiarEstado('confirmada', { ahora, nota: '  Llamó a confirmar  ' });
  assert.equal(cambio.estadoAnterior, 'programada');
  assert.equal(cambio.estadoNuevo, 'confirmada');
  assert.equal(cambio.nota, 'Llamó a confirmar');
  assert.equal(c.estado, 'confirmada');
});

test('CP-23f reprogramar guarda la fecha anterior y deja la cita como reprogramada', () => {
  const c = cita('confirmada');
  const nueva = new Date(ahora.getTime() + 48 * 60 * 60 * 1000);
  const cambio = c.reprogramar(nueva, { ahora });
  assert.equal(cambio.estadoAnterior, 'confirmada');
  assert.equal(cambio.estadoNuevo, 'reprogramada');
  assert.equal(cambio.fechaAnterior, enUnaHora);
  assert.equal(cambio.fechaNueva, nueva);
  assert.equal(c.estado, 'reprogramada');
  assert.equal(c.fechaHora, nueva);
  // una fecha en el pasado se rechaza y la cita queda como estaba
  assert.throws(() => c.reprogramar(haceUnaHora, { ahora }), ErrorDeValidacion);
  assert.equal(c.fechaHora, nueva);
});
