# Pleamar

Juego 3D de supervivencia para jugar en el navegador, solo contra rivales manejados por la computadora. Bajás en globo a una isla, juntás herramientas de puerto convertidas en armas y trepás antes de que la marea tape todo. Gana quien quede en pie.

Es un juego original: isla, nombres, armas, personajes, interfaz y sonidos se hicieron para este proyecto. Toma del género una sola idea, la de juntar cosas y pelear hasta que quede uno.

## Cómo jugar

Abrí `dist/index.html` en un navegador. Es un archivo único y anda sin internet.

| Tecla | Acción |
| --- | --- |
| W A S D y mouse | moverte y mirar |
| Clic / clic derecho | disparar / apuntar |
| Shift, Espacio, C | correr, saltar, agacharte |
| E, R, 1 2 3 | cambiar arma, recargar, elegir arma |
| 4, 5, G | mate, botiquín, boya bomba |
| M, Esc | mapa, pausa |

En el celular aparecen una palanca y botones. También se puede mirar una partida entera sin jugar.

## La isla

- Nueve lugares: Puerto Cholga, Las Chapas, El Faro, El Observatorio, Las Antenas, La Esquila, Bosque Bandera, El Varado y La Boyería.
- La marea sube siete veces. El puerto y el barco tienen lo mejor y se inundan primero.
- Cada subida trae un cajón con humo naranja.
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
node tools/controles.mjs               # teclado, mouse, paneles y táctil (usa Playwright)
node tools/tomas.mjs carpeta 1280 720  # capturas de control (usa Playwright)
```

Letras: Big Shoulders Stencil y Barlow Semi Condensed, con licencia OFL. Motor gráfico: Three.js, con licencia MIT.
