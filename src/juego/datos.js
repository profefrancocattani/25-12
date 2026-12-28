// Armas, ítems, nombres y dificultad. Las armas llevan nombres de modelos reales; los valores son propios de este juego.
// clase: para la ayuda. art: «un» o «una», para los avisos. chapa: cuánto daña a los vehículos (0.7 si no dice nada).
export const ARMAS = {
  remo: { nombre: 'Remo', clase: 'cuerpo a cuerpo', art: 'un', golpe: true, dano: 34, cad: 0.55, alcance: 2.5, pref: 1.6, nivel: 0 },
  g18c: { nombre: 'G18C', clase: 'pistola', art: 'una', bala: 'pistola', dano: 14, cad: 0.1, carga: 17, recarga: 1.3, disp: 0.02, alcance: 65, auto: true, pref: 12, nivel: 2, patada: 0.009 },
  deagle: { nombre: 'Desert Eagle', clase: 'pistola', art: 'una', bala: 'pistola', dano: 38, cad: 0.34, carga: 7, recarga: 1.6, disp: 0.011, alcance: 85, pref: 18, nivel: 3, patada: 0.028 },
  mp5: { nombre: 'MP5', clase: 'subfusil', art: 'una', bala: 'pistola', dano: 13, cad: 0.085, carga: 30, recarga: 1.9, disp: 0.019, alcance: 70, auto: true, pref: 14, nivel: 4, patada: 0.006 },
  thompson: { nombre: 'Thompson', clase: 'subfusil', art: 'una', bala: 'pistola', dano: 15, cad: 0.1, carga: 50, recarga: 2.7, disp: 0.025, alcance: 62, auto: true, pref: 12, nivel: 4, patada: 0.0085 },
  saiga: { nombre: 'Saiga-12', clase: 'escopeta', art: 'una', bala: 'cartuchos', dano: 9, tiros: 9, cad: 0.68, carga: 7, recarga: 2.3, disp: 0.054, alcance: 32, pref: 7, nivel: 4, patada: 0.042 },
  aa12: { nombre: 'AA-12', clase: 'escopeta', art: 'una', bala: 'cartuchos', dano: 6, tiros: 8, cad: 0.32, carga: 12, recarga: 2.9, disp: 0.07, alcance: 26, auto: true, pref: 6, nivel: 5, patada: 0.026 },
  ak47: { nombre: 'AK-47', clase: 'fusil', art: 'un', bala: 'm762', dano: 25, cad: 0.15, carga: 30, recarga: 2.4, disp: 0.0145, alcance: 140, auto: true, pref: 25, nivel: 6, patada: 0.0145 },
  m4a1: { nombre: 'M4A1', clase: 'fusil', art: 'un', bala: 'm556', dano: 19, cad: 0.12, carga: 30, recarga: 2.1, disp: 0.0105, alcance: 145, auto: true, pref: 28, nivel: 6, patada: 0.0085 },
  ar15: { nombre: 'AR-15', clase: 'fusil', art: 'un', bala: 'm556', dano: 23, cad: 0.62, rafaga: 3, cadR: 0.07, carga: 21, recarga: 2.2, disp: 0.006, alcance: 180, pref: 42, nivel: 6, patada: 0.009 },
  m14: { nombre: 'M14 EBR', clase: 'rifle', art: 'un', bala: 'm762', dano: 41, cad: 0.33, carga: 15, recarga: 2.5, disp: 0.0052, alcance: 210, pref: 46, nivel: 6, patada: 0.02 },
  svd: { nombre: 'SVD', clase: 'rifle', art: 'un', bala: 'm762', dano: 56, cad: 0.62, carga: 10, recarga: 2.6, disp: 0.0026, alcance: 250, pref: 55, nivel: 6, patada: 0.03, zoom: 4 },
  awm: { nombre: 'AWM', clase: 'rifle', art: 'un', bala: 'magnum', dano: 90, cad: 1.4, carga: 5, recarga: 3, disp: 0.0013, alcance: 280, vel: 230, pref: 64, nivel: 7, patada: 0.05, zoom: 4 },
  barrett: { nombre: 'Barrett', clase: 'rifle', art: 'un', bala: 'magnum', dano: 108, cad: 1.9, carga: 5, recarga: 3.6, disp: 0.0018, alcance: 280, vel: 250, pref: 66, nivel: 7, patada: 0.07, zoom: 4, chapa: 1.1 },
  m249: { nombre: 'M249', clase: 'ametralladora', art: 'una', bala: 'm556', dano: 18, cad: 0.09, carga: 75, recarga: 4.6, disp: 0.018, alcance: 130, auto: true, pref: 26, nivel: 7, patada: 0.0095 },
  rpg7: { nombre: 'RPG-7', clase: 'lanzacohetes', art: 'un', bala: 'cohetes', dano: 125, cad: 0.9, carga: 1, recarga: 2.4, disp: 0.008, alcance: 150, vel: 55, onda: 5.5, pref: 24, nivel: 8, patada: 0.05 },
};
export const BALAS = { pistola: { nombre: 'Balas de pistola', max: 200, pila: 45 }, cartuchos: { nombre: 'Cartuchos', max: 48, pila: 12 }, m556: { nombre: 'Balas 5.56', max: 210, pila: 45 }, m762: { nombre: 'Balas 7.62', max: 150, pila: 36 }, magnum: { nombre: 'Balas Magnum', max: 25, pila: 6 }, cohetes: { nombre: 'Cohetes', max: 6, pila: 4 } };
export const ITEMS = {
  mate: { nombre: 'Termo con mate', max: 5, tarda: 1.8, cura: 30, desc: 'Recupera 30 de vida y apura el paso unos segundos.' },
  botiquin: { nombre: 'Botiquín', max: 2, tarda: 4.2, cura: 100, desc: 'Recupera toda la vida.' },
  chaleco: { nombre: 'Chaleco de corcho', desc: 'Absorbe buena parte del daño hasta que se gasta.' },
  yelmo: { nombre: 'Yelmo de buzo', desc: 'Amortigua el primer golpe a la cabeza.' },
  patas: { nombre: 'Patas de rana', desc: 'Nadás casi al doble y el frío pega la mitad.' },
  visor: { nombre: 'Largavistas', desc: 'Más aumento al apuntar con cualquier arma.' },
  boya: { nombre: 'Granada', art: 'una', max: 4, desc: 'Se tira, rebota y revienta a los dos segundos.' },
};
export const NOMBRES = ['Corvina', 'Centolla', 'Tonina', 'Petrel', 'Róbalo', 'Cholga', 'Albatros', 'Skúa', 'Langostino', 'Macá', 'Erizo', 'Cachalote', 'Pejerrey', 'Gaviotín', 'Calamar', 'Abadejo', 'Mejillón', 'Orca', 'Besugo', 'Lenguado', 'Cormorán', 'Brótola', 'Anchoíta', 'Caballa', 'Palometa', 'Almeja', 'Pingüino', 'Merluza', 'Congrio', 'Ostrero', 'Vieira', 'Pulpito', 'Navaja', 'Sardina', 'Tiburón', 'Pescadilla', 'Lapa', 'Rayador', 'Bacalao', 'Estornino', 'Morena', 'Cangrejo'];
// Para las batallas grandes: se suman detrás de los primeros, así las chicas quedan como estaban.
export const NOMBRES2 = ['Delfín', 'Marsopa', 'Ballena', 'Foca', 'Huillín', 'Chungungo', 'Chorlito', 'Playero', 'Garza', 'Biguá', 'Gaviota', 'Cauquén', 'Caranca', 'Quetro', 'Paíño', 'Fardela', 'Pardela', 'Carancho', 'Chimango', 'Tero', 'Flamenco', 'Cisne', 'Zarapito', 'Bandurria', 'Salmón', 'Trucha', 'Puyén', 'Perca', 'Sargo', 'Chucho', 'Raya', 'Cazón', 'Gatuzo', 'Lisa', 'Pargo', 'Mero', 'Anguila', 'Lamprea', 'Camarón', 'Percebe', 'Ostra', 'Caracol', 'Medusa', 'Anémona', 'Coral', 'Cochayuyo', 'Luche', 'Sargazo', 'Nautilo', 'Coscoroba', 'Martineta', 'Castañeta'];
// Difieren solo en cómo te enfrentan a vos: entre rivales pelean siempre parejo.
export const DIFICULTAD = {
  calma: { nombre: 'Mar calmo', punteria: 0.062, reaccion: 0.85, dano: 0.5 },
  marejada: { nombre: 'Marejada', punteria: 0.038, reaccion: 0.5, dano: 0.72 },
  temporal: { nombre: 'Temporal', punteria: 0.021, reaccion: 0.27, dano: 1 },
};
// Qué aparece según el nivel del lugar: 0 campo, 1 casa, 2 galpón, 3 puerto y barco (lo primero que se inunda)
const T = (a, m, h) => ({ a, m, h });
export const TABLAS = [
  T([['g18c', 5], ['deagle', 2], ['mp5', 2], ['saiga', 1.6], ['m4a1', 0.6], ['ak47', 0.6]], [['pistola', 4], ['cartuchos', 2], ['m556', 1.2], ['m762', 1.2]], [['mate', 6], ['boya', 2], ['chaleco', 1], ['patas', 1]]),
  T([['g18c', 3], ['deagle', 2], ['mp5', 2.4], ['thompson', 1.8], ['saiga', 2.4], ['aa12', 0.6], ['m4a1', 1.2], ['ak47', 1.2], ['ar15', 0.8]], [['pistola', 4], ['cartuchos', 3], ['m556', 2], ['m762', 2], ['magnum', 0.6]], [['mate', 6], ['botiquin', 1.5], ['chaleco', 3], ['yelmo', 2], ['boya', 2], ['patas', 1], ['visor', 1]]),
  T([['mp5', 1.4], ['thompson', 1.6], ['saiga', 1.8], ['aa12', 1.4], ['m4a1', 2], ['ak47', 2], ['ar15', 1.8], ['m14', 1.2], ['svd', 1], ['awm', 0.6]], [['pistola', 2], ['cartuchos', 2], ['m556', 3], ['m762', 3], ['magnum', 1]], [['mate', 4], ['botiquin', 3], ['chaleco', 4], ['yelmo', 3], ['boya', 3], ['patas', 2], ['visor', 2]]),
  T([['m4a1', 2.4], ['ak47', 2.4], ['ar15', 2], ['m14', 1.6], ['svd', 1.6], ['awm', 1.3], ['barrett', 0.7], ['m249', 0.9]], [['m556', 4], ['m762', 4], ['magnum', 2]], [['botiquin', 4], ['chaleco', 5], ['yelmo', 4], ['boya', 3], ['patas', 3], ['visor', 3]]),
];
