// Armas, ítems, nombres y dificultad. Las armas salen de herramientas de puerto y de taller.
export const ARMAS = {
  remo: { nombre: 'Remo', golpe: true, dano: 34, cad: 0.55, alcance: 2.5, pref: 1.6, nivel: 0, desc: 'Siempre a mano. De cerca duele.' },
  grapa: { nombre: 'Grapadora', bala: 'clavos', dano: 18, cad: 0.19, carga: 12, recarga: 1.2, disp: 0.012, alcance: 75, pref: 15, nivel: 2, patada: 0.010, desc: 'Liviana y rápida de recargar.' },
  clavadora: { nombre: 'Clavadora', bala: 'clavos', dano: 13, cad: 0.085, carga: 32, recarga: 1.9, disp: 0.021, alcance: 65, auto: true, pref: 13, nivel: 4, patada: 0.0065, desc: 'Ráfaga continua para distancias cortas.' },
  salero: { nombre: 'Salero', bala: 'sal', dano: 10, tiros: 9, cad: 0.85, carga: 5, recarga: 2.3, disp: 0.055, alcance: 30, pref: 7, nivel: 4, patada: 0.045, desc: 'Un cañonazo de sal gruesa. Puertas adentro manda.' },
  remachadora: { nombre: 'Remachadora', bala: 'remaches', dano: 21, cad: 0.135, carga: 25, recarga: 2.2, disp: 0.011, alcance: 140, auto: true, pref: 28, nivel: 6, patada: 0.0095, desc: 'La más pareja a media distancia.' },
  telegrafo: { nombre: 'Telégrafo', bala: 'remaches', dano: 23, cad: 0.62, rafaga: 3, cadR: 0.07, carga: 18, recarga: 2.2, disp: 0.006, alcance: 180, pref: 42, nivel: 6, patada: 0.009, desc: 'Tres remaches por toque: punto, punto, raya.' },
  arponera: { nombre: 'Arponera', bala: 'arpones', dano: 88, cad: 1.25, carga: 3, recarga: 2.8, disp: 0.0015, alcance: 260, vel: 150, pref: 62, nivel: 6, patada: 0.05, zoom: 4, desc: 'Mira larga. El arpón tarda en llegar: apuntá adelantado.' },
  rompeolas: { nombre: 'Rompeolas', bala: 'olas', dano: 72, cad: 1.05, carga: 4, recarga: 2.9, disp: 0.012, alcance: 120, vel: 42, onda: 5.5, pref: 22, nivel: 8, patada: 0.04, desc: 'Lanza bolas de mar que revientan y empujan. Solo en cajones.' },
};
export const BALAS = { clavos: { nombre: 'Clavos', max: 200, pila: 48 }, sal: { nombre: 'Sal gruesa', max: 45, pila: 12 }, remaches: { nombre: 'Remaches', max: 180, pila: 45 }, arpones: { nombre: 'Arpones', max: 20, pila: 6 }, olas: { nombre: 'Bolas de mar', max: 12, pila: 4 } };
export const ITEMS = {
  mate: { nombre: 'Termo con mate', max: 5, tarda: 1.8, cura: 30, desc: 'Recupera 30 de vida y apura el paso unos segundos.' },
  botiquin: { nombre: 'Botiquín', max: 2, tarda: 4.2, cura: 100, desc: 'Recupera toda la vida.' },
  chaleco: { nombre: 'Chaleco de corcho', desc: 'Absorbe buena parte del daño hasta que se gasta.' },
  yelmo: { nombre: 'Yelmo de buzo', desc: 'Amortigua el primer golpe a la cabeza.' },
  patas: { nombre: 'Patas de rana', desc: 'Nadás casi al doble y el frío pega la mitad.' },
  visor: { nombre: 'Largavistas', desc: 'Más aumento al apuntar con cualquier arma.' },
  boya: { nombre: 'Boya bomba', max: 4, desc: 'Se tira, rebota y revienta a los dos segundos.' },
};
export const NOMBRES = ['Corvina', 'Centolla', 'Tonina', 'Petrel', 'Róbalo', 'Cholga', 'Albatros', 'Skúa', 'Langostino', 'Macá', 'Erizo', 'Cachalote', 'Pejerrey', 'Gaviotín', 'Calamar', 'Abadejo', 'Mejillón', 'Orca', 'Besugo', 'Lenguado', 'Cormorán', 'Brótola', 'Anchoíta', 'Caballa', 'Palometa', 'Almeja', 'Pingüino', 'Merluza', 'Congrio', 'Ostrero', 'Vieira', 'Pulpito', 'Navaja', 'Sardina', 'Tiburón', 'Pescadilla', 'Lapa', 'Rayador', 'Bacalao', 'Estornino', 'Morena', 'Cangrejo'];
// Difieren solo en cómo te enfrentan a vos: entre rivales pelean siempre parejo.
export const DIFICULTAD = {
  calma: { nombre: 'Mar calmo', punteria: 0.062, reaccion: 0.85, dano: 0.5 },
  marejada: { nombre: 'Marejada', punteria: 0.038, reaccion: 0.5, dano: 0.72 },
  temporal: { nombre: 'Temporal', punteria: 0.021, reaccion: 0.27, dano: 1 },
};
// Qué aparece según el nivel del lugar: 0 campo, 1 casa, 2 galpón, 3 puerto y barco (lo primero que se inunda)
const T = (a, m, h) => ({ a, m, h });
export const TABLAS = [
  T([['grapa', 5], ['clavadora', 2], ['salero', 2], ['remachadora', 1]], [['clavos', 4], ['sal', 2], ['remaches', 2]], [['mate', 6], ['boya', 2], ['chaleco', 1], ['patas', 1]]),
  T([['grapa', 4], ['clavadora', 4], ['salero', 3], ['remachadora', 2], ['telegrafo', 1]], [['clavos', 4], ['sal', 3], ['remaches', 3], ['arpones', 1]], [['mate', 6], ['botiquin', 1.5], ['chaleco', 3], ['yelmo', 2], ['boya', 2], ['patas', 1], ['visor', 1]]),
  T([['clavadora', 3], ['salero', 3], ['remachadora', 3], ['telegrafo', 2.4], ['arponera', 1.4]], [['clavos', 2], ['sal', 2], ['remaches', 4], ['arpones', 2]], [['mate', 4], ['botiquin', 3], ['chaleco', 4], ['yelmo', 3], ['boya', 3], ['patas', 2], ['visor', 2]]),
  T([['remachadora', 4], ['telegrafo', 3], ['arponera', 3], ['clavadora', 1]], [['remaches', 4], ['arpones', 3]], [['botiquin', 4], ['chaleco', 5], ['yelmo', 4], ['boya', 3], ['patas', 3], ['visor', 3]]),
];
