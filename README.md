# Pleamar

Juego 3D de supervivencia para jugar en el navegador, solo contra rivales manejados por la computadora. Bajás en globo a una isla, juntás armas, manejás autos, motos y botes, y trepás antes de que la marea tape todo. Hay tres modos: gana quien quede en pie, gana el bando que deja al otro casi sin gente, o se juega una guerra de tres batallas seguidas.

Es un juego original: isla, bandos, vehículos, personajes, interfaz, dibujos y sonidos se hicieron para este proyecto. Del género toma solo las mecánicas: juntar cosas y pelear hasta que quede uno, y la batalla grande entre dos equipos. Las armas llevan nombres de modelos reales; su dibujo, su sonido y sus valores son propios.

## Cómo jugar

Abrí `dist/index.html` en un navegador. Es un archivo único y anda sin internet.

| Tecla | Acción |
| --- | --- |
| W A S D y mouse | moverte y mirar |
| Clic o Q / clic derecho | disparar / apuntar |
| Shift, Espacio, C | correr, saltar, agacharte |
| E, R, 1 2 3 | cambiar arma, recargar, elegir arma |
| 4, 5, G | mate, botiquín, granada |
| E o F | subir y bajar de un vehículo |
| Z, X, V | a tu grupo, en Dos bandos y La guerra: seguime, defendé acá, ataquen |
| Al volante: W S, A D, Espacio | acelerar y frenar, doblar, freno de mano |
| M, Esc | mapa, pausa |

También se puede mirar una partida entera sin jugar.

En el celular hay una palanca a la izquierda y los botones alrededor del pulgar derecho. El naranja dispara; si lo arrastrás sin soltarlo, también apunta. Recargar, curarse y la granada aparecen cuando sirven. Tocar el arma que tenés en la mano la recarga.

En **Opciones** (portada o pausa) se puede:

- pasar el disparo a automático: tira solo cuando la mira queda sobre un rival;
- sumar un segundo botón de disparo a la izquierda;
- arrastrar cada botón a otro lugar y cambiarle el tamaño, con posiciones aparte para el teléfono acostado y parado;
- hacer que el clic derecho alterne la mira, sin mantenerlo apretado.

## Modos

**Todos contra todos.** Bajás en globo donde quieras, contra 9, 19, 29 o 39 rivales. Gana quien quede en pie.

**Dos bandos.** Faroleros contra Estibadores, 10, 15, 20, 30 o 40 por lado en la compu y hasta 20 en el celular. Unos quieren la isla con el faro prendido; los otros, sacar la carga antes de que suba el agua.

- Se gana al dejar al otro bando casi sin gente (uno de cada diez) o sin un solo integrante, según lo que elijas.
- Elegís equipo: Asalto, Choque, Tirador o Apoyo. Cada uno baja con sus armas.
- En el medio hay tres puestos. Se toman parándose cerca unos segundos y reponen balas, algo de vida y chaleco a quien pase.
- Si te eliminan, seguís con el compañero más cercano.
- Entre compañeros no hay daño. Tu bando lleva un cono de color sobre la cabeza y se ve siempre en el mapa; los rivales, solo cuando los acaban de ver.
- La marea espera más antes de subir. Una batalla dura entre dos y seis minutos.
- Tu grupo tiene hasta cinco personas y recibe tres órdenes: seguime, defendé acá y ataquen. Si te faltan manos, se suman las que estén cerca. En el celular salen del botón de la bandera.

**La guerra.** Batallas seguidas en la misma isla. Hay dos versiones: de tres o de cinco.

La de tres: El desembarco, La noche de los faroles y La última marea.

- Las dos primeras valen un punto y la última, dos. Si empatan, decide cuántos quedaron en pie entre todas.
- El tamaño que elegís es el de la última: la primera va con la mitad y la segunda, con tres cuartos.
- Cada batalla tiene su frente, su clima y el agua más alta que la anterior.
- El resultado ajusta la que sigue: cuántos son por lado, cómo apuntan los rivales y cuánto daña su bando. La portada lo cuenta antes de bajar.
- Quien gana arranca la próxima con el puesto del medio. Quienes terminan en tu grupo vuelven con vos y traen yelmo.
- Queda guardada entre batalla y batalla.

La de cinco cambia el objetivo en cada una. Las cuatro primeras valen un punto y la última, dos:

| Batalla | Qué pide |
| --- | --- |
| Pie en la costa | Ataque: tomar tres puestos rivales, uno por vez. Lo tomado queda tomado. |
| Tres tandas | Defensa: los rivales bajan en tres tandas de globos. Alcanza con que quede un puesto. Si ganaste la anterior cuidás tres; si no, dos. |
| El mástil | Un solo lugar: gana el bando que junta 45 segundos con el puesto. Quien ganó la anterior arranca con 10. |
| Tres golpes | Ataques a la vez: tu bando baja en tres lugares y tiene que tener los tres puestos juntos durante 15 segundos. |
| El último globo | Todo o nada: termina cuando cae un bando entero. |

En las cuatro primeras el reloj es la marea: la batalla se define cuando el agua empieza a subir. También se gana dejando al otro bando casi sin gente. Si adentro del círculo hay gente de los dos bandos la toma se frena, salvo que uno sea el doble del otro: ahí avanza, más despacio.

**Con plan.** Una sola batalla de dos bandos que armás antes de bajar, en la pizarra. Cuando empieza, el plan ya no se cambia.

- Tu bando se reparte en grupos de a tres o de a cinco, hasta ocho grupos.
- A cada grupo le marcás a qué puesto va y por dónde: hasta cuatro puntos sobre el mapa.
- También elegís qué hace al llegar (plantarse, tomar y seguir, o cubrir desde afuera), el ritmo (con cuidado o a fondo), cuándo sale (ya, o a los 15, 30 o 45 segundos) y con qué equipo baja.
- Vos bajás con el grupo que elijas, como una persona más. Si te eliminan, seguís con alguien de tu mismo grupo mientras quede gente en él.
- La pizarra estima cuándo llega cada grupo y ofrece tres planes sugeridos para empezar. Mirar los sugeridos no pisa tu plan: vuelve al final de la ronda, también si bajaste o miraste una batalla con uno sugerido.
- Cada batalla de cada isla guarda su plan (los ocho más nuevos). Al volver al juego en este modo, la isla es la del último plan armado.
- En la batalla no hay órdenes. El tablero dice qué le toca a tu grupo, y el mapa grande muestra todos los caminos.
- Un grupo queda libre cuando cumple su parte, cuando su puesto ya no se disputa o cuando el agua lo obliga a buscar altura. En un asalto, si casi no queda quien tome el puesto de adelante, quienes esperaban el suyo o lo cubrían van a abrir el paso, de a un grupo.

Hay tres batallas para planear:

| Batalla | Qué pide | Gente |
| --- | --- | --- |
| Encuentro | Tres puestos entre las dos bases. Gana el bando que deja al otro casi sin gente. El plan vale hasta que el agua empieza a subir. | Parejos |
| Asalto | Tu bando toma tres puestos rivales, de a uno, antes de que suba el agua. | El rival lleva un 30 % más |
| Defensa | Cuidás tres puestos contra tres tandas. Ganás si conservás dos cuando sube el agua. | El rival lleva un 70 % más (un 30 % con 10 por bando) |

El otro bando no arma un plan: lo compensa con gente. Entre los dos bandos entran hasta 82 personas en la compu y 40 en el celular.

Cuánto pesa el plan, medido con un jugador automático de nivel medio en Marejada, con relevo, 15 por bando en grupos de a cinco y 24 batallas por plan (semillas 1 a 8 y 21 a 36):

| Batalla | Planes sugeridos y batallas ganadas de 24 |
| --- | --- |
| Encuentro | Al medio 17 · Pinza 15 · Escalonado 17 |
| Asalto | Parejo 12 · Pinza 21 · Dos tiempos 14 |
| Defensa | Frente y fondo 12 · Dos del fondo 14 · Frente y medio 10 |

Son números gruesos. La isla tiene los lugares fijos y la semilla elige el frente, así que varias semillas repiten frente: en una muestra de 32 semillas salieron 13 frentes distintos. Un mismo plan ganó 2 de 12 en una tanda de semillas y 9 de 12 en otra. Para comparar planes hay que usar las mismas semillas.

En el Asalto, la Pinza es el plan más fuerte: entra por el costado y la guardia del puesto tarda en reaccionar. Con 20 por bando ganó 15 de 16 en otra medición.

En el Encuentro conviene juntar fuerza en el puesto del medio: un grupo por puesto deja a cada uno en minoría. En el Asalto pesa el ritmo: la pinza va a fondo y llega junta.

## Clima

Cada partida sale con un clima distinto del anterior, o con el que elijas: mañana clara, atardecer, noche de luna, niebla, nevada o tormenta. Cambia lo que se ve y también el juego: de noche, con niebla o con nieve los rivales te ven desde más cerca.

## Cuaderno

Guarda en el navegador el arma más usada, la racha más larga, el tiro más largo y otras marcas, con dieciocho desafíos.

## Armas

| Clase | Modelos | Balas |
| --- | --- | --- |
| Pistolas | G18C, Desert Eagle | de pistola |
| Subfusiles | MP5, Thompson | de pistola |
| Escopetas | Saiga-12, AA-12 | cartuchos |
| Fusiles | AK-47 / M4A1, AR-15 | 7.62 / 5.56 |
| Rifles | M14 EBR, SVD / AWM, Barrett | 7.62 / Magnum |
| Pesadas | M249 / RPG-7 | 5.56 / cohetes |

El aro del suelo dice lo buena que es cada arma: hueso, celeste, amarillo o naranja, de menor a mayor. Las naranjas tienen además una columna de luz. Cada clase suena distinto al agarrarla, sacarla y recargarla.

El RPG-7 sale solo de los cajones con humo naranja. El Barrett es el que más daña a los vehículos.

## Vehículos

- **Catanga** (auto): aguanta golpes y la chapa frena parte de los tiros.
- **Chicharra** (moto): la más rápida, sin protección.
- **Chalana** (bote): te salva del frío. Con alguien a bordo hace agua, cada vez más rápido a medida que sube la marea. Hay botes en la orilla y otros en seco, que flotan cuando les llega el agua.

Los autos y las motos se ahogan en el agua honda. Con el casco en cero se prenden fuego y revientan. Se puede disparar manejando, con peor puntería. Los rivales también los usan. En el mapa, los que están libres se ven celestes: cuadrado, auto; círculo, moto; gota, bote.

## La isla

- El mundo mide 600 m de lado, con quince lugares: Puerto Cholga, Las Chapas, El Faro, El Observatorio, Las Antenas, La Esquila, Bosque Bandera, El Varado, La Boyería, La Cantera, La Salina, El Astillero, Los Molinos, El Secadero y Campamento Viejo.
- Se juega contra 9, 19, 29 o 39 rivales. Una partida dura unos cinco minutos.
- La marea sube siete veces. El puerto y el barco tienen lo mejor y se inundan primero.
- Cada subida trae un cajón con humo naranja.
- El tiempo cambia durante la partida. Al oscurecer se encienden las ventanas, los faroles y las guirnaldas.
- Hay lengas en otoño, lupinos, gaviotas, pingüinos en las playas y, cada tanto, la cola de una ballena mar adentro.
- La cumbre, último lugar seco, puede cambiar de una isla a otra.
- La isla fue evacuada y se nota: casas a medio vaciar, valijas en la puerta, ropa tendida, avisos en las paredes y las crecidas de 1958, 1974 y 1991 pintadas en los galpones.
- Lo que pasa deja rastro: huellas de bota, marcas de ruedas, agujeros de bala, vainas en el piso y tizne de las explosiones.

## Personajes

Cada personaje tiene esqueleto propio, animado por código. Los pies pisan donde hay piso, las rodillas y los codos doblan, el cuerpo se inclina al doblar y al frenar, y la ropa, la mochila y el arma acompañan. Hay poses para caminar, correr, agacharse, saltar, caer, nadar, manejar, apuntar, recargar, curarse, tirar una granada, agarrar algo del suelo y bajar en globo.

## Sonido

Todo se genera por código, sin grabaciones: el juego sigue siendo un solo archivo y anda sin internet.

- **Disparos:** cada arma tiene su receta: estallido, cuerpo, mecanismo y rebote en el suelo. Cada una guarda tres variantes para que una ráfaga no suene a copia.
- **Distancia:** cerca se oye el golpe seco; lejos llega un retumbo grave, más tarde y sin agudos. Una pared en el medio lo apaga.
- **Eco:** cambia si estás a campo abierto, entre árboles, entre casas, bajo techo o en La Cantera.
- **Avisos útiles:** las balas que te pasan cerca chasquean antes de que llegue el estampido, los últimos tiros del cargador suenan más metálicos, la granada se oye al picar y los pasos ajenos cambian según el piso.
- **Materiales:** los impactos y los pasos distinguen tierra, arena, pasto, madera, chapa, piedra y agua.
- **Volumen:** Apagado, Bajo o Alto, en Opciones.

## Archivos

- `src/juego/`: la partida (relieve, choques, rutas, rivales, marea, batalla de dos bandos, guerra, clima y cuaderno). No depende de los gráficos.
- `src/sonido/`: recetas de cada sonido, en JavaScript puro. Generan la onda muestra por muestra y se pueden medir sin navegador. `obrero.js` las prepara en otro hilo para que la partida no se trabe.
- `src/vista/`: dibujo con Three.js, mezcla de sonido e interfaz.
- `src/main.js`: cámara, controles y bucle.
- `tools/`: armado y pruebas.

## Armar y probar

```
npm install
npm run build                          # genera dist/index.html
node tools/sim.mjs 20 19 marejada      # 20 partidas sin pantalla contra 19 rivales
node tools/bandos.mjs 3 15             # 3 batallas sin pantalla de 15 contra 15
node tools/ordenes.mjs 3                # órdenes al grupo: seguir, defender, atacar
node tools/guerra.mjs 3 20 medio       # 3 guerras completas con un jugador automático
node tools/guerra.mjs 3 20 medio 0 cinco  # lo mismo, con la guerra de cinco
node tools/misiones.mjs todas 6 15     # cada misión sin pantalla: reglas, quién gana y cómo termina
node tools/plan.mjs 3                  # la batalla con plan sin pantalla: grupos, caminos, horarios y que el plan no cambie
node tools/pizarra.mjs                 # la pizarra y la batalla con plan en pantalla, en compu y celular (usa Playwright)
node tools/cinco.mjs                   # la guerra de cinco en pantalla, en compu y celular (usa Playwright)
node tools/multitud.mjs                # batallas de 30 y 40 por bando: opciones, nombres, piezas y costo (usa Playwright)
node tools/tanda.mjs                   # órdenes, clima, cuaderno y guerra en pantalla (usa Playwright)
node tools/isla.mjs 6                  # trazado: obras encimadas, accesos, cosas mal apoyadas
node tools/cuerpo.mjs                  # el cuerpo contra los edificios: nadar, salir, agacharse, bajar en globo
node tools/andar.mjs                   # cómo caminan: separación de rodillas y pies en cada marcha (usa Playwright)
node tools/vehiculos.mjs               # vehículos: manejo, choques, agua, daño, final de partida
node tools/medir.mjs alta              # carga y costo de dibujo (usa Playwright)
node tools/controles.mjs               # teclado, mouse, paneles y táctil (usa Playwright)
node tools/sonidos.mjs [carpeta]       # mide cada sonido, las ráfagas y la mezcla más cargada; con carpeta, los guarda en .wav (usa Playwright)
node tools/oido.mjs                    # partidas con el audio andando: qué suena, lugares, pausa y silencio (usa Playwright)
node tools/tomas.mjs carpeta 1280 720  # capturas de control (usa Playwright)
```

Letras: Big Shoulders Stencil y Barlow Semi Condensed, con licencia OFL. Motor gráfico: Three.js, con licencia MIT.
