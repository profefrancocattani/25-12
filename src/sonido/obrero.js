// Cocina los sonidos en otro hilo, para que la partida no se trabe.
import { HAZ } from './recetas.js';
onmessage = e => { const [q, ...a] = e.data.split(':'), x = HAZ[q](...a); postMessage([e.data, x], (Array.isArray(x) ? x : [x]).map(c => c.buffer)); };
