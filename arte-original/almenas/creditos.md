# Créditos del arte de «Almenas»

| Hoja | Generador | Fecha | Texto usado |
|---|---|---|---|
| `torres.png` | Gemini, en la web | 2026-12-30 | El de `torres.png` en [`docs/arte/encargo-agy.md`](../../docs/arte/encargo-agy.md), con el estilo común y fondo verde |

Los dibujos sueltos salen de estas hojas con [`scripts/preparar-imagenes.mjs`](../../scripts/README.md):

```sh
node scripts/preparar-imagenes.mjs arte-original/almenas/torres.png \
  --salida public/games/almenas/art/dibujos --interior \
  --nombres arqueros,ballesta,mago,-,-,castillo
```

La bombarda y la escarcha también están en la hoja, pero no se recortan hasta que el juego tenga esas torres.
