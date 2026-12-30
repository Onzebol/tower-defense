# Créditos del arte de «Almenas»

| Hoja | Generador | Fecha | Texto usado |
|---|---|---|---|
| `torres.png` | Gemini, en la web | 2026-12-30 | El de `torres.png` en [`docs/arte/encargo-agy.md`](../../docs/arte/encargo-agy.md), con el estilo común y fondo verde |
| `piezas.png` | Gemini, en la web | 2026-12-30 | El de `piezas.png`, en el mismo encargo, sin el estilo común |
| `enemigos-andar.png` | Gemini, en la web | 2026-12-30 | El de `enemigos-andar.png`, en el mismo encargo, sin el estilo común |

Los dibujos sueltos salen de estas hojas con [`scripts/preparar-imagenes.mjs`](../../scripts/README.md):

```sh
node scripts/preparar-imagenes.mjs arte-original/almenas/torres.png \
  --salida public/games/almenas/art/dibujos --interior \
  --nombres arqueros,-,mago,-,-,castillo
node scripts/preparar-imagenes.mjs arte-original/almenas/piezas.png \
  --salida public/games/almenas/art/dibujos --interior \
  --nombres ballesta,ballesta-arma,-,-
node scripts/preparar-imagenes.mjs arte-original/almenas/enemigos-andar.png \
  --salida public/games/almenas/art/dibujos --interior \
  --nombres peon,peon,peon,peon,jinete,jinete,jinete,jinete,caballero,caballero,caballero,caballero
```

La bombarda, con su cañón suelto, y la escarcha también están en las hojas, pero no se recortan hasta que el juego tenga esas torres.
