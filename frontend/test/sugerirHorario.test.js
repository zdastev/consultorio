// Pruebas de la función que propone la hora del formulario. Corren con el ejecutor de Node.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sugerirHorario } from '../src/utilidades/sugerirHorario.js';

// fechas en hora local, para que las pruebas no dependan de la zona horaria
const local = (d, h, m = 0) => new Date(2026, 10, d, h, m, 0, 0);
const hhmm = (f) => `${String(f.getHours()).padStart(2, '0')}:${String(f.getMinutes()).padStart(2, '0')}`;
const cita = (d, h, m, duracion = 30, estado = 'programada') => ({
  fecha_hora: local(d, h, m).toISOString(),
  duracion_min: duracion,
  estado,
});

test('CP-22 si el día es hoy, propone la siguiente media hora y no las 9:00 que ya pasaron', () => {
  const ahora = local(10, 10, 17);
  const r = sugerirHorario({ dia: local(10, 0), ahora });
  assert.equal(hhmm(r), '10:30');
});

test('CP-22b si es justo una hora en punto, no propone esa misma hora', () => {
  const ahora = local(10, 10, 0);
  const r = sugerirHorario({ dia: local(10, 0), ahora });
  assert.notEqual(hhmm(r), '10:00');
  assert.equal(hhmm(r), '10:30');
});

test('CP-22c deja un margen para que la hora no venza mientras se llena el formulario', () => {
  // a las 10:28 la 10:30 vencería en 2 minutos: se pasa a las 11:00
  const r = sugerirHorario({ dia: local(10, 0), ahora: local(10, 10, 28) });
  assert.equal(hhmm(r), '11:00');
});

test('CP-22d para un día futuro propone las 9:00 a. m.', () => {
  const r = sugerirHorario({ dia: local(12, 0), ahora: local(10, 15, 40) });
  assert.equal(hhmm(r), '09:00');
  assert.equal(r.getDate(), 12);
});

test('CP-22e si el hueco propuesto está ocupado, salta al siguiente libre', () => {
  const ahora = local(10, 10, 17);
  const citas = [cita(10, 10, 30), cita(10, 11, 0)];
  const r = sugerirHorario({ dia: local(10, 0), ahora, citas });
  assert.equal(hhmm(r), '11:30');
});

test('CP-22f las citas canceladas no ocupan el hueco', () => {
  const ahora = local(10, 10, 17);
  const citas = [cita(10, 10, 30, 30, 'cancelada'), cita(10, 11, 0, 30, 'no_asistio')];
  const r = sugerirHorario({ dia: local(10, 0), ahora, citas });
  assert.equal(hhmm(r), '10:30');
});

test('CP-22g si la agenda muestra un día que ya pasó, propone la próxima media hora real', () => {
  const ahora = local(10, 10, 17);
  const r = sugerirHorario({ dia: local(8, 0), ahora });
  assert.equal(r.getDate(), 10);
  assert.equal(hhmm(r), '10:30');
});

test('CP-22h respeta la duración: una cita larga no puede empezar donde no cabe', () => {
  const ahora = local(10, 10, 17);
  const citas = [cita(10, 11, 0)]; // ocupa 11:00 a 11:30
  // una cita de 30 min cabe en 10:30; una de 60 min chocaría con la de las 11:00
  assert.equal(hhmm(sugerirHorario({ dia: local(10, 0), ahora, citas, duracionMin: 30 })), '10:30');
  assert.equal(hhmm(sugerirHorario({ dia: local(10, 0), ahora, citas, duracionMin: 60 })), '11:30');
});
