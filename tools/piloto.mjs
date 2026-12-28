// Jugador automático para las pruebas: usa el mismo cerebro que un rival, en el lugar de «vos», con más o menos puntería.
import { Mente } from '../src/juego/rival.js';
export class Piloto {
  constructor(P, maña = 1) { this.P = P; this.maña = maña; this.yo = null; }
  paso(dt) {
    const P = this.P, y = P.yo; if (!y || y.fuera) return null; if (this.yo !== y) { this.yo = y; this.m = new Mente(y, P); this.m.pulso = this.maña; }
    const c = this.m.pensar(dt); if (c.error) c.error *= this.maña; return c;
  }
}
