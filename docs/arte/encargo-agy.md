# Encargo para agy: imágenes de «Almenas»

Este fichero contiene todo lo necesario. Lo lee y lo ejecuta `agy`, abierto en la carpeta raíz del repo:

> Lee `docs/arte/encargo-agy.md` y haz lo que pide.

## Tu tarea

Genera **trece hojas de dibujos** con tu herramienta de generación de imágenes y guárdalas como PNG en `arte-original/almenas/`, en la raíz del repo. Crea la carpeta si no existe.

| Fichero | Contenido | Cuadrícula | Fondo |
|---|---|---|---|
| `torres.png` | 5 torres y el castillo | 2 filas × 3 columnas | Verde `#00FF00` |
| `piezas.png` | Ballesta y cañón sueltos, y sus torres vacías | 2 filas × 2 columnas | Verde `#00FF00` |
| `enemigos-andar.png` | 3 enemigos, con 4 fotogramas cada uno | 3 filas × 4 columnas | Verde `#00FF00` |
| `enemigos-frente.png` | Los mismos 3 enemigos andando, de frente | 3 filas × 4 columnas | Verde `#00FF00` |
| `enemigos-espalda.png` | Los mismos 3 enemigos andando, de espaldas | 3 filas × 4 columnas | Verde `#00FF00` |
| `ballesta-angulos.png` | La ballesta en 5 ángulos, con 3 fotogramas de disparo | 3 filas × 5 columnas | Verde `#00FF00` |
| `torre-arqueros.png` | La torre de arqueros con la plataforma vacía | 1 dibujo | Verde `#00FF00` |
| `arquero-angulos.png` | El arquero en 5 ángulos, con 3 fotogramas de disparo | 3 filas × 5 columnas | Verde `#00FF00` |
| `torre-mago.png` | La torre del mago con la plataforma vacía | 1 dibujo | Verde `#00FF00` |
| `torres-mejoradas.png` | Las cuatro torres vacías, en nivel 2 y en nivel 3 | 2 filas × 4 columnas | Verde `#00FF00` |
| `torre-escarcha.png` | La torre de escarcha vacía, en sus tres niveles | 1 fila × 3 columnas | Verde `#00FF00` |
| `hechicera-angulos.png` | La hechicera en 5 ángulos, con 3 fotogramas de disparo | 3 filas × 5 columnas | Verde `#00FF00` |
| `estallido.png` | El estallido de hielo en 4 fotogramas | 1 fila × 4 columnas | Verde `#00FF00` |
| `murcielago.png` | El murciélago volando de lado, de frente y de espaldas, con 4 fotogramas de aleteo | 3 filas × 4 columnas | Verde `#00FF00` |
| `ariete.png` | El ariete rodando de lado, de frente y de espaldas, con 4 fotogramas | 3 filas × 4 columnas | Verde `#00FF00` |
| `senor.png` | El señor de la guerra andando de lado, de frente y de espaldas, con 4 fotogramas | 3 filas × 4 columnas | Verde `#00FF00` |
| `mago-angulos.png` | El mago en 5 ángulos, con 3 fotogramas de hechizo | 3 filas × 5 columnas | Verde `#00FF00` |
| `enemigos.png` | 6 enemigos quietos | 2 filas × 3 columnas | Verde `#00FF00` |
| `adornos.png` | 4 adornos del terreno | 2 filas × 2 columnas | Magenta `#FF00FF` |
| `proyectiles.png` | 5 proyectiles y 3 iconos | 2 filas × 4 columnas | Verde `#00FF00` |

## Normas

- Las imágenes tienen que salir de un generador de imágenes. No las sustituyas por dibujos hechos con código, SVG ni imágenes descargadas.
- No toques ningún otro fichero del repo, no cambies de rama y no hagas commits.
- No recortes las hojas ni quites el fondo: de eso se encarga otra herramienta.
- Usa la mayor resolución que permita el generador, con formato apaisado 3:2 para las hojas de 2×3, cuadrado para las de 2×2, 4:3 para las de 3×4 y 2:1 (o lo más parecido) para la de 2×4.
- `torres.png` ya está hecha: no la repitas. Si el generador admite una imagen de referencia, úsala como referencia de estilo para las demás.
- Diseños originales: no copies personajes ni edificios de juegos existentes.
- Si el generador falla por cuota o por otro motivo, para y di qué hojas faltan y el error exacto.

## Textos para el generador

Cada petición es el texto de la hoja seguido del **estilo común**, con el color de fondo que indica la tabla en lugar de `BACKGROUND_COLOR`. Las hojas 3, 4 y 7 a 13 ya lo llevan todo: van sin el estilo común.

### Estilo común

```
Art style: vibrant stylized cartoon art for a casual mobile strategy game, chunky exaggerated proportions, bold clean shapes, smooth cel shading with soft highlights, thick dark outlines, saturated cheerful colors, three-quarter top-down view (seen from above and slightly from the front), consistent light from the top-left. Original designs.

Every item is centered in its own cell with generous empty margin, fully visible, nothing overlapping or touching. Items must read clearly when shrunk to 64 pixels: big simple shapes, few small details.

Background: one perfectly uniform flat pure BACKGROUND_COLOR across the whole image, no gradient, no texture, no shadows on the background. The background color must not appear anywhere in the items. No text, no labels, no numbers, no frames, no grid lines.
```

### 1. `torres.png` — fondo `green #00FF00`

```
Game asset sprite sheet with 6 separate medieval fantasy tower-defense buildings in a clean grid of 2 rows by 3 columns, evenly spaced.

The buildings belong to the player's army: light grey stone with blue accents. Each tower stands on a small round grey stone base of the same size. No grass, no ground plane.

In reading order:
1. Archer tower: tall round light stone tower with a wooden roofed lookout, a blue banner, a bow and a quiver on top.
2. Ballista tower: low stone-and-timber platform with one very large wooden ballista on top, loaded with a heavy bolt.
3. Mage tower: slender wizard spire with a purple conical roof with gold stars and a glowing violet crystal orb on its tip.
4. Cannon tower: squat sturdy stone bastion with a big black iron cannon on top and a pile of cannonballs.
5. Frost tower: icy pale-blue crystal tower with a snow-capped roof and sharp frozen shards.
6. Royal castle keep, larger than the towers: proud light stone castle with a big wooden gate facing the viewer, two side turrets with blue cone roofs and blue flags.
```

### 2. `enemigos.png` — fondo `green #00FF00`

```
Game asset sprite sheet with 6 separate enemy units of a red-and-dark-steel invading army, in a clean grid of 2 rows by 3 columns, evenly spaced, all facing right, in a walking pose. No shadows under them.

In reading order:
1. Footman: small soldier with a round helmet, red tunic, wooden shield and short spear.
2. Rider: light scout on a galloping brown horse, red plume.
3. Armored knight: bulky knight in heavy dark steel plate with a tower shield and a sword, red plume.
4. Bat: big purple bat with spread wings, flying.
5. Battering ram: wooden siege ram on four wheels with a small protective roof and an iron ram head.
6. Warlord: huge intimidating knight commander with a horned helmet, a red cape and a giant two-handed sword.
```

### 3. `adornos.png` — fondo `magenta #FF00FF`

Con la torre de arqueros adjunta como referencia de estilo y de cámara.

```
Game asset sprite sheet with 4 separate small nature props in a clean grid of 2 rows by 2 columns, evenly spaced.

The attached image is only the reference for art style and camera: same thick dark outlines, same smooth cel shading, same three-quarter top-down view. Do NOT draw the towers: only the props listed below.

In reading order:
1. Round leafy green tree with a short brown trunk.
2. Dark green pine tree with a short brown trunk.
3. Grey boulder with a little moss.
4. Round low green bush with a few small white and yellow flowers.

Camera: three-quarter top-down view, seen from the front and from above, about 45 degrees, the same for all 4 props.

Art style: vibrant stylized cartoon art for a casual mobile strategy game, chunky proportions, bold clean shapes, saturated colors, consistent light from the top-left. Each prop must be recognizable at 48 pixels: big simple shapes, no individual leaves, few small details.

Background: one perfectly uniform flat pure magenta #FF00FF across the whole image. No pink, purple or magenta in the props. No ground, no grass, no soil under the props, no shadows on the ground, no glow, no text, no numbers, no grid lines. Every prop is fully visible, with generous empty margin, and none of them touch. Aspect ratio 1:1.
```

### 4. `proyectiles.png` — fondo `green #00FF00`

Con `arquero-angulos.png` y `ballesta-angulos.png` adjuntas como referencia.

```
Game asset sprite sheet with 8 separate small items in a clean grid of 2 rows by 4 columns, evenly spaced.

The attached images are the reference for art style: same thick dark outlines, same colors, same smooth cel shading. The arrow must match the one used by the archer, and the bolt must match the one loaded in the ballista. Do NOT draw the archer or the ballista: only the items listed below.

The five projectiles (items 1 to 5) are seen exactly from the side, perfectly horizontal, pointing to the right.

In reading order:
1. Wooden arrow with a steel head and white feathers, pointing right. Short and thick, so it reads well when small.
2. Heavy ballista bolt, much thicker than the arrow, with a thick wooden shaft, a big wide iron head and white feathers, pointing right.
3. Violet magic bolt: a solid bright violet energy ball with a nearly white center and a short solid flame-shaped tail to the left, flying right. Crisp hard edges.
4. Round black iron cannonball with a highlight.
5. Pale-blue ice shard, long and sharp, pointing right.
6. Shiny gold coin with a simple crown on it, seen from the front.
7. Glossy red heart.
8. Red war banner with a dark steel emblem, on a wooden pole.

Art style: vibrant stylized cartoon art for a casual mobile strategy game, chunky exaggerated proportions, bold clean shapes, saturated colors, consistent light from the top-left. Each item must be recognizable at 24 pixels: big simple shapes, almost no small details.

Background: one perfectly uniform flat pure green #00FF00 across the whole image. No glow, no halo, no sparkles, no transparency, no blur, no motion lines, no shadows, no text, no numbers, no grid lines. Every item is fully visible, with generous empty margin, and none of them touch. Aspect ratio 2:1 or the closest wide format.
```

### 5. `piezas.png` — fondo `green #00FF00`

Las piezas que giran van sueltas y vistas desde arriba, para que puedan apuntar a cualquier lado. Aquí no se aplica la vista de tres cuartos del estilo común a los dibujos 2 y 4.

```
Game asset sprite sheet with 4 separate items in a clean grid of 2 rows by 2 columns, evenly spaced.

In reading order:
1. The same ballista tower as in the reference sheet, same view, but WITHOUT the ballista: its round wooden top platform is completely empty and flat.
2. Only the wooden ballista weapon, without tower or base, seen from directly above (top-down view), loaded with a bolt, pointing exactly to the right.
3. The same cannon tower as in the reference sheet, same view, but WITHOUT the cannon and cannonballs: its round top is completely empty and flat.
4. Only the black iron cannon, without tower or base, seen from directly above (top-down view), pointing exactly to the right.
```

### 6. `enemigos-andar.png` — fondo `green #00FF00`

```
Game asset animation sprite sheet: 3 characters, one per row, each with 4 frames of its walk cycle, in a clean grid of 3 rows by 4 columns, evenly spaced. All face right. Within a row it is exactly the same character with the same size, colors and equipment; only the legs, arms and body bounce change between frames. No shadows, no ground, no glow.

Row 1: footman, small soldier with a round helmet, red tunic, wooden shield and short spear. Walk cycle: left leg forward, legs together, right leg forward, legs together.
Row 2: rider, light scout with a red plume on a brown horse. Gallop cycle in 4 frames.
Row 3: armored knight, bulky, heavy dark steel plate, tower shield, sword, red plume. Heavy walk cycle in 4 frames.
```

### 7. `enemigos-frente.png` — fondo `green #00FF00`

Con `enemigos-andar.png` adjunta como referencia.

```
Game asset animation sprite sheet: the same 3 characters as in the attached reference sheet, now seen from the FRONT, walking straight toward the viewer. One character per row, each with 4 frames of its walk cycle, in a clean grid of 3 rows by 4 columns, evenly spaced. Keep exactly the same art style, colors, equipment, proportions and head-to-feet height as in the reference. Not in profile and not turned to a side: face, chest and both feet point at the viewer, seen slightly from above. Within a row only the legs, arms and body bounce change between frames. Weapons are held upright and close to the body. No shadows, no ground, no glow, no text, no grid lines.

Row 1: footman, small soldier with a round helmet, red tunic, wooden shield and short spear. Walk cycle: left leg forward, legs together, right leg forward, legs together.
Row 2: rider with a red plume on a brown horse, both facing the viewer: the horse's head and chest in front, the rider above. Gallop cycle in 4 frames.
Row 3: armored knight, bulky, heavy dark steel plate, tower shield, sword, red plume. Heavy walk cycle in 4 frames: left leg forward, legs together, right leg forward, legs together.

Background: one perfectly uniform flat pure green #00FF00 across the whole image. Every drawing is fully visible, with generous empty margin, and none of them touch. Aspect ratio 4:3.
```

### 8. `enemigos-espalda.png` — fondo `green #00FF00`

Con `enemigos-andar.png` adjunta como referencia.

```
Game asset animation sprite sheet: the same 3 characters as in the attached reference sheet, now seen from BEHIND, walking straight away from the viewer. One character per row, each with 4 frames of its walk cycle, in a clean grid of 3 rows by 4 columns, evenly spaced. Keep exactly the same art style, colors, equipment, proportions and head-to-feet height as in the reference. Not in profile and not turned to a side: only their backs are visible, no faces, seen slightly from above. Within a row only the legs, arms and body bounce change between frames. Weapons are held upright and close to the body. No shadows, no ground, no glow, no text, no grid lines.

Row 1: footman, small soldier with a round helmet, red tunic, wooden shield and short spear. Walk cycle: left leg forward, legs together, right leg forward, legs together.
Row 2: rider with a red plume on a brown horse, both seen from behind: the horse's rump and tail in front, the rider's back above. Gallop cycle in 4 frames.
Row 3: armored knight, bulky, heavy dark steel plate, tower shield, sword, red plume. Heavy walk cycle in 4 frames: left leg forward, legs together, right leg forward, legs together.

Background: one perfectly uniform flat pure green #00FF00 across the whole image. Every drawing is fully visible, with generous empty margin, and none of them touch. Aspect ratio 4:3.
```

### 9. `ballesta-angulos.png` — fondo `green #00FF00`

Con la fila de arriba de `piezas.png` adjunta como referencia: la plataforma vacía y el arma. Sirve de modelo para las demás torres: una columna por ángulo y una fila por fotograma.

```
Game asset animation sprite sheet of ONE wooden ballista weapon, seen from 5 different angles, in a clean grid of 3 rows by 5 columns, evenly spaced, 15 drawings in total.

The attached image is the reference. On the left is the tower platform where the ballista will stand; on the right, the ballista. Draw ONLY the ballista: no tower, no platform, no stone. Keep the same wood, iron fittings, colors and thick dark outlines as the reference ballista, mounted on a small, low, round iron swivel base.

IMPORTANT, perspective: do not draw it flat from directly above as in the reference. Use the same three-quarter top-down camera as the platform on the left: seen from the front and from above, about 45 degrees. The camera never moves; only the ballista rotates on its swivel base. The swivel base stays the same size and in the same position within every cell.

Columns, the direction the bolt points on screen:
Column 1: straight up, away from the viewer; we see the ballista from behind.
Column 2: diagonally up and to the right.
Column 3: exactly to the right, side view.
Column 4: diagonally down and to the right.
Column 5: straight down, toward the viewer; we see the ballista from the front.

Rows, the shooting animation, with the same 5 angles in every row:
Row 1, loaded: string pulled back, bow arms bent, a heavy bolt with a big iron head in place.
Row 2, just fired: NO bolt, string snapped forward and straight, bow arms relaxed and open.
Row 3, reloading: NO bolt, string pulled halfway back, bow arms slightly bent.

It is exactly the same ballista in all 15 drawings, at the same scale. Only the angle changes between columns, and only the string, bow arms and bolt change between rows.

Art style: vibrant stylized cartoon art for a casual mobile strategy game, chunky proportions, bold clean shapes, smooth cel shading, consistent light from the top-left. It must read clearly at 64 pixels.

Background: one perfectly uniform flat pure green #00FF00 across the whole image, also visible through the gaps between the string and the bow. No shadows, no ground, no glow, no motion lines, no text, no numbers, no grid lines. Every drawing is fully visible, with generous empty margin, and none of them touch. Aspect ratio 5:3 or the closest wide format.
```

### 10. `torre-arqueros.png` — fondo `green #00FF00`

Con la torre de arqueros de `torres.png` a la izquierda y la plataforma vacía de `piezas.png` a la derecha, en una sola imagen de referencia.

```
Game asset: ONE medieval archer tower, a single drawing centered in the image.

The attached image is the reference. On the left is the current archer tower; on the right, another tower of the same game with an open platform. Draw the tower on the left, redesigned with an open top like the one on the right.

Keep from the left tower: tall round light grey stone body, small arched windows, wooden door, blue banner with gold trim, and the round grey stone base on the ground.

Change the top: NO roof, NO wooden posts, NO bow, NO quiver. The top is a wide, open, round wooden floor, completely empty and flat, a little wider than the stone body, held by wooden brackets. Around it, a LOW stone battlement with blue caps: the front part must be low, so that a soldier standing in the center of the floor would be visible from the feet up. The whole floor is clearly visible from above.

Same three-quarter top-down camera as the reference: seen from the front and from above, about 45 degrees. The tower is symmetrical and centered. It is a tall tower, clearly taller and slimmer than the one on the right.

Art style: exactly as in the reference. Vibrant stylized cartoon art for a casual mobile strategy game, chunky proportions, bold clean shapes, smooth cel shading, thick dark outlines, consistent light from the top-left. It must read clearly at 64 pixels.

Background: one perfectly uniform flat pure green #00FF00. No people, no weapons, no shadows on the background, no grass, no ground, no glow, no text. The tower is fully visible, with generous empty margin. Aspect ratio 1:1.
```

### 11. `arquero-angulos.png` — fondo `green #00FF00`

Con dos referencias, en este orden: el lancero de frente, de perfil y de espaldas, y `ballesta-angulos.png`.

```
Game asset animation sprite sheet of ONE archer, seen from 5 different angles, in a clean grid of 3 rows by 5 columns, evenly spaced, 15 drawings in total.

First attached image: the art style and body proportions to follow (big head, short chunky body, thick dark outlines). That soldier belongs to the enemy army. Do NOT copy his red tunic, helmet, spear or shield.
Second attached image: the layout to follow. Use exactly the same grid, the same 5 angles and the same camera, but with the archer instead of the ballista.

The archer belongs to the player's blue army: blue hood and blue tunic with gold trim, brown leather belt, gloves and boots, a quiver with white-feathered arrows on the back, and a big wooden longbow. Friendly, determined face. No helmet, no shield, no red.

Columns, the direction the archer aims on screen:
Column 1: straight up, away from the viewer; we see the archer's back and quiver.
Column 2: diagonally up and to the right; seen from behind and from the side.
Column 3: exactly to the right, side view.
Column 4: diagonally down and to the right; face and chest partly visible.
Column 5: straight down, toward the viewer; seen from the front.

Rows, the shooting animation, with the same 5 angles in every row:
Row 1, aiming: bow raised toward the target, string fully drawn, arrow in place.
Row 2, just released: bow still raised, string straight, NO arrow on the bow, drawing hand open next to the face.
Row 3, reloading: bow lowered a little, string straight, the other hand reaching back to take an arrow from the quiver.

It is exactly the same archer in all 15 drawings, with the same size, colors and equipment. The archer stands still: both feet are planted, slightly apart, and stay in the same position within every cell in all rows and columns. Only the body angle changes between columns, and only the arms, bow and arrow change between rows.

Camera: three-quarter top-down view, seen from the front and from above, about 45 degrees. The camera never moves; only the archer turns.

It must read clearly at 48 pixels: big head, big bow, thick bow string, few small details.

Background: one perfectly uniform flat pure green #00FF00 across the whole image, also visible between the bow and the string. No green on the archer. No shadows, no ground, no platform, no glow, no motion lines, no text, no numbers, no grid lines. Every drawing is fully visible, with generous empty margin, and none of them touch. Aspect ratio 5:3 or the closest wide format.
```

### 12. `torre-mago.png` — fondo `green #00FF00`

Con la torre del mago de `torres.png` a la izquierda y `torre-arqueros.png` a la derecha, en una sola imagen de referencia.

```
Game asset: ONE medieval wizard tower, a single drawing centered in the image.

The attached image is the reference. On the left is the current wizard tower; on the right, another tower of the same game with an open platform. Draw the tower on the left, redesigned with an open top like the one on the right.

Keep from the left tower: slender round light stone body, small arched windows with purple frames, blue stone bands, blue arched wooden door, and the round grey stone base on the ground.

Change the top: NO roof, NO small side turret, NO crystal orb. The top is a wide, open, round floor of purple stone tiles with a simple gold star inlaid in the center, completely empty and flat, a little wider than the stone body. Around it, a LOW stone battlement with purple caps and gold trim: the front part must be low, so that a wizard standing in the center of the floor would be visible from the feet up. The whole floor is clearly visible from above. A purple banner with a gold star hangs on the front of the body.

Same three-quarter top-down camera as the reference: seen from the front and from above, about 45 degrees. The tower is symmetrical and centered, a little taller and slimmer than the one on the right.

Art style: exactly as in the reference. Vibrant stylized cartoon art for a casual mobile strategy game, chunky proportions, bold clean shapes, smooth cel shading, thick dark outlines, consistent light from the top-left. It must read clearly at 64 pixels.

Background: one perfectly uniform flat pure green #00FF00. No people, no shadows on the background, no grass, no ground, no glow, no sparkles, no text. The tower is fully visible, with generous empty margin. Aspect ratio 1:1.
```

### 13. `mago-angulos.png` — fondo `green #00FF00`

Con `arquero-angulos.png` adjunta como referencia.

```
Game asset animation sprite sheet of ONE wizard, seen from 5 different angles, in a clean grid of 3 rows by 5 columns, evenly spaced, 15 drawings in total.

The attached sheet is the reference. Use exactly the same grid, the same 5 angles, the same camera, the same art style, the same body proportions and the same character height, but with a wizard instead of the archer. Do not copy the archer's clothes, bow or quiver.

The wizard belongs to the same army: long purple robe with gold trim and a few gold stars, blue sash, big pointed purple hat with a wide brim, long white beard, brown boots visible under the robe, and a tall wooden staff with a round violet crystal on top. Wise, determined face.

Columns, the direction the wizard aims on screen:
Column 1: straight up, away from the viewer; we see the wizard's back.
Column 2: diagonally up and to the right; seen from behind, three-quarter back view, the face is NOT visible.
Column 3: exactly to the right, side view.
Column 4: diagonally down and to the right; face and beard partly visible.
Column 5: straight down, toward the viewer; seen from the front.

Rows, the spell animation, with the same 5 angles in every row:
Row 1, charging: staff held upright and close to the body, free hand raised over the crystal, crystal bright violet.
Row 2, casting: staff thrust forward toward the target with the arm fully extended, robe sleeves pushed back, crystal almost white.
Row 3, recovering: staff lowered halfway, free hand down, crystal dark violet.

It is exactly the same wizard in all 15 drawings, with the same size, colors and equipment. The wizard stands still: both feet are planted and stay in the same position within every cell in all rows and columns, and the staff never touches the ground. Only the body angle changes between columns, and only the arms, staff and crystal color change between rows.

Camera: three-quarter top-down view, seen from the front and from above, about 45 degrees. The camera never moves; only the wizard turns.

It must read clearly at 48 pixels: big hat, big crystal, few small details.

Background: one perfectly uniform flat pure green #00FF00 across the whole image. No green on the wizard. The spell itself is NOT drawn: no magic rays, no sparkles, no glow around the crystal. No shadows, no ground, no platform, no text, no numbers, no grid lines. Every drawing is fully visible, with generous empty margin, and none of them touch. Aspect ratio 5:3 or the closest wide format.
```

### 14. `bombarda-angulos.png` — fondo `green #00FF00`

Con la plataforma de piedra de `piezas.png` y la bombarda de `torres.png` adjuntas en una sola imagen.

```
Game asset animation sprite sheet of ONE medieval cannon, seen from 5 different angles, in a clean grid of 3 rows by 5 columns, evenly spaced, 15 drawings in total.

The attached image is the reference. On the left is the tower where the cannon will stand; on the right, the cannon. Draw ONLY the cannon: no tower, no stone floor, no pile of cannonballs. Keep the same black iron barrel, wooden carriage with small wheels, colors and thick dark outlines, mounted on a small, low, round iron swivel base.

Camera: three-quarter top-down view, the same as the tower on the left, seen from the front and from above, about 45 degrees. Not flat from directly above. The camera never moves; only the cannon rotates on its swivel base. The swivel base has the same size and the same position within every cell.

Columns, the direction the muzzle points on screen:
Column 1: straight up, away from the viewer; we see the cannon from behind.
Column 2: diagonally up and to the right.
Column 3: exactly to the right, side view.
Column 4: diagonally down and to the right.
Column 5: straight down, toward the viewer; we see the muzzle from the front.

Rows, the shooting animation, with the same 5 angles in every row:
Row 1, ready: barrel fully forward.
Row 2, firing: barrel pushed back in recoil, with a short, solid, hard-edged orange and yellow flame at the muzzle.
Row 3, recovering: barrel halfway back, NO flame.

It is exactly the same cannon in all 15 drawings, at the same scale. Only the angle changes between columns. Between rows only the barrel and the flame change: the carriage, wheels and swivel base do not move.

Art style: vibrant stylized cartoon art for a casual mobile strategy game, chunky proportions, bold clean shapes, smooth cel shading, consistent light from the top-left. It must read clearly at 64 pixels.

Background: one perfectly uniform flat pure green #00FF00 across the whole image. No green on the cannon. No smoke, no sparks, no glow, no shadows, no ground, no motion lines, no text, no numbers, no grid lines. Every drawing is fully visible, with generous empty margin, and none of them touch. Aspect ratio 5:3 or the closest wide format.
```

### 15. `explosion.png` — fondo `green #00FF00`

```
Game asset animation sprite sheet: ONE cartoon cannonball explosion in 4 frames, in a single row of 4 equal cells, evenly spaced.

Frame 1: small, bright yellow and white burst with short pointed spikes.
Frame 2: large round orange and yellow fireball, the biggest frame.
Frame 3: same size, breaking into chunky dark orange and grey puffs, with an open center.
Frame 4: a few small separate grey puffs in a ring, almost gone.

All frames are centered on the same point of their cell and roughly circular, seen from above at about 45 degrees.

Art style: vibrant stylized cartoon art for a casual mobile strategy game, thick dark outlines, bold clean shapes, smooth cel shading, saturated colors. Solid opaque shapes with crisp hard edges. It must read clearly at 64 pixels.

Background: one perfectly uniform flat pure green #00FF00 across the whole image. No transparency, no blur, no glow, no halo, no thin sparks, no cannonball, no ground, no shadows, no text, no numbers, no grid lines. Every frame is fully visible, with generous empty margin, and none of them touch. Aspect ratio 4:1 or the closest wide format.
```

### 16. `suelo-hierba.png` — textura sin costura, sin fondo

```
Seamless tileable game texture of short grass, seen exactly from directly above, perfectly flat, like a carpet. It fills the whole image edge to edge.

Soft patches of two or three close shades of fresh medium green, with a few small simple grass tufts and very few tiny clover leaves, evenly scattered. No area stands out from the rest, so the repetition is not noticeable.

Low contrast and calm: colorful game characters and towers will stand on top and must be easy to see.

Art style: vibrant stylized cartoon art for a casual mobile strategy game, hand-painted look, bold clean simple shapes, smooth cel shading, no outlines.

The left edge continues perfectly into the right edge, and the top edge into the bottom edge. Even flat lighting. No perspective, no horizon, no shadows, no light gradient, no vignette, no border, no path, no flowers, no rocks, no trees, no tiles, no grid lines, no text. Square image, aspect ratio 1:1.
```

### 17. `suelo-camino.png` — textura sin costura, sin fondo

```
Seamless tileable game texture of a packed dirt road surface, seen exactly from directly above, perfectly flat. It fills the whole image edge to edge with dirt: do NOT draw a road with sides, only its surface.

Warm light sandy brown, with soft patches of two or three close shades, a few small flat pebbles and a few short subtle cracks, evenly scattered. No wheel tracks and no direction, because the road turns corners. No area stands out from the rest, so the repetition is not noticeable.

Low contrast and calm: colorful game characters will walk on top and must be easy to see.

Art style: vibrant stylized cartoon art for a casual mobile strategy game, hand-painted look, bold clean simple shapes, smooth cel shading, no thick outlines.

The left edge continues perfectly into the right edge, and the top edge into the bottom edge. Even flat lighting. No perspective, no horizon, no shadows, no light gradient, no vignette, no border, no grass, no footprints, no big rocks, no tiles, no grid lines, no text. Square image, aspect ratio 1:1.
```

### 18. `suelo-empedrado.png` — textura sin costura, sin fondo

```
Seamless tileable game texture of old medieval cobblestone paving, seen exactly from directly above, perfectly flat. It fills the whole image edge to edge.

Rounded irregular light grey stones of similar size, packed closely, with thin slightly darker joints and a few small tufts of moss, evenly scattered. No rows, no pattern and no direction. No area stands out from the rest, so the repetition is not noticeable.

Low contrast and calm: colorful game characters and towers will stand on top and must be easy to see.

Art style: vibrant stylized cartoon art for a casual mobile strategy game, hand-painted look, bold clean simple shapes, smooth cel shading, no thick outlines.

The left edge continues perfectly into the right edge, and the top edge into the bottom edge. Even flat lighting. No perspective, no horizon, no shadows, no light gradient, no vignette, no border, no grid lines, no text. Square image, aspect ratio 1:1.
```

### 19. `suelo-agua.png` — textura sin costura, sin fondo

```
Seamless tileable game texture of calm shallow river water, seen exactly from directly above, perfectly flat. It fills the whole image edge to edge with water: no shore and no banks.

Clear medium blue with soft patches of two or three close shades and a few short curved lighter ripple lines, evenly scattered. No waves, no foam and no direction. No area stands out from the rest, so the repetition is not noticeable.

Low contrast and calm.

Art style: vibrant stylized cartoon art for a casual mobile strategy game, hand-painted look, bold clean simple shapes, smooth cel shading, no outlines.

The left edge continues perfectly into the right edge, and the top edge into the bottom edge. Even flat lighting. No perspective, no horizon, no sky reflection, no sun glare, no shadows, no light gradient, no vignette, no border, no fish, no plants, no rocks, no text. Square image, aspect ratio 1:1.
```

### 20. `suelo-bordes.png` — fondo `magenta #FF00FF`

Con las texturas del camino, el empedrado y el agua de referencia.

```
Game asset: terrain tileset sheet for a 2D top-down strategy game. 6 separate shapes in a clean grid of 3 columns by 2 rows, evenly spaced.

The three attached images are the surface textures: dirt, cobblestone and water. Fill the shapes with exactly those textures: same colors, same drawing style, same scale of details.

Columns, one surface each:
Column 1: dirt path, with a border of darker packed earth and a thin dark brown outline.
Column 2: cobblestone, with a border of small flat edging stones and a thin dark grey outline.
Column 3: water, with a sandy shore border, a thin line of white foam where the water meets the sand, and a thin brown outline outside.

Rows, the same two shapes for every surface:
Row 1: a SOLID SQUARE completely filled with the surface, with the border along its 4 sides and 4 rounded corners.
Row 2: a SQUARE RING, like a picture frame: same outer size as the solid square, with a square hole exactly in the center. The hole is one third of the total width. The border runs along the outer sides AND along the sides of the hole. The outer corners and the hole corners are rounded.

Very important: all sides are perfectly straight, horizontal or vertical, never wavy. The border has exactly the same width on every side of every shape. The corners are small quarter circles, all with the same radius. All 6 shapes have exactly the same outer size and are perfectly aligned in rows and columns.

View: exactly from above, completely flat, like a floor plan. No perspective, no height, no walls, no thickness, no shadows, no light gradient.

Art style: vibrant stylized cartoon art for a casual mobile strategy game, thick clean outlines, smooth cel shading, few small details.

Background: one perfectly uniform flat pure magenta #FF00FF across the whole image, also inside the holes of the rings. No grass. No pink or magenta in the shapes. No glow, no blur, no text, no numbers, no grid lines. Every shape is fully visible, with generous empty margin, and none of them touch. Aspect ratio 3:2.
```

### 21. `torres-mejoradas.png` — fondo `green #00FF00`

Con las cuatro torres vacías, en una sola imagen de referencia.

```
Game asset sprite sheet: 8 medieval towers in a clean grid of 2 rows by 4 columns, evenly spaced.

The attached image is the reference: the 4 basic towers of the game, all with an EMPTY open platform on top. Draw the upgraded versions of these same 4 towers, in the same order from left to right.

Row 1: level 2 of each tower, reinforced.
Row 2: level 3 of each tower, the richest and most powerful.

Column 1, archer tower: level 2 adds a wide iron band and a second blue banner. Level 3 adds gold trim on the battlements, gold-edged blue banners and small round shields on the wall.
Column 2, ballista tower: level 2 replaces the wooden posts with thicker posts with iron plates. Level 3 has full stone walls with iron corners, gold rivets and a blue banner.
Column 3, wizard tower: level 2 adds purple crystals on the wall and a gold band. Level 3 adds larger glowing-looking violet crystals, gold star ornaments and gold window frames.
Column 4, cannon tower: level 2 adds a second thick iron band and iron plates. Level 3 has dark iron armor plates, gold rivets and gold trim on the blue blocks.

Very important: every tower keeps EXACTLY the same silhouette proportions as in the reference: same total height, same width, same round stone base on the ground, same platform at the same height, same size and same tilt. Ornaments stay on the wall and on the battlements. Nothing rises above the battlements. The platform floor is completely empty and flat: no people, no weapons, no crystals, no flags on it.

Same three-quarter top-down camera as the reference: seen from the front and from above, about 45 degrees. Each tower is symmetrical and centered in its cell. The level must be clear at a glance even at 64 pixels: level 2 looks iron and solid, level 3 looks gold and rich.

Art style: identical to the reference. Vibrant stylized cartoon art for a casual mobile strategy game, thick dark outlines, bold clean shapes, smooth cel shading, saturated colors.

Background: one perfectly uniform flat pure green #00FF00 across the whole image. No green on the towers. No shadows on the background, no grass, no ground, no glow, no sparkles, no text, no numbers, no grid lines. Every tower is fully visible, with generous empty margin, and none of them touch. Aspect ratio 16:9 or the closest wide format.
```

### 22. `torre-escarcha.png` — fondo `green #00FF00`

Con la torre de escarcha de `torres.png` y los tres niveles del mago, en una sola imagen, de referencia.

```
Game asset sprite sheet: 3 upgrade levels of ONE medieval frost tower, in a single row of 3 equal cells, evenly spaced.

The attached image is the reference. On the far left is the current frost tower. The 3 towers on the right are the 3 levels of another tower of the same game: they show the camera, the open platform and how much a tower changes per level. Draw the frost tower on the left, redesigned with an EMPTY open platform on top like the towers on the right.

Keep from the left tower: round pale-blue ice-brick body, small arched windows, small arched door, snow and icicles hanging under the battlements, and the round grey stone base on the ground.
Remove the roof and the big crystals on top. The top is a round, completely flat and empty platform of pale-blue ice tiles with a simple white snowflake in the center, surrounded by low battlements.

Cell 1, level 1: pale-blue ice bricks, white snow on the battlements, short icicles.
Cell 2, level 2: the same tower reinforced with a wide dark iron band with rivets, and blue ice crystals on the wall.
Cell 3, level 3: the same tower with gold trim on the battlements, gold window frames and door frame, a gold band, and larger deep-blue ice crystals on the wall.

Very important: the 3 towers have EXACTLY the same total height, the same width, the same stone base and the same platform at the same height, same size and same tilt. Ornaments stay on the wall and on the battlements. Nothing rises above the battlements. The platform floor is empty: no people, no weapons, no crystals on it.

Same three-quarter top-down camera as the reference: seen from the front and from above, about 45 degrees. Each tower is symmetrical and centered in its cell. Height between the short and the tall towers of the reference. The level must be clear at a glance even at 64 pixels: level 2 has dark iron, level 3 has gold.

Art style: identical to the reference. Vibrant stylized cartoon art for a casual mobile strategy game, thick dark outlines, bold clean shapes, smooth cel shading, saturated colors.

Background: one perfectly uniform flat pure green #00FF00 across the whole image. No green or turquoise on the towers. No glow, no halo, no sparkles, no shadows on the background, no grass, no ground, no text, no numbers, no grid lines. Every tower is fully visible, with generous empty margin, and none of them touch. Aspect ratio 16:9 or the closest wide format.
```

### 23. `hechicera-angulos.png` — fondo `green #00FF00`

Con `mago-angulos.png` de referencia.

```
Game asset animation sprite sheet of ONE frost sorceress, seen from 5 different angles, in a clean grid of 3 rows by 5 columns, evenly spaced, 15 drawings in total.

The attached sheet is the reference. Use exactly the same grid, the same 5 angles, the same camera, the same art style, the same body proportions and the same character height, but with a frost sorceress instead of the wizard. Do not copy the wizard's hat, beard or purple robe.

The frost sorceress belongs to the same army: long ice-blue coat with thick white fur trim on the collar, cuffs and hem, silver belt, long white braided hair, a small silver tiara with one blue gem, white boots, and a tall silver staff with a big sharp pale-blue ice crystal on top. Calm, determined face. Modest, warm winter clothes.

Columns, the direction the sorceress aims on screen:
Column 1: straight up, away from the viewer; we see her back.
Column 2: diagonally up and to the right; seen from behind, three-quarter back view, the face is NOT visible.
Column 3: exactly to the right, side view.
Column 4: diagonally down and to the right; face partly visible.
Column 5: straight down, toward the viewer; seen from the front.

Rows, the spell animation, with the same 5 angles in every row:
Row 1, charging: staff held upright and close to the body, free hand raised, crystal bright blue.
Row 2, casting: staff thrust forward toward the target with the arm fully extended, crystal almost white.
Row 3, recovering: staff lowered halfway, free hand down, crystal dark blue.

It is exactly the same sorceress in all 15 drawings, with the same size, colors and equipment. She stands still: both feet are planted and stay in the same position within every cell in all rows and columns, and the staff never touches the ground. Only the body angle changes between columns, and only the arms, staff and crystal color change between rows.

Camera: three-quarter top-down view, seen from the front and from above, about 45 degrees. The camera never moves; only the sorceress turns.

It must read clearly at 48 pixels: big white braid, white fur, big crystal, few small details.

Background: one perfectly uniform flat pure green #00FF00 across the whole image. No green or turquoise on the sorceress. The spell itself is NOT drawn: no magic rays, no snowflakes, no sparkles, no glow around the crystal. No shadows, no ground, no platform, no text, no numbers, no grid lines. Every drawing is fully visible, with generous empty margin, and none of them touch. Aspect ratio 5:3 or the closest wide format.
```

### 24. `estallido.png` — fondo `green #00FF00`

Con `explosion.png` de referencia.

```
Game asset animation sprite sheet: ONE cartoon frost burst in 4 frames, in a single row of 4 equal cells, evenly spaced.

The attached sheet is the reference for the grid, the frame sizes, the camera and the art style. Draw the same kind of animation, but made of ice and snow instead of fire and smoke.

Frame 1: small, white and pale-blue burst with short pointed ice spikes.
Frame 2: large round star of sharp light-blue ice crystals around a white center, the biggest frame.
Frame 3: same size, breaking into chunky blue ice pieces and white snow puffs, with an open center.
Frame 4: a few small separate pale-blue ice pieces in a ring, almost gone.

All frames are centered on the same point of their cell and roughly circular, seen from above at about 45 degrees.

Art style: vibrant stylized cartoon art for a casual mobile strategy game, thick dark outlines, bold clean shapes, smooth cel shading, saturated colors. Solid opaque shapes with crisp hard edges. It must read clearly at 64 pixels.

Background: one perfectly uniform flat pure green #00FF00 across the whole image. No green or turquoise in the burst. No fire, no orange, no transparency, no blur, no glow, no halo, no thin sparks, no ground, no shadows, no text, no numbers, no grid lines. Every frame is fully visible, with generous empty margin, and none of them touch. Aspect ratio 4:1 or the closest wide format.
```

### 25. `murcielago.png` — fondo `green #00FF00`

Con el lancero de `enemigos-andar.png`, `enemigos-frente.png` y `enemigos-espalda.png` de referencia, en una sola imagen.

```
Game asset animation sprite sheet: ONE giant cartoon bat, an enemy for a medieval tower defense game, flying. Clean grid of 3 rows by 4 columns, 12 drawings, evenly spaced. The attached image is ONLY a reference for art style, outlines, colors and camera angle: do not draw the soldier.

The bat: round chubby furry body in dark purple, big pointed ears, large yellow eyes, two small white fangs, wide leathery wings in a lighter violet with visible finger bones, tiny feet tucked under the body. Mischievous, not scary. Exactly the same bat, same size and same colors in all 12 drawings.

Row 1: seen from the SIDE, flying to the RIGHT.
Row 2: seen from the FRONT, flying straight toward the viewer, slightly from above.
Row 3: seen from BEHIND, flying away from the viewer, slightly from above, face not visible.

The 4 columns are the wing flap cycle, the same in every row:
Column 1: wings fully raised.
Column 2: wings spread out horizontally.
Column 3: wings fully lowered.
Column 4: wings spread out horizontally, slightly bent.
Within a row the body stays at the same size and in the same position inside its cell; only the wings move.

Art style: identical to the reference. Vibrant stylized cartoon art for a casual mobile strategy game, thick dark outlines, bold clean shapes, smooth cel shading, saturated colors. It must read clearly at 48 pixels.

Background: one perfectly uniform flat pure green #00FF00 across the whole image. No green on the bat. No shadows, no ground, no glow, no motion lines, no text, no numbers, no grid lines. Every drawing is fully visible, with generous empty margin, and none of them touch. Aspect ratio 4:3.
```

### 26. `ariete.png` — fondo `green #00FF00`

Con el lancero de `enemigos-andar.png`, `enemigos-frente.png` y `enemigos-espalda.png` de referencia, en una sola imagen.

```
Game asset animation sprite sheet: ONE medieval battering ram, an enemy siege machine for a medieval tower defense game, rolling forward. Clean grid of 3 rows by 4 columns, 12 drawings, evenly spaced. The attached image is ONLY a reference for art style, outlines, colors and camera angle: do not draw the soldier.

The battering ram: a chunky, heavy wooden siege cart on four big solid wooden wheels with iron rims, covered by a small pitched roof of thick planks reinforced with dark steel plates. A thick tree-trunk ram hangs under the roof, and its big dark iron ram's head with curled horns sticks out at the front. A small torn red banner on the roof. No people, no horses: it moves on its own. Exactly the same machine, same size and same colors in all 12 drawings.

Row 1: seen from the SIDE, rolling to the RIGHT; the iron ram's head points right.
Row 2: seen from the FRONT, rolling straight toward the viewer, slightly from above; the iron ram's head points at the viewer.
Row 3: seen from BEHIND, rolling straight away from the viewer, slightly from above; the ram's head is not visible.
The machine has the same height from the ground to the top of the roof in all three rows.

The 4 columns are the rolling cycle, the same in every row:
Column 1: trunk pulled back, wheels in their starting position.
Column 2: trunk in the middle, wheels turned a little forward.
Column 3: trunk swung forward, wheels turned further.
Column 4: trunk in the middle, wheels turned further still.
Each wheel has thick, clearly visible spokes or planks, so its rotation can be seen. Within a row the cart stays at the same size and in the same position inside its cell; only the wheels and the trunk move.

Art style: identical to the reference. Vibrant stylized cartoon art for a casual mobile strategy game, thick dark outlines, bold clean shapes, smooth cel shading, saturated colors. It must read clearly at 64 pixels: big simple shapes, few small details.

Background: one perfectly uniform flat pure green #00FF00 across the whole image, also visible between the wheels. No green on the machine. No shadows, no ground, no dust, no glow, no motion lines, no text, no numbers, no grid lines. Every drawing is fully visible, with generous empty margin, and none of them touch. Aspect ratio 4:3.
```

### 27. `senor.png` — fondo `green #00FF00`

Con el caballero de `enemigos-andar.png`, `enemigos-frente.png` y `enemigos-espalda.png` de referencia, en una sola imagen.

```
Game asset animation sprite sheet: ONE huge warlord, the final boss of a medieval tower defense game, walking. Clean grid of 3 rows by 4 columns, 12 drawings, evenly spaced. The attached image is the reference for art style, outlines, colors, camera angle and layout: the same 3 views and the same 4 walking steps. The warlord commands that knight's army: same dark steel and red, but a different, much bigger and more imposing character. Do not draw the knight.

The warlord: a giant, very broad commander with huge shoulders and short sturdy legs, heavy black steel armor with gold trim, big spiked shoulder plates, a closed helmet with two large curved horns and glowing orange eyes, a long torn red cape, and a giant two-handed sword resting upright against one shoulder, close to the body. No shield, no plume. Intimidating but cartoonish, no blood. Exactly the same character, same size, colors and equipment in all 12 drawings, always with the sword on the same shoulder.

Row 1: seen from the SIDE, walking to the RIGHT.
Row 2: seen from the FRONT, walking straight toward the viewer, slightly from above.
Row 3: seen from BEHIND, walking straight away from the viewer, slightly from above; the red cape covers the back and the face is not visible.
The character has the same height from the feet to the tip of the horns in all three rows.

The 4 columns are a slow, heavy walk cycle, the same in every row:
Column 1: left leg forward.
Column 2: legs together, body slightly higher.
Column 3: right leg forward.
Column 4: legs together, body slightly higher.
Within a row the body stays at the same size and in the same position inside its cell; only the legs, the arms and the cape move.

Art style: identical to the reference. Vibrant stylized cartoon art for a casual mobile strategy game, chunky exaggerated proportions, thick dark outlines, bold clean shapes, smooth cel shading, saturated colors. It must read clearly at 64 pixels: big simple shapes, few small details.

Background: one perfectly uniform flat pure green #00FF00 across the whole image, also visible between the legs. No green on the character. No shadows, no ground, no glow around the character, no motion lines, no text, no numbers, no grid lines. Every drawing is fully visible, with generous empty margin, and none of them touch. Aspect ratio 4:3.
```

## Revisa cada hoja antes de darla por buena

Abre la imagen y comprueba:

1. Están todos los dibujos, en el orden pedido, enteros y sin tocarse.
2. El fondo es de un solo color liso, sin sombras ni degradados.
3. No hay letras, números ni líneas de cuadrícula.
4. Los enemigos, los proyectiles y las piezas que giran miran a la derecha, salvo en `enemigos-frente.png` y `enemigos-espalda.png`.
5. El estilo coincide con el de `torres.png`.

Si algo falla, vuelve a generarla, hasta tres veces por hoja. Quédate con la mejor y apunta lo que siga mal.

## Al terminar

Escribe `arte-original/almenas/creditos.md` con el modelo que generó cada hoja, la fecha, el texto exacto que usaste y los defectos que queden. Después responde con la lista de ficheros guardados y sus medidas en píxeles.
