// Qué fecha y hora proponer al abrir el formulario de agendar una cita.
// Es una función pura (recibe todo lo que necesita) para poder probarla sin el navegador.
const PASO_MIN = 30; // las citas se proponen en medias horas
const HORA_INICIAL = 9; // para días futuros se empieza a las 9:00 a. m.
const MARGEN_MIN = 5; // para hoy, que la hora propuesta no venza mientras se llena el formulario
const ESTADOS_ACTIVOS = ['programada', 'confirmada', 'reprogramada'];

function inicioDelDia(fecha) {
  const f = new Date(fecha);
  f.setHours(0, 0, 0, 0);
  return f;
}

// la siguiente :00 o :30 que quede al menos MARGEN_MIN minutos después de `ahora`
export function siguienteMediaHora(ahora) {
  const t = new Date(ahora.getTime() + MARGEN_MIN * 60 * 1000);
  t.setSeconds(0, 0);
  const resto = t.getMinutes() % PASO_MIN;
  if (resto !== 0) t.setMinutes(t.getMinutes() + (PASO_MIN - resto));
  return t;
}

// dia: el día que muestra la agenda. citas: las de ese día (con fecha_hora, duracion_min, estado).
export function sugerirHorario({ dia, ahora = new Date(), citas = [], duracionMin = 30 }) {
  let candidato;
  if (inicioDelDia(dia) <= inicioDelDia(ahora)) {
    // hoy (o un día que ya pasó): la siguiente media hora, nunca una hora que ya venció
    candidato = siguienteMediaHora(ahora);
  } else {
    candidato = new Date(dia);
    candidato.setHours(HORA_INICIAL, 0, 0, 0);
  }

  const ocupadas = citas
    .filter((c) => ESTADOS_ACTIVOS.includes(c.estado))
    .map((c) => {
      const inicio = new Date(c.fecha_hora);
      return { inicio, fin: new Date(inicio.getTime() + c.duracion_min * 60 * 1000) };
    });

  // si el hueco propuesto choca con una cita, se corre media hora hasta encontrar uno libre
  for (let intentos = 0; intentos < 96; intentos++) {
    const fin = new Date(candidato.getTime() + duracionMin * 60 * 1000);
    const choca = ocupadas.some((o) => candidato < o.fin && fin > o.inicio);
    if (!choca) break;
    candidato = new Date(candidato.getTime() + PASO_MIN * 60 * 1000);
  }
  return candidato;
}
