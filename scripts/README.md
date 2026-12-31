# Herramientas

## `preparar-imagenes.mjs`

Convierte una hoja de dibujos sobre fondo liso, como las que pide [`docs/arte/encargo-agy.md`](../docs/arte/encargo-agy.md), en dibujos sueltos con transparencia, listos para un paquete de arte. Lee PNG, JPG y WebP, y guarda PNG.

```sh
node scripts/preparar-imagenes.mjs arte-original/almenas/torres.png \
  --salida public/games/almenas/art/dibujos \
  --nombres arqueros,ballesta,mago,bombarda,escarcha,castillo --interior
```

Los nombres van en orden de lectura: por filas, de izquierda a derecha. Con `-` se salta un dibujo. Un nombre repetido (`peon,peon,peon,peon`) une esos dibujos en una tira de fotogramas alineados, para usarla con `frames` en `art.json`. Si no hay tantos dibujos como nombres, no guarda nada y dice qué ha encontrado.

| Opción | Por defecto | Para qué |
|---|---|---|
| `--angulos` | — | Para piezas que apuntan. La hoja lleva un ángulo por columna y un fotograma por fila, y todos los dibujos se llaman igual: salen en una tabla con una fila por ángulo, alineada por la peana, para usarla con `angles` y `frames` |
| `--rejilla` | — | Columnas y filas de la hoja, como `4x3`. Los fotogramas de una tira conservan su sitio en la celda, en vez de apoyarse todos abajo: es lo que hace falta para lo que vuela |
| `--hoja` | — | No recorta: guarda la hoja sin fondo y escribe el `frame` de cada dibujo, para copiarlo en `art.json` |
| `--interior` | — | Quita el color del fondo también de dentro de los dibujos: huecos cerrados, como el de un arco con su cuerda, y resplandores. No sirve si el dibujo lleva ese color de verdad |
| `--margen` | 4 | Píxeles transparentes alrededor de cada recorte |
| `--tolerancia` | 60 | Cuánto puede variar el color del fondo. Súbela si quedan restos; bájala si se come el dibujo |
| `--union` | 3 % de la hoja | Distancia máxima entre las piezas de un mismo dibujo, como un orbe flotando sobre su torre |

El fondo tiene que ser verde o magenta puros. Sin `--interior`, solo se quita lo que se alcanza desde el borde de la hoja.

## Bordes del suelo

```sh
node scripts/preparar-bordes.mjs arte-original/almenas/suelo-bordes.png --salida public/games/almenas/art/dibujos \
  --marco borde-camino:75,675,450,26 --marco borde-empedrado:675,675,450,26 --marco borde-agua:1275,675,450,29
```

Cada marco va como `nombre:x,y,lado,grosor`, en píxeles de la hoja.
