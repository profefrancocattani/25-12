# Pleamar

Juego 3D de supervivencia para jugar en el navegador, solo contra rivales manejados por la computadora. Bajás en globo a una isla, juntás armas, manejás autos, motos y botes, y trepás antes de que la marea tape todo. Gana quien quede en pie.

Es un juego original: isla, vehículos, personajes, interfaz, dibujos y sonidos se hicieron para este proyecto. Toma del género una sola idea, la de juntar cosas y pelear hasta que quede uno. Las armas llevan nombres de modelos reales; su dibujo, su sonido y sus valores son propios.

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
| Al volante: W S, A D, Espacio | acelerar y frenar, doblar, freno de mano |
| M, Esc | mapa, pausa |

También se puede mirar una partida entera sin jugar.

En el celular hay una palanca a la izquierda y los botones alrededor del pulgar derecho. El naranja dispara; si lo arrastrás sin soltarlo, también apunta. Recargar, curarse y la granada aparecen cuando sirven. Tocar el arma que tenés en la mano la recarga.

En **Opciones** (portada o pausa) se puede:

- pasar el disparo a automático: tira solo cuando la mira queda sobre un rival;
- sumar un segundo botón de disparo a la izquierda;
- arrastrar cada botón a otro lugar y cambiarle el tamaño, con posiciones aparte para el teléfono acostado y parado;
- hacer que el clic derecho alterne la mira, sin mantenerlo apretado.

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
- El día arranca claro y termina en tormenta: al oscurecer llueve y se encienden las ventanas, los faroles y las guirnaldas.
- Hay lengas en otoño, lupinos, gaviotas, pingüinos en las playas y, cada tanto, la cola de una ballena mar adentro.
- La cumbre, último lugar seco, puede cambiar de una isla a otra.

## Archivos

- `src/juego/`: la partida (relieve, choques, rutas, rivales, marea). No depende de los gráficos.
- `src/vista/`: dibujo con Three.js, sonido e interfaz.
- `src/main.js`: cámara, controles y bucle.
- `tools/`: armado y pruebas.

## Armar y probar

```
npm install
npm run build                          # genera dist/index.html
node tools/sim.mjs 20 19 marejada      # 20 partidas sin pantalla contra 19 rivales
node tools/isla.mjs 6                  # trazado: obras encimadas, accesos, cosas mal apoyadas
node tools/cuerpo.mjs                  # el cuerpo contra los edificios: nadar, salir, agacharse, bajar en globo
node tools/vehiculos.mjs               # vehículos: manejo, choques, agua, daño, final de partida
node tools/medir.mjs alta              # carga y costo de dibujo (usa Playwright)
node tools/controles.mjs               # teclado, mouse, paneles y táctil (usa Playwright)
node tools/sonidos.mjs                 # volumen y duración de los sonidos de armas e ítems (usa Playwright)
node tools/tomas.mjs carpeta 1280 720  # capturas de control (usa Playwright)
```

Letras: Big Shoulders Stencil y Barlow Semi Condensed, con licencia OFL. Motor gráfico: Three.js, con licencia MIT.
