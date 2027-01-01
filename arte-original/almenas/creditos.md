# Créditos del arte de «Almenas»

| Hoja | Generador | Fecha | Texto usado |
|---|---|---|---|
| `torres.png` | Gemini, en la web | 2026-12-30 | El de `torres.png` en [`docs/arte/encargo-agy.md`](../../docs/arte/encargo-agy.md), con el estilo común y fondo verde |
| `piezas.png` | Gemini, en la web | 2026-12-30 | El de `piezas.png`, en el mismo encargo, sin el estilo común |
| `enemigos-andar.png` | Gemini, en la web | 2026-12-30 | El de `enemigos-andar.png`, en el mismo encargo, sin el estilo común |
| `enemigos-frente.png` | Gemini, en la web | 2026-12-31 | El de `enemigos-frente.png`, en el mismo encargo, con `enemigos-andar.png` de referencia |
| `enemigos-espalda.png` | Gemini, en la web | 2026-12-31 | El de `enemigos-espalda.png`, en el mismo encargo, con `enemigos-andar.png` de referencia |
| `ballesta-angulos.png` | Gemini, en la web | 2026-12-31 | El de `ballesta-angulos.png`, en el mismo encargo, con la fila de arriba de `piezas.png` de referencia |
| `torre-arqueros.png` | Gemini, en la web | 2026-12-31 | El de `torre-arqueros.png`, en el mismo encargo, con la torre de arqueros de `torres.png` y la plataforma de `piezas.png` de referencia |
| `arquero-angulos.png` | Gemini, en la web | 2026-12-31 | El de `arquero-angulos.png`, en el mismo encargo, con el lancero y `ballesta-angulos.png` de referencia. El ángulo arriba-derecha sale casi de lado |
| `torre-mago.png` | Gemini, en la web | 2026-12-31 | El de `torre-mago.png`, en el mismo encargo, con la torre del mago de `torres.png` y `torre-arqueros.png` de referencia |
| `mago-angulos.png` | Gemini, en la web | 2026-12-31 | El de `mago-angulos.png`, en el mismo encargo, con `arquero-angulos.png` de referencia |
| `proyectiles.png` | Gemini, en la web | 2026-12-31 | El de `proyectiles.png`, en el mismo encargo, con `arquero-angulos.png` y `ballesta-angulos.png` de referencia |
| `bombarda-angulos.png` | Gemini, en la web | 2026-12-31 | El de `bombarda-angulos.png`, en el mismo encargo, con la plataforma de `piezas.png` y la bombarda de `torres.png` de referencia |
| `explosion.png` | Gemini, en la web | 2026-12-31 | El de `explosion.png`, en el mismo encargo, sin referencia |
| `adornos.png` | Gemini, en la web | 2026-12-31 | El de `adornos.png`, en el mismo encargo, con la torre de arqueros de referencia |
| `suelo-hierba.png` | Gemini, en la web | 2026-12-31 | El de `suelo-hierba.png`, en el mismo encargo |
| `suelo-camino.png` | Gemini, en la web | 2026-12-31 | El de `suelo-camino.png`, en el mismo encargo |
| `suelo-empedrado.png` | Gemini, en la web | 2026-12-31 | El de `suelo-empedrado.png`, en el mismo encargo |
| `suelo-agua.png` | Gemini, en la web | 2026-12-31 | El de `suelo-agua.png`, en el mismo encargo |
| `suelo-bordes.png` | Gemini, en la web | 2026-12-31 | El de `suelo-bordes.png`, en el mismo encargo, con las texturas del camino, el empedrado y el agua de referencia |
| `torres-mejoradas.png` | Gemini, en la web | 2026-12-31 | El de `torres-mejoradas.png`, en el mismo encargo, con las cuatro torres vacías de referencia. La del mago de nivel 3 sale más baja: en `art.json` va más grande |
| `torre-escarcha.png` | Gemini, en la web | 2026-12-31 | El de `torre-escarcha.png`, en el mismo encargo, con la torre de escarcha de `torres.png` y los tres niveles del mago de referencia |
| `hechicera-angulos.png` | Gemini, en la web | 2026-12-31 | El de `hechicera-angulos.png`, en el mismo encargo, con `mago-angulos.png` de referencia |
| `estallido.png` | Gemini, en la web | 2026-12-31 | El de `estallido.png`, en el mismo encargo, con `explosion.png` de referencia |
| `murcielago.png` | Gemini, en la web | 2026-12-31 | El de `murcielago.png`, en el mismo encargo, con el lancero de los tres `enemigos-*.png` de referencia |
| `ariete.png` | Gemini, en la web | 2027-01-01 | El de `ariete.png`, en el mismo encargo, con el lancero de los tres `enemigos-*.png` de referencia |
| `senor.png` | Gemini, en la web | 2027-01-01 | El de `senor.png`, en el mismo encargo, con el caballero de los tres `enemigos-*.png` de referencia |

Los dibujos sueltos salen de estas hojas con [`scripts/preparar-imagenes.mjs`](../../scripts/README.md):

```sh
node scripts/preparar-imagenes.mjs arte-original/almenas/torres.png \
  --salida public/games/almenas/art/dibujos --interior \
  --nombres -,-,-,-,-,castillo
node scripts/preparar-imagenes.mjs arte-original/almenas/piezas.png \
  --salida public/games/almenas/art/dibujos --interior \
  --nombres ballesta,-,bombarda,-
node scripts/preparar-imagenes.mjs arte-original/almenas/ballesta-angulos.png \
  --salida public/games/almenas/art/dibujos --interior --angulos 5 \
  --nombres ballesta-arma,ballesta-arma,ballesta-arma,ballesta-arma,ballesta-arma,ballesta-arma,ballesta-arma,ballesta-arma,ballesta-arma,ballesta-arma,ballesta-arma,ballesta-arma,ballesta-arma,ballesta-arma,ballesta-arma
node scripts/preparar-imagenes.mjs arte-original/almenas/enemigos-andar.png \
  --salida public/games/almenas/art/dibujos --interior \
  --nombres peon,peon,peon,peon,jinete,jinete,jinete,jinete,caballero,caballero,caballero,caballero
node scripts/preparar-imagenes.mjs arte-original/almenas/enemigos-frente.png \
  --salida public/games/almenas/art/dibujos --interior \
  --nombres peon-frente,peon-frente,peon-frente,peon-frente,jinete-frente,jinete-frente,jinete-frente,jinete-frente,caballero-frente,caballero-frente,caballero-frente,caballero-frente
node scripts/preparar-imagenes.mjs arte-original/almenas/enemigos-espalda.png \
  --salida public/games/almenas/art/dibujos --interior \
  --nombres peon-espalda,peon-espalda,peon-espalda,peon-espalda,jinete-espalda,jinete-espalda,jinete-espalda,jinete-espalda,caballero-espalda,caballero-espalda,caballero-espalda,caballero-espalda
node scripts/preparar-imagenes.mjs arte-original/almenas/torre-arqueros.png \
  --salida public/games/almenas/art/dibujos --interior --nombres arqueros
node scripts/preparar-imagenes.mjs arte-original/almenas/torres-mejoradas.png \
  --salida public/games/almenas/art/dibujos --interior \
  --nombres arqueros-2,ballesta-2,mago-2,bombarda-2,arqueros-3,ballesta-3,mago-3,bombarda-3
node scripts/preparar-imagenes.mjs arte-original/almenas/arquero-angulos.png \
  --salida public/games/almenas/art/dibujos --interior --angulos 5 \
  --nombres arquero,arquero,arquero,arquero,arquero,arquero,arquero,arquero,arquero,arquero,arquero,arquero,arquero,arquero,arquero
node scripts/preparar-imagenes.mjs arte-original/almenas/torre-mago.png \
  --salida public/games/almenas/art/dibujos --interior --nombres mago
node scripts/preparar-imagenes.mjs arte-original/almenas/mago-angulos.png \
  --salida public/games/almenas/art/dibujos --interior --angulos 5 \
  --nombres mago-personaje,mago-personaje,mago-personaje,mago-personaje,mago-personaje,mago-personaje,mago-personaje,mago-personaje,mago-personaje,mago-personaje,mago-personaje,mago-personaje,mago-personaje,mago-personaje,mago-personaje
node scripts/preparar-imagenes.mjs arte-original/almenas/proyectiles.png \
  --salida public/games/almenas/art/dibujos --interior \
  --nombres flecha,virote,hechizo,bala,esquirla,moneda,corazon,estandarte
node scripts/preparar-imagenes.mjs arte-original/almenas/adornos.png \
  --salida public/games/almenas/art/dibujos --interior \
  --nombres arbol,pino,roca,arbusto
node scripts/preparar-imagenes.mjs arte-original/almenas/bombarda-angulos.png \
  --salida public/games/almenas/art/dibujos --interior --angulos 5 \
  --nombres bombarda-canon,bombarda-canon,bombarda-canon,bombarda-canon,bombarda-canon,bombarda-canon,bombarda-canon,bombarda-canon,bombarda-canon,bombarda-canon,bombarda-canon,bombarda-canon,bombarda-canon,bombarda-canon,bombarda-canon
node scripts/preparar-imagenes.mjs arte-original/almenas/explosion.png \
  --salida public/games/almenas/art/dibujos --interior --hoja --union 60 \
  --nombres a,b,c,d
node scripts/preparar-imagenes.mjs arte-original/almenas/torre-escarcha.png \
  --salida public/games/almenas/art/dibujos --interior --nombres escarcha,escarcha-2,escarcha-3
node scripts/preparar-imagenes.mjs arte-original/almenas/hechicera-angulos.png \
  --salida public/games/almenas/art/dibujos --interior --angulos 5 \
  --nombres hechicera,hechicera,hechicera,hechicera,hechicera,hechicera,hechicera,hechicera,hechicera,hechicera,hechicera,hechicera,hechicera,hechicera,hechicera
node scripts/preparar-imagenes.mjs arte-original/almenas/estallido.png \
  --salida public/games/almenas/art/dibujos --interior --hoja --union 60 \
  --nombres a,b,c,d
node scripts/preparar-imagenes.mjs arte-original/almenas/murcielago.png \
  --salida public/games/almenas/art/dibujos --interior --rejilla 4x3 \
  --nombres murcielago,murcielago,murcielago,murcielago,murcielago-frente,murcielago-frente,murcielago-frente,murcielago-frente,murcielago-espalda,murcielago-espalda,murcielago-espalda,murcielago-espalda
node scripts/preparar-imagenes.mjs arte-original/almenas/ariete.png \
  --salida public/games/almenas/art/dibujos --interior --rejilla 4x3 \
  --nombres ariete,ariete,ariete,ariete,ariete-frente,ariete-frente,ariete-frente,ariete-frente,ariete-espalda,ariete-espalda,ariete-espalda,ariete-espalda
node scripts/preparar-imagenes.mjs arte-original/almenas/senor.png \
  --salida public/games/almenas/art/dibujos --interior --rejilla 4x3 \
  --nombres senor,senor,senor,senor,senor-frente,senor-frente,senor-frente,senor-frente,senor-espalda,senor-espalda,senor-espalda,senor-espalda
```

La explosión es la hoja entera sin fondo: sus cuatro fotogramas ya vienen centrados en celdas iguales.

La escarcha, el cañón visto desde arriba y el hielo también están en las hojas, pero no se recortan hasta que el juego los use.

Las texturas del suelo solo se pasan a WebP (calidad 85), y los bordes salen de su hoja con `scripts/preparar-bordes.mjs`; la orden está en [`scripts/README.md`](../../scripts/README.md).
