// El clima de cada partida. Acá va lo que cambia el juego; los colores y la lluvia están en vista/cielo.js.
// vista: cuánto alcanza la mirada de los rivales. tiro: lo mismo, para ver a quien acaba de disparar. ve: hasta cuántos metros ves vos.
export const CLIMAS = {
  manana: { nombre: 'Mañana clara', vista: 1, tiro: 1, ve: 240, nota: 'Se ve lejos. Hacia el final, llueve.' },
  tarde: { nombre: 'Atardecer', vista: 0.9, tiro: 1, ve: 200, nota: 'Sol bajo y sombras largas. Termina casi a oscuras.' },
  noche: { nombre: 'Noche de luna', vista: 0.62, tiro: 1, ve: 120, nota: 'Te ven menos, hasta que disparás. Termina al amanecer.' },
  niebla: { nombre: 'Niebla', vista: 0.5, tiro: 0.6, ve: 66, nota: 'Se ve a pocos metros. Guiate por el oído.' },
  nieve: { nombre: 'Nevada', vista: 0.75, tiro: 0.9, ve: 130, nota: 'La isla queda blanca y las huellas se notan más.' },
  tormenta: { nombre: 'Tormenta', vista: 0.8, tiro: 0.95, ve: 150, nota: 'Llueve desde el arranque. Al final se abre el cielo.' },
};
// Uno al azar, distinto del anterior.
export const sortear = (antes, azar = Math.random) => { const L = Object.keys(CLIMAS).filter(k => k !== antes); return L[Math.floor(azar() * L.length)]; };
