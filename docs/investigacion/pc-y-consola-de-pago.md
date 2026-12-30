# Mecánicas de los tower defense premium de referencia en PC y consola (estado a diciembre de 2026)

Nota de método. Datos de Steam consultados el 30-12-2026. Precio = precio base en USD de la API de la tienda (región US); ese día había rebajas de invierno, así que se da el precio sin descuento. Recuento de reseñas = positivos + negativos que publica SteamSpy para cada juego (el endpoint de reseñas de Steam devolvía la portada de la tienda y no pude leerlo); puede ir algo por detrás del dato en vivo. "Propietarios" es la horquilla estimada de SteamSpy, no una cifra de ventas. Las reglas de juego salen de Wikipedia, de las wikis de cada juego (Fandom, wiki.gg) leídas por su API, y de las fichas de Steam. Donde la fuente es una guía de fans o un resumen de buscador se indica. La ficha comercial de cada juego (año, desarrollador, plataformas, precio, señal de éxito) está en la pregunta 8.

## 1. ¿Cómo se mueven los enemigos en cada juego: camino fijo, campo abierto con laberinto ("mazing"), carriles, movimiento libre en 3D o varios modos?

### Takeaway
Hay cinco familias de movimiento y casi todos los juegos de referencia eligen una sola: camino fijo (Kingdom Rush, Bloons TD 6, GemCraft, Infinitode 2), camino modificable con torres o barricadas (Defense Grid, Sanctum, Orcs Must Die!, Dungeon Warfare, los "maul" de Warcraft III), carriles (Plants vs. Zombies, Legion TD 2, Line Tower Wars), 3D con varias entradas (Dungeon Defenders, Orcs Must Die!) y sin camino (Creeper World, They Are Billions, Mindustry). Los enemigos voladores que ignoran el laberinto aparecen en casi todas las familias.

### Cited Findings

**Marco general del género**
- La literatura distingue dos variantes: enemigos que recorren un "laberinto" prefijado (p. ej. Flash Element Tower Defense) y juegos que obligan al jugador a crear el laberinto con sus propias torres (p. ej. Desktop Tower Defense); también hay híbridos con caminos prefijados que la colocación de torres puede modificar — [Wikipedia, Tower defense](https://en.wikipedia.org/wiki/Tower_defense)
- "Mazing" (construir laberinto) es la táctica de alargar el recorrido con una hilera sinuosa de torres; "juggling" (malabares) es alternar el bloqueo de una salida y otra para que los enemigos vayan y vuelvan hasta morir — [Wikipedia, Tower defense](https://en.wikipedia.org/wiki/Tower_defense)
- Es habitual que haya unidades "aéreas" ocasionales que ignoran el tablero (caminos u obstáculos) y van directas al destino, y enemigos que priorizan objetivos distintos del destino principal — [Wikipedia, Tower defense](https://en.wikipedia.org/wiki/Tower_defense)

**Camino fijo (fixed path)**
- Kingdom Rush: cada nivel tiene caminos prefijados (pre-set roads) y las torres solo se construyen en puntos fijos junto al camino — [Wikipedia, Kingdom Rush](https://en.wikipedia.org/wiki/Kingdom_Rush)
- Kingdom Rush 6: Genesis (2026): algunos niveles añaden eventos de mapa que abren carriles nuevos durante la partida — [Pocket Gamer, reseña](https://www.pocketgamer.com/kingdom-rush-6-genesis/review/)
- Bloons TD 6: los bloons recorren un camino predeterminado hacia la salida; algunos mapas tienen obstáculos que bloquean la línea de visión de las torres o impiden colocar, y algunos se pueden retirar pagando — [Wikipedia, Bloons TD 6](https://en.wikipedia.org/wiki/Bloons_TD_6)
- GemCraft: los monstruos caminan por un camino hasta el Orbe; las trampas solo se pueden construir sobre el camino — [GemCraft Wiki, Trap](https://gemcraft.fandom.com/wiki/Trap)
- Infinitode 2: los mapas se componen de casillas (tiles) de tipos plataforma (donde se construye), camino (road), fuente (source), portal y base; el editor de mapas usa esas mismas casillas — [Infinitode 2 Wiki, Custom Maps](https://infinitode-2.fandom.com/wiki/Custom_Maps)

**Camino modificable y laberinto**
- Defense Grid: The Awakening: las torres solo se construyen en plataformas concretas; los alienígenas toman siempre la ruta más corta y el jugador puede vender torres para alterar los recorridos — [Wikipedia, Defense Grid: The Awakening](https://en.wikipedia.org/wiki/Defense_Grid:_The_Awakening)
- Defense Grid: recorrido de ida y vuelta. Los alienígenas llegan a la central, cogen entre 1 y 3 núcleos (power cores) y vuelven a la salida; si mueren, el núcleo flota despacio de vuelta y otro enemigo puede cogerlo por el camino — [Wikipedia, Defense Grid: The Awakening](https://en.wikipedia.org/wiki/Defense_Grid:_The_Awakening)
- Defense Grid 2: añade la torre "boost", que no hace daño pero bloquea el paso como una torre normal y sirve como forma barata de controlar la ruta — [Wikipedia, Defense Grid 2](https://en.wikipedia.org/wiki/Defense_Grid_2)
- Sanctum (2011): en la fase de construcción el jugador coloca estructuras sobre una rejilla predefinida — [Wikipedia, Sanctum](https://en.wikipedia.org/wiki/Sanctum_(2011_video_game))
- Sanctum 2: las bases de torre (tower bases) sirven para colocar torres encima o para obstruir a los enemigos, y se usan para crear laberintos elaborados que los alejen del núcleo — [Sanctum Wiki, Base](https://sanctum.fandom.com/wiki/Base)
- Dungeon Warfare 2: las trampas se colocan en paredes o suelos, sin puntos de construcción fijos, y hay barricadas entre las defensas — [Steam, Dungeon Warfare 2](https://store.steampowered.com/app/698540/); [GuruGamer, reseña](https://gurugamer.com/mobile-games/dungeon-warfare-2-review-setting-new-tower-defense-standards-2521)
- Dungeon Warfare 3 (29-08-2025): el jugador construye el campo de batalla casilla a casilla, levantando muros y abriendo simas para dirigir a los enemigos — [Steam, Dungeon Warfare 3](https://store.steampowered.com/app/3419220/)
- Orcs Must Die! Deathtrap (2025): las barricadas son un recurso universal pero limitado; incluso usándolas todas quedan dos o tres pasos abiertos, y eso rompe la estrategia habitual de "killbox" (un único pasillo de muerte) — [PC Gamer, reseña](https://www.pcgamer.com/games/action/orcs-must-die-deathtrap/)

**Carriles (lanes)**
- Plants vs. Zombies: el jardín es una rejilla con el hogar a la izquierda; los zombis avanzan por 5 carriles paralelos (6 en el patio con piscina) — [Wikipedia, Plants vs. Zombies](https://en.wikipedia.org/wiki/Plants_vs._Zombies_(video_game))
- Plants vs. Zombies: algunos zombis saltan la línea: el Balloon Zombie flota por encima de las plantas y el Dolphin Rider salta sobre una planta — [Wikipedia, Plants vs. Zombies](https://en.wikipedia.org/wiki/Plants_vs._Zombies_(video_game))
- Legion TD 2: cada jugador defiende un único carril; cuando mueren todos los luchadores de un carril, las criaturas restantes corren hacia el Rey del equipo — [PC Gamer](https://pcgamer.com/legion-td-2s-creators-on-the-return-of-a-classic-warcraft-custom-game); [Legion TD 2 Wiki, King](https://legiontd2.wiki.gg/wiki/King)

**3D con varias entradas**
- Orcs Must Die!: los orcos salen de una o varias entradas y cruzan el nivel hasta uno o varios portales (rifts); en Orcs Must Die! 2 hay hasta 3 rifts por nivel — [Wikipedia, Orcs Must Die!](https://en.wikipedia.org/wiki/Orcs_Must_Die!); [Wikipedia, Orcs Must Die! 2](https://en.wikipedia.org/wiki/Orcs_Must_Die!_2)
- Orcs Must Die! Deathtrap: hay enemigos voladores, enemigos que cazan directamente al jugador y portales inestables que hacen aparecer enemigos en zonas sin proteger — [PC Gamer, reseña](https://www.pcgamer.com/games/action/orcs-must-die-deathtrap/)
- Dungeon Defenders: de 1 a 4 jugadores protegen uno o varios Eternia Crystals; las defensas dañan o desvían a los monstruos — [Wikipedia, Dungeon Defenders](https://en.wikipedia.org/wiki/Dungeon_Defenders)
- Dungeon Defenders: construir donde confluyen varios caminos ahorra capacidad de defensa, pero esos cruces suelen quedar cerca del cristal — [Dungeon Defenders Wiki, Defense Units](https://dungeondefenders.fandom.com/wiki/Defense_Units)

**Sin camino (frente libre)**
- Creeper World: hay un único enemigo, una masa fluida que se extiende rápido por las zonas bajas y debe acumularse antes de subir a terreno alto; el jugador crea cuellos de botella con la elevación — [Wikipedia, Creeper World](https://en.wikipedia.org/wiki/Creeper_World)
- Creeper World 4 (2020): el fluido inunda un terreno en 3D con mecánica de olas; las unidades ganan visión y alcance en terreno alto — [Steam, Creeper World 4](https://store.steampowered.com/app/848480/)
- They Are Billions: mapa generado al azar; los zombis atacan la colonia a intervalos aleatorios en grupos pequeños y en hordas grandes a horas fijas, hasta una "horda final" — [Wikipedia, They Are Billions](https://en.wikipedia.org/wiki/They_Are_Billions)
- Mindustry: rejilla 2D; en los mapas de "survival" las oleadas van hacia el núcleo y el pathfinding enemigo busca automáticamente zonas mal defendidas o huecos — [Wikipedia, Mindustry](https://en.wikipedia.org/wiki/Mindustry)

**Linaje Warcraft III / StarCraft II**
- Mapas de StarCraft: Brood War como Turret Defense (mayo de 2000) y Sunken Defense (noviembre de 2001) son ejemplos tempranos; Warcraft III (2002) añadió elementos de rol, y The Frozen Throne (2003) traía un escenario de tower defense secreto en campaña — [Wikipedia, Tower defense](https://en.wikipedia.org/wiki/Tower_defense)
- Wintermaul (activo ya en 2003) se describe como el mapa de Warcraft III más modificado; sus derivados "maul" dejan que las torres controlen por dónde llegan las oleadas — [PPM Forums, 2003](https://ppmforums.com/topic-2792/welcome-to-wintermaul-wars-x-an-open-source-project/); [CurseForge, Wintermaul: The Remake](https://www.curseforge.com/sc2/maps/wintermaul-the-remake)
- Gem TD: las gemas descartadas se convierten en rocas que hacen de muros del laberinto; las unidades voladoras, que llegan cada cuatro rondas, ignoran el laberinto — [ModDB, GeMaze TD](https://www.moddb.com/games/gemaze-td); [nvs/gem en GitHub](https://github.com/nvs/gem)
- Line Tower Wars: cada jugador defiende su línea con torres y envía criaturas a los jugadores de su derecha; gana el último vivo — [Hive Workshop, Line Tower Wars: Reforged](https://www.hiveworkshop.com/threads/line-tower-wars-reforged.354130)

### Inferences
- Un motor configurable necesita separar "quién define la ruta" en al menos cinco modos conmutables: ruta fija por nivel, ruta recalculada por obstáculos (mazing), carriles sobre rejilla, navegación 3D/navmesh con varias entradas, y campo de flujo sin ruta. Los tres primeros cubren la mayoría de los juegos premium 2D de referencia.
- "Voladores que ignoran el laberinto" es un rasgo transversal y barato de soportar si la ruta aérea es un segundo grafo independiente.
- El recorrido de ida y vuelta de Defense Grid (robar y devolver núcleos) es una variante de objetivo, no de movimiento: basta con que la "vida" del jugador sea un objeto recuperable.
- El modo mazing exige una regla contra el bloqueo total (no se puede cerrar el único paso); Deathtrap la resuelve limitando el número de barricadas.

### Gaps
- No encontré una fuente que confirme si Element TD 2 usa camino fijo en todos sus 26 mapas o si alguno permite mazing.
- No confirmé con fuente primaria las reglas originales de Wintermaul (razas de torres, oleadas aéreas, anti-bloqueo); solo hay descripciones de derivados posteriores.
- Las reglas anti-bloqueo concretas de Sanctum 2 y Defense Grid (qué pasa si el jugador cierra todos los pasos) no aparecen en las fuentes leídas.

## 2. ¿Qué sistemas de torres existen en cada juego: mejoras lineales, ramas, fusión, gemas o módulos encajables, prioridades de objetivo, torres de apoyo, habilidades con enfriamiento, venta y reembolso?

### Takeaway
Los modelos dominantes son tres: pocas torres con mejora lineal y especialización final (Kingdom Rush, Defense Grid), muchas torres con rutas de mejora ramificadas y combinación limitada (Bloons TD 6), y torres como contenedores de un objeto combinable (gemas de GemCraft, elementos de Element TD 2, recetas de Gem TD). La prioridad de objetivo y las torres de apoyo son casi universales; el reembolso por venta va del 50 % al 100 % según el juego y el momento.

### Cited Findings

**Mejora lineal con especialización final**
- Kingdom Rush: 4 tipos de torre (arqueros, magos, artillería, cuarteles); cada una se mejora 3 veces y después se elige entre 2 mejoras finales con habilidades propias — [Wikipedia, Kingdom Rush](https://en.wikipedia.org/wiki/Kingdom_Rush)
- Kingdom Rush: Vengeance (2018/2020) abandona las cuatro torres básicas: tiene 16+ torres y el jugador elige su arsenal antes del nivel — [Kingdom Rush Wiki, Vengeance](https://kingdomrushtd.fandom.com/wiki/Kingdom_Rush:_Vengeance)
- Kingdom Rush 5: Alliance (2024): 17 torres con habilidades especiales según Steam (18 según la wiki tras actualizaciones) — [Steam, Kingdom Rush 5](https://store.steampowered.com/app/2849080/); [Kingdom Rush Wiki, Alliance](https://kingdomrushtd.fandom.com/wiki/Kingdom_Rush_5:_Alliance)
- Kingdom Rush 6: Genesis (2026): 15 torres; las torres comparten un sistema de mejora global que se puede reajustar entre niveles y reiniciar — [Games Press, nota de lanzamiento](https://www.gamespress.com/IRONHIDE-LAUNCHES-KINGDOM-RUSH-6-GENESIS-TODAY-ON-STEAM-APP-STORE-AND-)
- Venta en Kingdom Rush: vender una torre antes de la primera oleada devuelve el 100 %; en Frontiers una guía de Steam cifra el reembolso en el 60 % del coste acumulado — [Kingdom Rush Wiki](https://kingdomrushtd.fandom.com/wiki/Kingdom_Rush); [Guía de Steam, Frontiers](https://steamcommunity.com/sharedfiles/filedetails/?id=3503066645)
- Defense Grid: The Awakening: 10 tipos de torre; cada torre tiene 2 mejoras (3 niveles, marcados en verde, amarillo y rojo) que suben daño, cadencia y alcance; cada tipo tiene contrapartidas de línea de visión, trayectoria balística, área, daño en el tiempo y alcance mínimo y máximo — [Wikipedia, Defense Grid: The Awakening](https://en.wikipedia.org/wiki/Defense_Grid:_The_Awakening)
- Defense Grid 2: las torres se venden con pérdida; una torre construida sobre una torre boost admite mejoras extra y gana línea de visión — [Wikipedia, Defense Grid 2](https://en.wikipedia.org/wiki/Defense_Grid_2)

**Rutas ramificadas (branching paths)**
- Bloons TD 6: cada torre tiene 3 rutas de mejora de 5 niveles; solo se pueden usar 2 rutas por torre y la segunda no puede pasar del nivel 2 (notación 5-2-0) — [Bloons Wiki, Crosspathing](https://bloons.fandom.com/wiki/Crosspathing)
- Bloons TD 6: los Paragons son mejoras finales que exigen tener una torre de nivel 5 de cada ruta y sacrifican todas las demás torres de ese tipo — [Wikipedia, Bloons TD 6](https://en.wikipedia.org/wiki/Bloons_TD_6)
- Bloons TD 6: prioridades de objetivo First (el más avanzado), Last, Close y Strong, cambiables en cualquier momento — [Bloons Wiki, Targeting Priority](https://bloons.fandom.com/wiki/Targeting_Priority)
- Bloons TD 6: la venta devuelve por defecto el 70 % de lo gastado en la torre (en el resto de la serie, el 80 %) — [Bloons Wiki, Selling](https://bloons.fandom.com/wiki/Selling)
- Bloons TD 6: hay torres de apoyo que ralentizan, empujan atrás o potencian a otras torres — [Wikipedia, Bloons TD 6](https://en.wikipedia.org/wiki/Bloons_TD_6)

**Objeto combinable dentro de la torre**
- GemCraft: las gemas son el arma; se colocan en torres, se usan como bombas o se encajan en otras estructuras. Una gema de un color es "pura" (bonificación a su efecto especial) y una de dos colores es "dual" (bonificación al daño y especiales algo reducidos) — [GemCraft Wiki, Gems](https://gemcraft.fandom.com/wiki/Gems)
- GemCraft: una gema en una trampa hace un 80 % menos de daño y solo cubre su casilla, pero sus efectos especiales se potencian — [GemCraft Wiki, Trap](https://gemcraft.fandom.com/wiki/Trap)
- GemCraft: los amplificadores son estructuras de apoyo con gema que suben daño, cadencia y componentes de las torres y trampas vecinas; un montaje habitual es 1 torre rodeada de 8 amplificadores — [GemCraft Wiki, Amplifier](https://gemcraft.fandom.com/wiki/Amplifier)
- GemCraft – Chasing Shadows (Steam, 2015): 9 tipos de gema; Frostborn Wrath (2020) los reduce a 6 — [Steam, Chasing Shadows](https://store.steampowered.com/app/296490/); [Steam, Frostborn Wrath](https://store.steampowered.com/app/1106530/)
- Frostborn Wrath añade dos estructuras: Lanterns (golpean a varios enemigos, alcance fijo, 20 % de la cadencia de una torre y 50 % menos de daño) y Pylons (disparos de mucho daño que ignoran armadura, se cargan con disparos de torre, hasta 3 cargas) — [GemCraft Wiki, Frostborn Wrath](https://gemcraft.fandom.com/wiki/Gemcraft:_Frostborn_Wrath)
- Element TD 2: 6 elementos que se combinan en 59 torres; las torres Arrow y Cannon básicas están siempre disponibles y se mejoran a cualquier torre elemental elegida después; una torre dual combina dos elementos (Light + Fire = Lightning) y una triple, tres — [Steam, Element TD 2](https://store.steampowered.com/app/1018830/); [Guía de Steam](https://steamcommunity.com/sharedfiles/filedetails/?id=2360427994)
- Gem TD (Warcraft III): cada ronda el jugador recibe 5 gemas al azar y conserva una; dos gemas iguales en la misma ronda se combinan en una de calidad superior, y hay recetas (13 en una versión) que fusionan gemas concretas en torres especiales — [ModDB, GeMaze TD](https://www.moddb.com/games/gemaze-td); [nvs/gem en GitHub](https://github.com/nvs/gem)

**Torres con experiencia y modificadores adyacentes**
- Infinitode 2: 16 tipos de torre; las torres ganan experiencia por daño, por bajas o de forma pasiva. El nivel de experiencia tiene tope 4 por defecto, 20 con la investigación normal y 100 en modo endless — [Infinitode 2 Wiki, Towers](https://infinitode-2.fandom.com/wiki/Towers)
- Infinitode 2: los modificadores ocupan una casilla de plataforma en lugar de una torre y afectan a las 8 casillas vecinas; se venden por el 100 % pasados 5 minutos y por el 75 % antes; su precio sube con cada modificador igual ya colocado (p. ej. base 25, ×1,4) — [Infinitode 2 Wiki, Modifiers](https://infinitode-2.fandom.com/wiki/Modifiers)

**Torres en híbridos de acción**
- Sanctum 2: 20 torres (15 de daño y 5 de apoyo); el jugador lleva un máximo de 4 tipos por partida (ranuras desbloqueadas en los rangos 3, 5 y 9) y puede fijar prioridad de objetivo en 13 de ellas — [Sanctum Wiki, Towers](https://sanctum.fandom.com/wiki/Towers)
- Sanctum 2: las bases no cuestan recursos normales; tienen un recurso propio que se entrega entre oleadas, y se pueden transferir a otro jugador — [Sanctum Wiki, Base](https://sanctum.fandom.com/wiki/Base)
- Orcs Must Die!: las "torres" son trampas de suelo, pared y techo que se activan una vez y tienen un tiempo de rearme, más guardianes (arqueros o espadachines) que actúan solos — [Wikipedia, Orcs Must Die!](https://en.wikipedia.org/wiki/Orcs_Must_Die!)
- Orcs Must Die!: entre oleadas las trampas se retiran con reembolso íntegro; en Orcs Must Die! 2 solo se venden durante las pausas — [Wikipedia, Orcs Must Die!](https://en.wikipedia.org/wiki/Orcs_Must_Die!); [Wikipedia, Orcs Must Die! 2](https://en.wikipedia.org/wiki/Orcs_Must_Die!_2)
- Dungeon Defenders: cada clase de héroe invoca su propio conjunto de defensas; el total está limitado por las Defense Units (DU) del mapa (p. ej. 60 DU en The Deeper Well) y las defensas más fuertes cuestan más DU — [Wikipedia, Dungeon Defenders](https://en.wikipedia.org/wiki/Dungeon_Defenders); [Dungeon Defenders Wiki, Defense Units](https://dungeondefenders.fandom.com/wiki/Defense_Units)
- Dungeon Warfare 2: 33 trampas con 8 rasgos cada una — [Steam, Dungeon Warfare 2](https://store.steampowered.com/app/698540/)

**Unidades como torres y torres que consumen**
- Legion TD 2: en lugar de torres se colocan luchadores (fighters) en formación; cada partida da una tirada aleatoria de 6 luchadores — [PC Gamer](https://pcgamer.com/legion-td-2s-creators-on-the-return-of-a-classic-warcraft-custom-game); [Steam, Legion TD 2](https://store.steampowered.com/app/469600/)
- Legion TD 2: cada unidad tiene tipo de ataque (piercing, impact, magic, pure) y de defensa (swift, fortified, natural, arcane, immaterial); el daño se multiplica entre 75 % y 125 % según el cruce — [Legion TD 2 Wiki, Attack & Defense Types](https://legiontd2.wiki.gg/wiki/Attack_%26_Defense_Types)
- Plants vs. Zombies: el jugador elige un número limitado de tipos de planta (seed packets) antes del nivel; cada tipo tiene su propio tiempo de recarga entre colocaciones; una pala retira plantas — [Wikipedia, Plants vs. Zombies](https://en.wikipedia.org/wiki/Plants_vs._Zombies_(video_game))
- Plants vs. Zombies: hay plantas de sinergia: Torchwood da munición de fuego a los Peashooters; Lily Pad y Flower Pot son plantas-soporte obligatorias en piscina y tejado — [Wikipedia, Plants vs. Zombies](https://en.wikipedia.org/wiki/Plants_vs._Zombies_(video_game))
- Creeper World: las armas necesitan energía recogida por colectores conectados a la red; si se consume más de lo que se produce, las armas recargan más despacio. Los blasters exigen línea de visión y no alcanzan cotas superiores; los morteros sí — [Wikipedia, Creeper World](https://en.wikipedia.org/wiki/Creeper_World)
- Mindustry: el planeta Serpulo tiene 138 bloques construibles, de ellos 18 torretas; Erekir, 102 bloques y 10 torretas — [Wikipedia, Mindustry](https://en.wikipedia.org/wiki/Mindustry)

### Inferences
- "Rutas de mejora" se puede modelar con un único sistema de árbol por torre con restricciones configurables: lineal (Defense Grid), lineal + elección final (Kingdom Rush), N rutas con límite de cruce (Bloons TD 6).
- La torre como contenedor de un objeto (gema, elemento) es un módulo aparte del de mejoras: separa "dónde se dispara" de "qué efecto tiene", y es lo que permite combinar y recolocar.
- La elección de un arsenal limitado antes del nivel (Vengeance, Sanctum 2, Plants vs. Zombies, Orcs Must Die!) aparece en cuatro sagas distintas: es un módulo de "loadout" independiente del resto.
- El porcentaje de reembolso y la regla "100 % antes de la primera oleada" son parámetros, no sistemas: conviene exponerlos como configuración por nivel o modo.

### Gaps
- No encontré la regla exacta de combinación de gemas de GemCraft (dos gemas del mismo grado dan grado +1) en las páginas leídas, aunque la wiki confirma que se crean con maná y se combinan.
- No confirmé el número de ranuras de torre del arsenal de Kingdom Rush: Vengeance y Alliance; la wiki solo dice que se elige un arsenal.
- El porcentaje de reembolso exacto del primer Kingdom Rush tras la primera oleada, y el de Defense Grid, no aparecen en las fuentes leídas.
- Las reglas de mejora de torres de Element TD 2 (niveles por torre) y los multiplicadores vigentes entre elementos no están confirmados: los 200 % citados en guías son de 2021 o de la versión antigua.

## 3. ¿Qué rasgos de enemigo existen en cada juego: voladores y terrestres, armadura y tipos de daño, inmunidades, escudos, sanadores, sigilo, división o generación al morir, jefes, enemigos que atacan torres?

### Takeaway
El paquete mínimo común es: vida y velocidad variables, voladores, armadura o resistencia por tipo de daño y jefes. Por encima de eso cada juego añade uno o dos rasgos distintivos: capas que se dividen y camuflaje (Bloons TD 6), escudos (Defense Grid), enemigos que destruyen estructuras (Plants vs. Zombies, Dungeon Defenders, They Are Billions, Mindustry, GemCraft) o auras que protegen al grupo (GemCraft, Infinitode 2).

### Cited Findings

**Armadura y tipos de daño**
- Kingdom Rush (reglas documentadas para Kingdom Rush 6): seis tipos de daño: físico, mágico, explosivo, verdadero, eléctrico y veneno. El físico se reduce por armadura y el mágico por resistencia mágica; explosivo y eléctrico cuentan solo la mitad de la armadura; verdadero y veneno ignoran ambas. Las dos protecciones son porcentajes de 0 a 100 %: un enemigo con 60 % de resistencia mágica recibe el 40 % del daño mágico — [Wikily, Kingdom Rush 6 Damage and Armor](https://wikily.gg/kingdom-rush-6-genesis/damage-and-armor)
- Kingdom Rush: el nivel de dificultad (Casual, Normal, Veteran) cambia los puntos de vida de los enemigos — [Kingdom Rush Wiki](https://kingdomrushtd.fandom.com/wiki/Kingdom_Rush)
- Legion TD 2: 4 tipos de ataque contra 5 tipos de defensa con multiplicadores de 75 % a 125 %; el daño "pure" y la defensa "immaterial" son neutros — [Legion TD 2 Wiki, Attack & Defense Types](https://legiontd2.wiki.gg/wiki/Attack_%26_Defense_Types)
- Element TD 2: cada oleada tiene un elemento y cada elemento tiene fortalezas y debilidades; la torre Periodic hace daño compuesto, neutro contra todos — [Steam, Element TD 2](https://store.steampowered.com/app/1018830/); [Guía de Steam](https://steamcommunity.com/sharedfiles/filedetails/?id=2360427994)

**Capas, camuflaje, regeneración e inmunidades (Bloons TD 6)**
- Los bloons se vuelven más fuertes con las rondas y pueden ser resistentes o inmunes a explosiones, hielo o magia, a veces a más de un efecto — [Wikipedia, Bloons TD 6](https://en.wikipedia.org/wiki/Bloons_TD_6)
- Cada capa reventada da dinero (los bloons tienen capas y los fuertes contienen otros) — [Bloons Wiki, Money](https://bloons.fandom.com/wiki/Money)
- Camo es una propiedad, no un tipo: la mayoría de las torres no puede apuntar a un bloon camuflado — [Bloons Wiki, Camo Bloon (BTD6)](https://www.bloonswiki.com/Camo_Bloon_(BTD6))
- Regrow: el bloon recupera una capa perdida cada 3 segundos — [Bloons Wiki, Regrow Bloon (BTD6)](https://www.bloonswiki.com/Regrow_Bloon_(BTD6))
- Fortified: duplica la vida (la cuadruplica en los Lead); se aplica a Lead, Ceramic y clase MOAB y aparece desde la ronda 45 — [Bloons Wiki, Fortified Bloon (BTD6)](https://www.bloonswiki.com/Fortified_Bloon_(BTD6))
- Las propiedades se acumulan: el DDT combina las de Black, Lead y Camo — [Bloons Wiki, DDT (BTD6)](https://www.bloonswiki.com/DDT_(BTD6))
- Los bloons de clase MOAB son dirigibles con mucha vida que actúan de tanque; los Boss Bloons aparecen cada 20 rondas desde la 40 en eventos, con habilidades que entorpecen a las torres o generan más bloons — [Bloons Wiki, MOAB-Class Bloon](https://bloons.fandom.com/wiki/MOAB-Class_Bloon); [Wikipedia, Bloons TD 6](https://en.wikipedia.org/wiki/Bloons_TD_6)
- Si un bloon se escapa, resta más vidas cuanto más fuerte es — [Wikipedia, Bloons TD 6](https://en.wikipedia.org/wiki/Bloons_TD_6)

**Escudos, voladores e inmunidad a torres concretas**
- Defense Grid: 15 tipos de enemigo; algunos llevan escudos que hay que destruir antes de bajar la vida; algunos vuelan y exigen torres antiaéreas — [Wikipedia, Defense Grid: The Awakening](https://en.wikipedia.org/wiki/Defense_Grid:_The_Awakening)
- Defense Grid 2: arquetipos rápido y débil, lento y muy blindado, y con campo de fuerza — [Wikipedia, Defense Grid 2](https://en.wikipedia.org/wiki/Defense_Grid_2)
- Sanctum (2011): 10 tipos de enemigo, 3 de ellos aéreos; algunos tienen inmunidad total a ciertas torres (los voladores no reciben daño de las torres gatling) — [Wikipedia, Sanctum](https://en.wikipedia.org/wiki/Sanctum_(2011_video_game))
- Kingdom Rush: los arqueros son mejores contra voladores y la artillería contra grupos — [Wikipedia, Kingdom Rush](https://en.wikipedia.org/wiki/Kingdom_Rush)
- Kingdom Rush 5: una reseña critica que el juego tiene "un problema enorme con las unidades voladoras" — [GamingTrend, reseña](https://gamingtrend.com/reviews/kingdom-rush-5-alliance-td-review-lacking-depth-where-it-matters/)

**Enemigos que atacan o destruyen las defensas**
- Plants vs. Zombies: George Fan consideraba poco intuitivo que los enemigos nunca atacaran a las torres y diseñó los carriles para que los zombis interactuaran con (se comieran) las plantas — [Wikipedia, Plants vs. Zombies](https://en.wikipedia.org/wiki/Plants_vs._Zombies_(video_game))
- Plants vs. Zombies: comportamientos especiales por tipo: el Disco Zombie invoca bailarines a su alrededor; el jefe Dr. Zomboss aplasta plantas y lanza bolas de fuego y hielo que hay que anular con la planta contraria — [Wikipedia, Plants vs. Zombies](https://en.wikipedia.org/wiki/Plants_vs._Zombies_(video_game))
- Sanctum 2: bases y torres son invulnerables salvo ante dos enemigos (Walker Patriarch y Super Heavy); lo destruido se repara gratis en la siguiente fase de construcción — [Sanctum Wiki, Base](https://sanctum.fandom.com/wiki/Base)
- Dungeon Defenders: los héroes crean, mantienen y mejoran las defensas; los enemigos (ogros, arqueros elfos oscuros) tienen alcance de ataque y dañan cristal y personajes — [Wikipedia, Dungeon Defenders](https://en.wikipedia.org/wiki/Dungeon_Defenders); [Dungeon Defenders Wiki, Defense Units](https://dungeondefenders.fandom.com/wiki/Defense_Units)
- They Are Billions: un zombi que entra infecta edificios no defensivos y provoca un efecto dominó; tipos: lentos, Harpies muy rápidas, Chubbies muy resistentes y un Infected Giant con mucha vida, velocidad y daño — [Wikipedia, They Are Billions](https://en.wikipedia.org/wiki/They_Are_Billions)
- Mindustry: todas las estructuras del jugador son destruibles y reconstruibles; hay unidades enemigas terrestres, aéreas y navales — [Wikipedia, Mindustry](https://en.wikipedia.org/wiki/Mindustry)
- Creeper World 2: los drones destruyen estructuras de un golpe casi siempre; los phantoms atraviesan todo hacia un edificio al azar y se convierten en fluido al llegar — [Wikipedia, Creeper World](https://en.wikipedia.org/wiki/Creeper_World)
- GemCraft – Frostborn Wrath: Wizard Hunters que destruyen estructuras al azar mientras avanzan; Watchtowers hostiles que disparan a casi todo, incluidos edificios aliados — [GemCraft Wiki, Frostborn Wrath](https://gemcraft.fandom.com/wiki/Gemcraft:_Frostborn_Wrath)

**Auras, invocadores y generación al morir**
- GemCraft – Frostborn Wrath: los Wraiths dan un 15 % de reducción de daño a todos los enemigos por cada Wraith, hasta el 90 %; la Swarm Queen pone huevos que generan swarmlings y suelta 60–80 al morir — [GemCraft Wiki, Frostborn Wrath](https://gemcraft.fandom.com/wiki/Gemcraft:_Frostborn_Wrath)
- GemCraft – Frostborn Wrath: los monstruos ya no recuperan vida de forma gradual (sí lo hacían antes) — [GemCraft Wiki, Frostborn Wrath](https://gemcraft.fandom.com/wiki/Gemcraft:_Frostborn_Wrath)
- Infinitode 2: los enemigos Armored bloquean el 50 % del daño que reciben otros enemigos cercanos; la mayoría de los enemigos no jefe quita 1 punto a la base; hay un jefe al final de cada etapa — [TV Tropes, Infinitode 2](https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/Infinitode2); [Infinitode 2 Wiki, Enemies](https://infinitode-2.fandom.com/wiki/Infinitode_2_Wiki:Enemies)
- Orcs Must Die! Deathtrap: una mutación de mapa hace que los orcos revivan como esqueletos — [PC Gamer, reseña](https://www.pcgamer.com/games/action/orcs-must-die-deathtrap/)
- Orcs Must Die!: las criaturas grandes restan más puntos de rift que un orco normal — [Wikipedia, Orcs Must Die!](https://en.wikipedia.org/wiki/Orcs_Must_Die!)
- Dungeon Warfare 2: más de 30 enemigos, cada uno con un rasgo especial, y 5+ jefes — [Steam, Dungeon Warfare 2](https://store.steampowered.com/app/698540/)
- Kingdom Rush 5: 40+ enemigos de 4 razas y 5 jefes según la ficha de Steam (la wiki cuenta 45+ enemigos, 6 razas y 7 jefes); Kingdom Rush 6: 40+ enemigos de 5 facciones y 6 jefes — [Steam, Kingdom Rush 5](https://store.steampowered.com/app/2849080/); [Kingdom Rush Wiki, Alliance](https://kingdomrushtd.fandom.com/wiki/Kingdom_Rush_5:_Alliance); [Games Press](https://www.gamespress.com/IRONHIDE-LAUNCHES-KINGDOM-RUSH-6-GENESIS-TODAY-ON-STEAM-APP-STORE-AND-)

### Inferences
- Los rasgos de enemigo se prestan a un sistema de etiquetas acumulables (como las propiedades de Bloons TD 6): volador, camuflado, regenerante, fortificado, con escudo, inmune a X. Es más flexible que tipos cerrados.
- "Armadura como porcentaje por tipo de daño" (Kingdom Rush) y "matriz ataque × defensa" (Legion TD 2) son dos configuraciones del mismo módulo de resolución de daño.
- Que los enemigos ataquen torres es el interruptor que más cambia el resto del diseño: obliga a tener vida de torre, reparación y, normalmente, unidades bloqueadoras. Conviene tratarlo como módulo opcional de primer nivel.
- "Daño al jugador según la fuerza del enemigo" (Bloons TD 6, Orcs Must Die!) frente a "1 vida por enemigo" (Infinitode 2) es un parámetro por enemigo.

### Gaps
- No encontré listas verificadas de sanadores (healers) en los juegos de referencia; las fuentes leídas no los describen.
- La tabla de enemigos de Infinitode 2 y la de Sanctum 2 (resistencias por tipo) no se pudo extraer de las wikis.
- No hay detalle con fuente de los rasgos de enemigo de Element TD 2 más allá del elemento de cada oleada.

## 4. ¿Cómo funciona la economía en cada juego: recompensa por baja, ingreso por oleada, interés, edificios que generan ingresos, bonificación por llamar la oleada antes, varios recursos?

### Takeaway
La recompensa por baja es universal; lo que diferencia a los juegos es la segunda fuente de ingresos. Hay cuatro modelos: interés sobre el saldo (Defense Grid, Element TD 2), edificios o unidades generadoras (Sunflower, Banana Farm, trabajadores de Legion TD 2, mineros de Infinitode 2), ingreso ligado a atacar al rival (Legion TD 2, Line Tower Wars) y economía de producción completa con varios recursos (Mindustry, They Are Billions, Creeper World).

### Cited Findings

**Recompensa por baja e interés**
- Defense Grid: matar enemigos da recursos; los recursos sin gastar generan interés, con tasa creciente cuanto más se acumula; las bajas del láser orbital no dan recursos — [Wikipedia, Defense Grid: The Awakening](https://en.wikipedia.org/wiki/Defense_Grid:_The_Awakening)
- Defense Grid 2: recursos por baja más una generación lenta de interés en el tiempo — [Wikipedia, Defense Grid 2](https://en.wikipedia.org/wiki/Defense_Grid_2)
- Element TD 2: el oro viene de matar criaturas y del interés — [Guía de Steam](https://steamcommunity.com/sharedfiles/filedetails/?id=2360427994)
- Kingdom Rush: oro inicial fijo por nivel y oro por cada enemigo muerto — [Kingdom Rush Wiki, Vengeance](https://kingdomrushtd.fandom.com/wiki/Kingdom_Rush:_Vengeance)

**Llamar la oleada antes (early wave call)**
- Kingdom Rush: llamar una oleada antes de tiempo da oro extra y reduce el enfriamiento de los hechizos — [Level Winner, guía de Kingdom Rush 5](https://www.levelwinner.com/kingdom-rush-5-alliance-beginners-guide/)
- GemCraft: "angering" consiste en lanzar bombas de gema a la piedra de una oleada para hacerla más dura y más rentable. En Chapter 0 la fórmula era: monstruos + (grado × 2 + 3), vida + (grado × 5 + 5) %, armadura + 25 % — [GemCraft Wiki, Angering](https://gemcraft.fandom.com/wiki/Angering)
- GemCraft – Frostborn Wrath: una ranura de gema "Enraging" enfurece todas las oleadas a cambio de más experiencia; Chasing Shadows permite invocar más monstruos con las piedras de oleada — [Steam, Frostborn Wrath](https://store.steampowered.com/app/1106530/); [Steam, Chasing Shadows](https://store.steampowered.com/app/296490/)

**Edificios y unidades que generan ingresos**
- Plants vs. Zombies: el recurso es el sol; cae del cielo de día y lo producen plantas como Sunflower y Sun-shroom; de noche no cae sol y hay que usar hongos baratos — [Wikipedia, Plants vs. Zombies](https://en.wikipedia.org/wiki/Plants_vs._Zombies_(video_game))
- Plants vs. Zombies: el coste del Sunflower se redujo a la mitad durante el desarrollo para que los novatos entendieran la importancia de la economía — [Wikipedia, Plants vs. Zombies](https://en.wikipedia.org/wiki/Plants_vs._Zombies_(video_game))
- Bloons TD 6: el dinero llega al reventar bloons, al final de cada ronda y por habilidades de torres — [Wikipedia, Bloons TD 6](https://en.wikipedia.org/wiki/Bloons_TD_6)
- Bloons TD 6: la Banana Farm base (1.250 $ en Medium) produce hasta 4 racimos por ronda, 80 $ en total; los racimos hay que recogerlos y se pudren a los 15 segundos; las mejoras dan cajas, cuenta bancaria o recogida automática — [Bloons Wiki, Banana Farm (BTD6)](https://bloons.fandom.com/wiki/Banana_Farm_(BTD6))
- Bloons TD 6: Half Cash reduce a la mitad todos los ingresos; Deflation no da dinero extra; CHIMPS desactiva todo ingreso salvo el de reventar — [Bloons Wiki, Money](https://bloons.fandom.com/wiki/Money)
- Infinitode 2: los mineros se colocan sobre casillas fuente y extraen cinco recursos (Scalar, Vector, Matrix, Tensor, Infiar) que pagan la investigación entre partidas; tardan 60–80 s en desplegarse; cada minero del mismo tipo cuesta un 60 % más y se vende por el 50 % — [Infinitode 2 Wiki, Miners](https://infinitode-2.fandom.com/wiki/Miners)

**Ingreso ligado a atacar al rival**
- Legion TD 2: dos recursos. El oro se cobra al final de cada fase de batalla en cantidad igual al "income"; el income sube de forma inmediata y permanente cada vez que se gasta mythium — [Legion TD 2 Wiki, Income](https://legiontd2.wiki.gg/wiki/Income)
- Legion TD 2: cada trabajador cuesta 50 de oro y genera 1 de mythium cada 10 segundos — [Legion TD 2 Wiki, Worker](https://legiontd2.wiki.gg/wiki/Worker)
- Legion TD 2: el mythium paga mercenarios, que atacan al rival en la siguiente fase de batalla, y mejoras del Rey; los mercenarios "power" son más fuertes pero dan menos income — [Legion TD 2 Wiki, Mercenary](https://legiontd2.wiki.gg/wiki/Mercenary); [Legion TD 2 Wiki, Mythium](https://legiontd2.wiki.gg/wiki/Mythium)
- Legion TD (Warcraft III): oro para desplegar soldados defensores y madera para enviar atacantes; el oro compra wisps que recolectan madera y la madera mejora al rey — [Wikipedia, Legion TD](https://en.wikipedia.org/wiki/Legion_TD)
- Line Tower Wars: se gana ingreso enviando criaturas a los rivales — [Hive Workshop, Line Tower Wars: Reforged](https://www.hiveworkshop.com/threads/line-tower-wars-reforged.354130)

**Economía con topes en híbridos de acción**
- Orcs Must Die!: dinero inicial, dinero por orco muerto y al completar oleadas, y monedas que sueltan algunos monstruos y hay que recoger — [Wikipedia, Orcs Must Die!](https://en.wikipedia.org/wiki/Orcs_Must_Die!)
- Dungeon Defenders: el maná sale de enemigos y cofres entre oleadas y paga defensas y habilidades; cada héroe lleva un máximo de 40 de maná en nivel 1 y 2.020 en nivel 100; además hay un tope de DU por mapa — [Dungeon Defenders Wiki, Mana](https://dungeondefenders.fandom.com/wiki/Mana); [Wikipedia, Dungeon Defenders](https://en.wikipedia.org/wiki/Dungeon_Defenders)
- Sanctum 2: una reseña de usuario (vista en un resumen de búsqueda; puede ser de Metacritic o de GameSpot) describe recursos fijos por oleada y un tope de 10 torres; la reseña de PC Invasion cuenta discusiones en cooperativo sobre quién recoge los recursos — [Metacritic, reseñas de usuarios](https://legacy.prod.metacritic.com/game/pc/sanctum-2/user-reviews); [GameSpot, reseña de usuario](https://www.gamespot.com/sanctum-2/user-reviews/2200-12708371/); [PC Invasion, reseña](https://pcinvasion.com/?p=38525)

**Economía de producción con varios recursos**
- They Are Billions: ocho recursos (oro, comida, trabajadores, madera, piedra, hierro, petróleo, energía); las Villages of Doom se saquean a cambio de provocar enjambres — [Wikipedia, They Are Billions](https://en.wikipedia.org/wiki/They_Are_Billions)
- Mindustry: extracción, transporte y procesado de materiales (16 en Serpulo, 10 en Erekir); los sectores capturados producen y exportan materiales a otros sectores — [Wikipedia, Mindustry](https://en.wikipedia.org/wiki/Mindustry)
- Creeper World: los colectores necesitan espacio y conexión a la red; un colector aislado por el fluido deja de producir — [Wikipedia, Creeper World](https://en.wikipedia.org/wiki/Creeper_World)
- GemCraft: el maná es moneda y vida a la vez: paga gemas y estructuras, y también el destierro de cada monstruo que llega al Orbe; quedarse sin maná para desterrar es la derrota. Subir el nivel del Mana Pool multiplica todas las fuentes de maná — [GemCraft Wiki, Mana pool](https://gemcraft.fandom.com/wiki/Mana_pool)

### Inferences
- La economía se descompone en fuentes independientes y sumables: saldo inicial, recompensa por baja, pago por oleada, interés, generadores colocables, bonificación por adelantar oleada. Un motor puede activar cada una con un interruptor y un parámetro.
- Los generadores colocables (Sunflower, Banana Farm) compiten por casillas con las torres; ese conflicto de espacio es parte del diseño y solo funciona si el espacio de construcción es escaso.
- "Moneda = vida" (GemCraft) y "tope de capacidad además de moneda" (DU de Dungeon Defenders) son dos variantes baratas que cambian mucho las decisiones.
- El ingreso por enviar unidades solo tiene sentido con PvP; pertenece al módulo competitivo, no a la economía base.

### Gaps
- No pude confirmar con la wiki la fórmula de dinero de fin de ronda de Bloons TD 6 ni el dinero inicial por dificultad.
- No encontré la tasa de interés ni el intervalo de pago de Element TD 2 ni de Defense Grid.
- La cuantía de la bonificación por llamar la oleada antes en Kingdom Rush (oro por segundo adelantado) no aparece en las fuentes leídas.

## 5. ¿Qué hace el jugador además de colocar torres: héroes, hechizos y habilidades activas, combate en primera o tercera persona, unidades bloqueadoras (cuarteles, soldados), trampas?

### Takeaway
Casi ningún juego de referencia se limita a colocar torres. Las capas activas más repetidas son: hechizos globales con enfriamiento (Kingdom Rush, Defense Grid, GemCraft), un héroe móvil (Kingdom Rush, Bloons TD 6), unidades que bloquean el paso (cuarteles y refuerzos de Kingdom Rush, guardianes de Orcs Must Die!, Wall-nut de Plants vs. Zombies) y control directo de un avatar que dispara (Sanctum, Orcs Must Die!, Dungeon Defenders, Mindustry).

### Cited Findings

**Hechizos y habilidades globales**
- Kingdom Rush: dos habilidades de uso libre en el mapa con recarga: lluvia de meteoros (daño en área) y refuerzos (soldados que bloquean y distraen) — [Wikipedia, Kingdom Rush](https://en.wikipedia.org/wiki/Kingdom_Rush)
- Kingdom Rush 6: 9 hechizos equipables, con árbol de mejora individual por hechizo — [Steam, Kingdom Rush 6](https://store.steampowered.com/app/4259190/)
- Defense Grid: láser orbital que destruye todo en su zona; no está disponible en las primeras misiones y tarda en recargar. En Defense Grid 2 se elige una habilidad especial (o ninguna) al empezar el nivel y el láser tarda varios minutos en cargarse — [Wikipedia, Defense Grid: The Awakening](https://en.wikipedia.org/wiki/Defense_Grid:_The_Awakening); [Wikipedia, Defense Grid 2](https://en.wikipedia.org/wiki/Defense_Grid_2)
- GemCraft: hechizos de golpe (freeze, whiteout) y hechizos que potencian gemas; las gemas también se lanzan como bombas — [Steam, Frostborn Wrath](https://store.steampowered.com/app/1106530/); [GemCraft Wiki, Gems](https://gemcraft.fandom.com/wiki/Gems)
- Infinitode 2: habilidades consumibles compradas antes de la partida, hasta 6 distintas equipadas; no tienen enfriamiento pero gastan energía (1 punto cada 60 s de juego, máximo 10) — [Infinitode 2 Wiki, Abilities](https://infinitode-2.fandom.com/wiki/Abilities)
- Bloons TD 6: "powers" de un solo uso comprados con Monkey Money — [Wikipedia, Bloons TD 6](https://en.wikipedia.org/wiki/Bloons_TD_6)
- Legion TD 2: el Rey se defiende solo y lanza hechizos de área (Chain Frost, Judgement, Lightning Hammer, Immolation); el jugador solo decide sus mejoras — [Legion TD 2 Wiki, King](https://legiontd2.wiki.gg/wiki/King)
- Creeper World 4: armas orbitales y ataques llamados desde órbita en fases avanzadas — [Steam, Creeper World 4](https://store.steampowered.com/app/848480/)

**Héroes**
- Kingdom Rush: un héroe más fuerte que un soldado, que se mueve libremente por el nivel, tiene habilidades propias que mejoran con la experiencia ganada en el nivel y reaparece al cabo de un tiempo si cae — [Wikipedia, Kingdom Rush](https://en.wikipedia.org/wiki/Kingdom_Rush); [Kingdom Rush Wiki](https://kingdomrushtd.fandom.com/wiki/Kingdom_Rush)
- Kingdom Rush 5: Alliance: dos héroes a la vez por nivel (15 héroes según la ficha de Steam, 16 según la wiki) — [Steam, Kingdom Rush 5](https://store.steampowered.com/app/2849080/); [Kingdom Rush Wiki, Alliance](https://kingdomrushtd.fandom.com/wiki/Kingdom_Rush_5:_Alliance)
- Bloons TD 6: los héroes son una categoría de torre; solo se coloca uno por jugador y partida, tienen una única ruta de niveles que sube sola con la experiencia de héroe acumulada por rondas, o pagando dinero de la partida — [Bloons Wiki, Heroes](https://bloons.fandom.com/wiki/Heroes); [Wikipedia, Bloons TD 6](https://en.wikipedia.org/wiki/Bloons_TD_6)

**Unidades bloqueadoras**
- Kingdom Rush: los cuarteles entrenan soldados que combaten cuerpo a cuerpo y frenan a los enemigos — [Wikipedia, Kingdom Rush](https://en.wikipedia.org/wiki/Kingdom_Rush)
- Kingdom Rush: una lista de recomendaciones de 2026 (leída solo a través de un resumen de búsqueda) describe el bucle central como "los cuarteles retienen a los enemigos y las torres castigan el atasco" — [GameGeeker, lista 2026](https://gamegeeker.com/editors-picks/best-tower-defense-games-on-steam-2026)
- Kingdom Rush 6: algunos niveles ofrecen mercenarios contratables — [Pocket Gamer, reseña](https://www.pocketgamer.com/kingdom-rush-6-genesis/review/)
- Plants vs. Zombies: hay plantas que disparan, que explotan y que bloquean (Wall-nut hace de muro) — [Wikipedia, Plants vs. Zombies](https://en.wikipedia.org/wiki/Plants_vs._Zombies_(video_game))
- Orcs Must Die! 2: los guardianes actúan solos, pueden ser heridos y derribados por los orcos, y se recuperan en la pausa larga — [Wikipedia, Orcs Must Die! 2](https://en.wikipedia.org/wiki/Orcs_Must_Die!_2)
- Mindustry: el jugador fabrica sus propias unidades de combate (35 fabricables en Serpulo, en cinco niveles) — [Wikipedia, Mindustry](https://en.wikipedia.org/wiki/Mindustry)

**Avatar con combate directo**
- Sanctum: el jugador se mueve por el nivel durante la oleada y dispara en primera persona con 3 armas mejorables; tocar a un enemigo empuja al jugador hacia atrás pero no le hace daño — [Wikipedia, Sanctum](https://en.wikipedia.org/wiki/Sanctum_(2011_video_game))
- Sanctum 2: cuatro clases de personaje con armas propias y carga de torres, armas y ventajas (perks) a elegir — [Steam, Sanctum 2](https://store.steampowered.com/app/210770/)
- Orcs Must Die!: vista en tercera persona; el jugador lucha con armas y hechizos que gastan maná, puede colocar trampas en mitad del combate, y si muere reaparece en el rift a costa de puntos de rift — [Wikipedia, Orcs Must Die!](https://en.wikipedia.org/wiki/Orcs_Must_Die!)
- Orcs Must Die! 3: War Machines, trampas de gran tamaño que el jugador monta y dispara — [Steam, Orcs Must Die! 3](https://store.steampowered.com/app/1522820/)
- Dungeon Defenders: los héroes pelean cuerpo a cuerpo o a distancia, pueden morir y reaparecen a los pocos segundos salvo en modo hardcore — [Wikipedia, Dungeon Defenders](https://en.wikipedia.org/wiki/Dungeon_Defenders)
- Mindustry: el jugador controla una pequeña nave constructora desplegada desde el núcleo — [Wikipedia, Mindustry](https://en.wikipedia.org/wiki/Mindustry)

**Recolección manual y ritmo**
- Plants vs. Zombies: el sol se recoge haciendo clic; el remaster de 2025 añade un "Sun Magnet" de recogida masiva — [Wikipedia, Plants vs. Zombies](https://en.wikipedia.org/wiki/Plants_vs._Zombies_(video_game)); [Wikipedia, Plants vs. Zombies: Replanted](https://en.wikipedia.org/wiki/Plants_vs._Zombies:_Replanted)
- Control de velocidad: Defense Grid permite acelerar y volver a un punto de control guardado automáticamente; GemCraft – Chasing Shadows tiene botón de velocidad ×9; Replanted acelera hasta ×2,5; They Are Billions se puede pausar para dar órdenes — [Wikipedia, Defense Grid: The Awakening](https://en.wikipedia.org/wiki/Defense_Grid:_The_Awakening); [GemCraft Wiki, Chasing Shadows](https://gemcraft.fandom.com/wiki/GemCraft_Chapter_2:_Chasing_Shadows); [Wikipedia, Plants vs. Zombies: Replanted](https://en.wikipedia.org/wiki/Plants_vs._Zombies:_Replanted); [Wikipedia, They Are Billions](https://en.wikipedia.org/wiki/They_Are_Billions)

### Inferences
- Las capas activas forman una escalera de coste de desarrollo: hechizos globales (barato), héroe móvil con órdenes de punto de reunión (medio), unidades bloqueadoras con combate cuerpo a cuerpo (medio-alto, exige IA de enfrentamiento) y avatar con control directo (alto, casi otro género).
- Héroe y unidades bloqueadoras comparten casi todo el sistema (unidad aliada con vida, cuerpo a cuerpo, reaparición); conviene diseñarlos como un único módulo de "unidades aliadas".
- Velocidad de juego, pausa con órdenes y rebobinado a punto de control son funciones de calidad de vida presentes en los juegos mejor valorados y deberían ser parte del núcleo, no un módulo.

### Gaps
- No encontré con fuente las reglas del punto de reunión (rally point) de los cuarteles de Kingdom Rush ni el número de soldados por cuartel.
- No extraje ninguna página sobre habilidades activas de torre con enfriamiento individual en Bloons TD 6, así que no puedo confirmar cómo funcionan.

## 6. ¿Qué estructura de oleadas y modos de juego existen: oleadas fijas guionizadas, modo infinito, modificadores de dificultad, modos de desafío, cooperativo, PvP competitivo?

### Takeaway
La base es siempre una campaña de oleadas guionizadas con vista previa de lo que viene; sobre ella los juegos más longevos apilan tres cosas: un modo infinito, modificadores de dificultad que el jugador activa a cambio de más recompensa, y variantes de reglas por nivel. El cooperativo es estándar en los híbridos de acción; el PvP solo es central en Legion TD 2 y Element TD 2.

### Cited Findings

**Oleadas guionizadas y vista previa**
- Defense Grid: una cinta en la parte superior avisa de la formación de la oleada siguiente; en Defense Grid 2 los iconos muestran qué tipos de alienígena trae cada oleada — [Wikipedia, Defense Grid: The Awakening](https://en.wikipedia.org/wiki/Defense_Grid:_The_Awakening); [Wikipedia, Defense Grid 2](https://en.wikipedia.org/wiki/Defense_Grid_2)
- Bloons TD 6: cada ronda es un conjunto predefinido de bloons; solo el modo Apopalypse las aleatoriza — [Bloons Wiki, Bloons TD 6](https://bloons.fandom.com/wiki/Bloons_TD_6)
- Bloons TD 6, dificultades: Easy 200 vidas, rondas 1–40, torres más baratas y bloons más lentos; Medium 150 vidas, rondas 1–60; Hard 100 vidas, empieza en la ronda 3 y acaba en la 80, torres más caras y bloons más rápidos — [Bloons Wiki, Difficulty](https://bloons.fandom.com/wiki/Difficulty)
- Orcs Must Die!: entre 4 y 12 oleadas por nivel; cada tres oleadas hay una pausa en la que el jugador decide cuándo empieza la siguiente (salvo en Nightmare) — [Wikipedia, Orcs Must Die!](https://en.wikipedia.org/wiki/Orcs_Must_Die!)
- Dungeon Defenders: niveles de unas 5 oleadas; en dificultades bajas la fase de preparación no tiene límite de tiempo — [Wikipedia, Dungeon Defenders](https://en.wikipedia.org/wiki/Dungeon_Defenders)
- Sanctum: fase de construcción y fase de exterminio separadas; la información de las oleadas siguientes está en el menú de pausa — [Wikipedia, Sanctum](https://en.wikipedia.org/wiki/Sanctum_(2011_video_game))
- Plants vs. Zombies: 5 etapas de 10 niveles; cada oleada es más densa y hay una oleada enorme marcada con un zombi abanderado a mitad y al final; el quinto nivel de cada etapa es un minijuego y el décimo da las plantas por cinta transportadora — [Wikipedia, Plants vs. Zombies](https://en.wikipedia.org/wiki/Plants_vs._Zombies_(video_game))
- GemCraft – Frostborn Wrath: oleadas enlazadas (dos invocadas a la vez) — [GemCraft Wiki, Frostborn Wrath](https://gemcraft.fandom.com/wiki/Gemcraft:_Frostborn_Wrath)
- Element TD 2: 55 oleadas que acaban en un jefe infinito — [Steam, Element TD 2](https://store.steampowered.com/app/1018830/)

**Modo infinito (endless)**
- Bloons TD 6: Freeplay tras la última ronda; a partir de la 81 todos los bloons aceleran cada ronda y los de clase MOAB ganan fuerza y velocidad — [Bloons Wiki, Freeplay Mode](https://bloons.fandom.com/wiki/Freeplay_Mode); [Bloons Wiki, Difficulty](https://bloons.fandom.com/wiki/Difficulty)
- GemCraft – Chasing Shadows: Endurance se abre al ganar el nivel y llega hasta la oleada 999; en Frostborn Wrath es un modo aparte desde la oleada 1 — [GemCraft Wiki, Chasing Shadows](https://gemcraft.fandom.com/wiki/GemCraft_Chapter_2:_Chasing_Shadows); [GemCraft Wiki, Frostborn Wrath](https://gemcraft.fandom.com/wiki/Gemcraft:_Frostborn_Wrath)
- Sanctum 2: Survival repite el conjunto de oleadas del mapa subiendo en 1 el rango (vida) de cada enemigo en cada vuelta y activa un Feat of Strength aleatorio cada 4 oleadas (en las oleadas 5, 9, 13, 17 y 21) — [Sanctum Wiki, Game Modes](https://sanctum.fandom.com/wiki/Game_Modes)
- Orcs Must Die! 2 y 3: modo Endless; Infinitode 2: modo Endless con enemigos más fuertes y un árbol de investigación exclusivo; Dungeon Warfare 2: modo infinito y mazmorras procedurales ilimitadas — [Wikipedia, Orcs Must Die! 2](https://en.wikipedia.org/wiki/Orcs_Must_Die!_2); [Steam, Infinitode 2](https://store.steampowered.com/app/937310/); [Steam, Dungeon Warfare 2](https://store.steampowered.com/app/698540/)

**Modificadores de dificultad elegidos por el jugador**
- GemCraft – Chasing Shadows: 3 dificultades (Looming, Glaring, Haunting) y 9 battle traits de 7 niveles; cada rasgo añade una oleada — [GemCraft Wiki, Chasing Shadows](https://gemcraft.fandom.com/wiki/GemCraft_Chapter_2:_Chasing_Shadows)
- GemCraft – Frostborn Wrath: 15 battle traits de hasta 12 niveles, combinables libremente; cada nivel suma un 10 % al multiplicador de experiencia, hasta ×19 con todo al máximo — [GemCraft Wiki, Battle Traits (GCFW)](https://gemcraft.fandom.com/wiki/Battle_Traits_(GCFW))
- Sanctum 2: 5 Feats of Strength; cada uno suma un 20 % de experiencia, hasta el 100 %. El modo Easy da a los enemigos el 50 % de vida y no admite feats — [Sanctum Wiki, Feats of Strength](https://sanctum.fandom.com/wiki/Feats_of_Strength); [Sanctum Wiki, Game Modes](https://sanctum.fandom.com/wiki/Game_Modes)
- Dungeon Warfare 2: el jugador mezcla runas de dificultad para subir reto y recompensa en cada nivel — [Steam, Dungeon Warfare 2](https://store.steampowered.com/app/698540/)
- Element TD 2: 10 modificadores de partida — [Steam, Element TD 2](https://store.steampowered.com/app/1018830/)
- Dungeon Defenders: la dificultad la fija el anfitrión y escala fuerza, número y tipo de monstruos también según el número de jugadores; el modo hardcore mejora recompensas e impide reaparecer — [Wikipedia, Dungeon Defenders](https://en.wikipedia.org/wiki/Dungeon_Defenders)
- Orcs Must Die! Deathtrap: los mapas traen mutaciones (suelo corrupto que impide colocar trampas, derrota inmediata al morir); tras cada misión el jugador decide guardar las recompensas o "apostar" y seguir a otro mapa conservando mejoras y mutaciones — [PC Gamer, reseña](https://www.pcgamer.com/games/action/orcs-must-die-deathtrap/)

**Variantes de reglas por nivel (desafíos)**
- Kingdom Rush: al ganar un nivel con 3 estrellas se abren Heroic Challenge (1 vida, 6 oleadas grandes, límite de nivel de mejora) e Iron Challenge (1 vida, una oleada larga, 1 o 2 tipos de torre bloqueados, sin recuento de enemigos) — [Kingdom Rush Wiki, Heroic Challenge](https://kingdomrushtd.fandom.com/wiki/Heroic_Challenge); [Kingdom Rush Wiki, Iron Challenge](https://kingdomrushtd.fandom.com/wiki/Iron_Challenge)
- Kingdom Rush 6: cinco modos por nivel: Classic (8 torres clásicas, 2 hechizos, 1 héroe), Iron Challenge, Blitz (3 oleadas más rápidas con más oro), Hero Party (4 héroes, sin hechizos) y Spell Rush (sin héroes, hechizos más rápidos) — [Games Press](https://www.gamespress.com/IRONHIDE-LAUNCHES-KINGDOM-RUSH-6-GENESIS-TODAY-ON-STEAM-APP-STORE-AND-)
- Bloons TD 6: CHIMPS desactiva continuaciones, vidas extra, ingresos, Monkey Knowledge, powers y venta; va de la ronda 6 a la 100 con precios de Hard — [Bloons Wiki, C.H.I.M.P.S.](https://bloons.fandom.com/wiki/C.H.I.M.P.S.)
- Bloons TD 6: eventos (carreras, Odysseys, Boss Bloons, Contested Territory), desafíos diarios, editor de desafíos y mapas personalizados — [Bloons Wiki, Bloons TD 6](https://bloons.fandom.com/wiki/Bloons_TD_6)
- Defense Grid: al completar un nivel se abren desafíos sobre el mismo mapa; Defense Grid 2 anuncia cientos de variantes de desafío, editor de niveles y Steam Workshop — [Wikipedia, Defense Grid: The Awakening](https://en.wikipedia.org/wiki/Defense_Grid:_The_Awakening); [Steam, Defense Grid 2](https://store.steampowered.com/app/221540/)
- Plants vs. Zombies: 20 minijuegos, modo Puzzle (Vasebreaker e I, Zombie, este último un tower defense inverso donde el jugador coloca zombis) y Survival — [Wikipedia, Plants vs. Zombies](https://en.wikipedia.org/wiki/Plants_vs._Zombies_(video_game))
- Orcs Must Die! 2: desafíos semanales que limitan a uno o dos tipos de trampa; Orcs Must Die! 3 añade War Scenarios con ejércitos de hasta 1.000 orcos y el modo Scramble, con modificadores que se acumulan nivel a nivel — [Wikipedia, Orcs Must Die! 2](https://en.wikipedia.org/wiki/Orcs_Must_Die!_2); [Wikipedia, Orcs Must Die! 3](https://en.wikipedia.org/wiki/Orcs_Must_Die!_3); [Steam, Orcs Must Die! 3](https://store.steampowered.com/app/1522820/)
- GemCraft – Frostborn Wrath: modo Trial con tipos de gema, hechizos y dificultad fijos — [Steam, Frostborn Wrath](https://store.steampowered.com/app/1106530/)

**Cooperativo**
- Bloons TD 6: cooperativo de 2 a 4 jugadores (desde la versión 11.0, 2 de julio de 2019); cada jugador construye solo en su zona del mapa — [Bloons Wiki, Co-Op Mode (BTD6)](https://bloons.fandom.com/wiki/Co-Op_Mode_(BTD6))
- Orcs Must Die! 2 y 3: cooperativo de 2; en el 2 cada jugador lleva 5 trampas u objetos más su arma. Deathtrap: 4 jugadores, con dificultad que escala por jugador — [Wikipedia, Orcs Must Die! 2](https://en.wikipedia.org/wiki/Orcs_Must_Die!_2); [PC Gamer, reseña](https://www.pcgamer.com/games/action/orcs-must-die-deathtrap/)
- Sanctum 2: cooperativo de 4; Dungeon Defenders: de 1 a 4 (a veces 6); Element TD 2: cooperativo de hasta 8 — [Steam, Sanctum 2](https://store.steampowered.com/app/210770/); [Wikipedia, Dungeon Defenders](https://en.wikipedia.org/wiki/Dungeon_Defenders); [Steam, Element TD 2](https://store.steampowered.com/app/1018830/)
- Plants vs. Zombies: Replanted (2025): cooperativo y Versus solo locales; sin multijugador en línea — [Wikipedia, Plants vs. Zombies: Replanted](https://en.wikipedia.org/wiki/Plants_vs._Zombies:_Replanted)

**PvP competitivo**
- Legion TD 2: partidas emparejadas 2v2 y 4v4; gana quien mata al Rey rival; además campaña de 8–12 horas, 10 niveles de IA, desafíos semanales y torneo mensual — [Steam, Legion TD 2](https://store.steampowered.com/app/469600/)
- Element TD 2: todos contra todos de 8 jugadores y 1v1 clasificatorio, con tablas de clasificación y repeticiones — [Steam, Element TD 2](https://store.steampowered.com/app/1018830/)
- Defense Grid 2: cooperativo en línea y jugador contra jugador — [Steam, Defense Grid 2](https://store.steampowered.com/app/221540/)
- Mindustry: servidores comunitarios cooperativos y PvP por equipos o todos contra todos; mapas de "attack" con bases enemigas que destruir — [Wikipedia, Mindustry](https://en.wikipedia.org/wiki/Mindustry)
- Squadron Tower Defense era en 2013 la partida personalizada más jugada del Arcade de StarCraft II en Norteamérica — [Dignitas, 2013](https://dignitas.gg/articles/blogs/Starcraft-II/2741/Fun-Starcraft-2-Custom-Maps-That-You-Should-Try)

### Inferences
- "Modo" se puede expresar como un conjunto de reglas sobre el mismo nivel: vidas, torres permitidas, velocidad, ingresos, héroes sí o no. Kingdom Rush 6 y CHIMPS son exactamente eso. Un sistema de reglas declarativas por modo da mucho contenido con poco arte nuevo.
- Los modificadores apilables con multiplicador de recompensa (battle traits, feats, runas) aparecen en cuatro juegos de nicho con valoraciones altas: son la forma más barata de dar rejugabilidad a una campaña fija.
- El modo infinito necesita una regla de escalado explícita (rango +1 por vuelta en Sanctum 2, aceleración por ronda en Bloons TD 6) y un generador de oleadas, además de las oleadas guionizadas.
- El cooperativo con zonas de construcción por jugador (Bloons TD 6) es mucho más simple que el PvP con envío de unidades; son dos módulos de red distintos.

### Gaps
- No encontré el número de rondas de Impoppable en Bloons TD 6 en la página leída (CHIMPS acaba en la 100).
- No hay fuente leída que detalle cómo funciona el PvP de Defense Grid 2; IGN solo lo califica de lento.
- No confirmé si Kingdom Rush 5 tiene modo infinito; Steam solo cita "3 modos de juego".

## 7. ¿Qué metaprogresión existe entre niveles: estrellas, árboles de talentos, desbloqueos, equipamientos?

### Takeaway
El patrón estándar es: valoración por nivel (estrellas, calaveras o medallas) que se canjea por mejoras permanentes reasignables, más desbloqueo gradual de torres al avanzar la campaña. Otros juegos añaden una segunda capa larga: nivel de cuenta con árbol de talentos (GemCraft, Bloons TD 6), botín con estadísticas (Dungeon Defenders, Dungeon Warfare 2) o investigación con cientos de nodos (Infinitode 2).

### Cited Findings

**Valoración por nivel canjeable**
- Kingdom Rush: de 1 a 3 estrellas según las vidas restantes de 20 (18–20: tres; 6–17: dos; 1–5: una); las estrellas compran mejoras permanentes de 1 a 4 estrellas cada una, en seis rutas (una por cada tipo de torre básico; el texto leído se corta antes de nombrar las otras dos), y se pueden reasignar en cualquier momento — [Kingdom Rush Wiki](https://kingdomrushtd.fandom.com/wiki/Kingdom_Rush)
- Kingdom Rush: Heroic e Iron Challenge dan una estrella extra cada uno en los tres primeros juegos; en Vengeance y Alliance los puntos de mejora solo salen de la campaña — [Kingdom Rush Wiki, Heroic Challenge](https://kingdomrushtd.fandom.com/wiki/Heroic_Challenge); [Kingdom Rush Wiki, Upgrades](https://kingdomrushtd.fandom.com/wiki/Upgrades)
- Kingdom Rush 6: árbol de mejora individual para cada héroe y cada hechizo, más mejoras globales de torres reajustables entre niveles — [Steam, Kingdom Rush 6](https://store.steampowered.com/app/4259190/)
- Orcs Must Die!: de 1 a 5 calaveras según puntos de rift restantes y tiempo; cada trampa tiene una mejora comprable con calaveras; cada nivel superado por primera vez da una trampa u objeto nuevo — [Wikipedia, Orcs Must Die!](https://en.wikipedia.org/wiki/Orcs_Must_Die!)
- Orcs Must Die! 2: cada trampa sube 3 niveles y tiene mejoras opcionales de las que solo una está activa; las 5 primeras calaveras de un nivel se ganan una vez y las de bonificación, cada partida — [Wikipedia, Orcs Must Die! 2](https://en.wikipedia.org/wiki/Orcs_Must_Die!_2)
- Defense Grid: medallas según el rendimiento y tabla de clasificación en Steam — [Wikipedia, Defense Grid: The Awakening](https://en.wikipedia.org/wiki/Defense_Grid:_The_Awakening)

**Nivel de cuenta y árboles**
- Bloons TD 6: las mejoras de cada torre no están disponibles de inicio; se desbloquean subiendo la experiencia de esa torre. Monkey Knowledge tiene 6 árboles (Primary, Military, Magic, Support, Heroes, Powers) y da 1 punto por casi cada nivel de cuenta desde el 30 — [Wikipedia, Bloons TD 6](https://en.wikipedia.org/wiki/Bloons_TD_6); [Bloons Wiki, Monkey Knowledge (BTD6)](https://bloons.fandom.com/wiki/Monkey_Knowledge_(BTD6))
- Bloons TD 6: Monkey Money (se gana o se compra con dinero real) paga héroes, powers y continuaciones; los Trophies de eventos semanales dan cosméticos — [Wikipedia, Bloons TD 6](https://en.wikipedia.org/wiki/Bloons_TD_6)
- GemCraft – Chasing Shadows: más de dos docenas de habilidades pasivas; cada nivel de habilidad cuesta más puntos y los puntos sin gastar suman maná inicial; más de 400 logros que dan puntos de habilidad — [GemCraft Wiki, Chasing Shadows](https://gemcraft.fandom.com/wiki/GemCraft_Chapter_2:_Chasing_Shadows); [Steam, Chasing Shadows](https://store.steampowered.com/app/296490/)
- GemCraft: talismán con fragmentos encajables que dan bonificaciones y se mejoran con shadow cores; en Frostborn Wrath es una rejilla de 5 × 5 — [GemCraft Wiki, Frostborn Wrath](https://gemcraft.fandom.com/wiki/Gemcraft:_Frostborn_Wrath)
- Sanctum 2: el rango de jugador desbloquea armas, torres y perks; 63 perks (25 del juego base y 38 de DLC) y hasta 3 ranuras, abiertas en los rangos 4, 8 y 12 — [Sanctum Wiki, Perks](https://sanctum.fandom.com/wiki/Perks)
- Dungeon Warfare 2: la experiencia da mejoras pasivas a las trampas y puntos de habilidad; 3 árboles de 11 habilidades (Brute, Elite y Greed según un resumen de listados) y más de 30 objetos equipables — [Steam, Dungeon Warfare 2](https://store.steampowered.com/app/698540/); [Vaporlens](https://vaporlens.app/app/698540/dungeon_warfare_2)
- Infinitode 2: más de 400 investigaciones pagadas con "green papers", recursos minados y a veces tiempo o estrellas de nivel; el modo Endless abre investigaciones exclusivas; 36+ trofeos con bonificaciones — [Infinitode 2 Wiki, Researches](https://infinitode-2.fandom.com/wiki/Researches); [Steam, Infinitode 2](https://store.steampowered.com/app/937310/)

**Personajes persistentes y botín**
- Dungeon Defenders: personajes persistentes que suben de nivel y reparten puntos entre atributos propios y de sus defensas; el equipo sale de monstruos, cofres y tienda, y se mejora con maná acumulado — [Wikipedia, Dungeon Defenders](https://en.wikipedia.org/wiki/Dungeon_Defenders)
- Orcs Must Die!: las Weavers venden mejoras válidas solo para ese intento, desde un pequeño árbol tecnológico; Deathtrap añade metaprogresión de héroe, armas y trampas entre partidas — [Wikipedia, Orcs Must Die!](https://en.wikipedia.org/wiki/Orcs_Must_Die!); [Steam, Orcs Must Die! Deathtrap](https://store.steampowered.com/app/2273980/)

**Desbloqueo por campaña y metajuegos laterales**
- Plants vs. Zombies: casi cada nivel da una planta nueva; las monedas compran mejoras en la tienda de Crazy Dave; el Zen Garden genera monedas; al acabar la aventura se puede rejugar con tres plantas impuestas al azar por nivel — [Wikipedia, Plants vs. Zombies](https://en.wikipedia.org/wiki/Plants_vs._Zombies_(video_game))
- Plants vs. Zombies: los modos extra se bloquearon tras avanzar en la aventura porque en las pruebas distraían a los jugadores de ella — [Wikipedia, Plants vs. Zombies](https://en.wikipedia.org/wiki/Plants_vs._Zombies_(video_game))
- Element TD 2 (campaña): hay que desbloquear tanto los elementos base como la torre dual o triple antes de poder construirla — [Debate de Steam con el desarrollador](https://steamcommunity.com/app/1018830/discussions/0/3076503022329321096)
- Mindustry: investigación de tecnologías y campaña por sectores (unos 260 mapas procedurales desde la versión 6.0) — [Wikipedia, Mindustry](https://en.wikipedia.org/wiki/Mindustry); [PC Gamer, Mindustry 6.0](https://www.pcgamer.com/the-factory-building-tower-defense-of-mindustry-gets-a-huge-60-update)
- Legion TD 2: sin progresión de poder; las compras dentro del juego son solo cosméticas — [Steam, Legion TD 2](https://store.steampowered.com/app/469600/)

### Inferences
- La metaprogresión de Kingdom Rush (moneda por rendimiento + mejoras reasignables gratis) es la más segura para un primer juego: da sensación de avance sin bloquear al jugador en una mala elección.
- Los modos de reto que anulan la metaprogresión (CHIMPS, Trial de GemCraft) aparecen justo en los juegos con más progresión permanente: sirven de prueba "limpia" de habilidad y conviene preverlos si el motor admite mejoras permanentes.
- La progresión basada en experiencia acumulada se critica como "grind" en varios juegos (ver pregunta 8); en las fuentes leídas no aparece esa crítica para la basada en rendimiento por nivel (estrellas, calaveras).

### Gaps
- No pude leer el detalle de la metaprogresión de Orcs Must Die! 3 ni de Deathtrap (la wiki no devolvió contenido útil).
- No encontré descripción con fuente de la metaprogresión de Defense Grid 2 (modificadores de torre que menciona IGN).
- No hay datos leídos sobre la progresión de Creeper World 3 y 4 más allá de las mejoras de tecnología dentro de la misión.

## 8. ¿Qué mecánicas elogian o critican las reseñas y los post-mortem como causa del éxito o fracaso de cada juego?

### Takeaway
Lo que se elogia de forma consistente es profundidad con pocas piezas claras (cuatro torres con ramas en Kingdom Rush, complejidad bajo una superficie accesible en Bloons TD 6), enemigos que interactúan con las defensas y tutoriales integrados (Plants vs. Zombies) y modos que rejugan el mismo contenido. Lo que se critica: progresión que obliga a repetir, cambios de fórmula hacia roguelite o acción que diluyen la estrategia (Deathtrap, Sanctum 2), campañas pobres añadidas a un modo supervivencia fuerte (They Are Billions) y micropagos dentro de juegos de pago.

### Cited Findings

**Ficha comercial de cada juego (Steam y SteamSpy, consulta del 30-12-2026)**

| Juego | Lanzamiento en Steam | Desarrollador | Precio base (US) | Reseñas (% positivas) | Propietarios est. | Fuentes |
|---|---|---|---|---|---|---|
| Defense Grid: The Awakening | 08-12-2008 | Hidden Path Entertainment | 9,99 $ | 4.550 (96,2 %) | 0,5–1 M | [Steam](https://store.steampowered.com/app/18500/), [SteamSpy](https://steamspy.com/app/18500) |
| Defense Grid 2 | 23-09-2014 | Hidden Path Entertainment | 9,99 $ | 2.718 (86,4 %) | 0,2–0,5 M | [Steam](https://store.steampowered.com/app/221540/), [SteamSpy](https://steamspy.com/app/221540) |
| Kingdom Rush | 06-01-2014 | Ironhide Game Studio | 9,99 $ | 17.809 (97,4 %) | 2–5 M | [Steam](https://store.steampowered.com/app/246420/), [SteamSpy](https://steamspy.com/app/246420) |
| Kingdom Rush Frontiers | 25-07-2016 | Ironhide | 9,99 $ | 10.655 (96,6 %) | 0,5–1 M | [Steam](https://store.steampowered.com/app/458710/), [SteamSpy](https://steamspy.com/app/458710) |
| Kingdom Rush Origins | 17-10-2018 | Ironhide | 14,99 $ | 7.808 (95,3 %) | 0,5–1 M | [Steam](https://store.steampowered.com/app/816340/), [SteamSpy](https://steamspy.com/app/816340) |
| Kingdom Rush Vengeance | 15-10-2020 | Ironhide | 19,99 $ | 10.139 (93,5 %) | 0,5–1 M | [Steam](https://store.steampowered.com/app/1367550/), [SteamSpy](https://steamspy.com/app/1367550) |
| Kingdom Rush 5: Alliance | 25-07-2024 | Ironhide | 19,99 $ | 8.855 (87,7 %) | 0,5–1 M | [Steam](https://store.steampowered.com/app/2849080/), [SteamSpy](https://steamspy.com/app/2849080) |
| Kingdom Rush 6: Genesis | 24-09-2026 | Ironhide | 19,99 $ | 1.289 en inglés (93 %) | sin dato | [Steam](https://store.steampowered.com/app/4259190/) |
| Bloons TD 6 | 17-12-2018 | Ninja Kiwi | 13,99 $ | 357.933 (97,2 %) | 5–10 M | [Steam](https://store.steampowered.com/app/960090/), [SteamSpy](https://steamspy.com/app/960090) |
| GemCraft – Chasing Shadows | 30-04-2015 | Game in a Bottle | 9,99 $ | 3.687 (95,4 %) | 0,2–0,5 M | [Steam](https://store.steampowered.com/app/296490/), [SteamSpy](https://steamspy.com/app/296490) |
| GemCraft – Frostborn Wrath | 10-01-2020 | Game in a Bottle | 12,99 $ | 2.711 (88,8 %) | 0,2–0,5 M | [Steam](https://store.steampowered.com/app/1106530/), [SteamSpy](https://steamspy.com/app/1106530) |
| Plants vs. Zombies GOTY | 05-05-2009 | PopCap Games | 4,99 $ | 145.941 (97,7 %) | 2–5 M | [Steam](https://store.steampowered.com/app/3590/), [SteamSpy](https://steamspy.com/app/3590) |
| Plants vs. Zombies: Replanted | 23-10-2025 | PopCap, The Lost Pixels | 19,99 $ | 3.437 en inglés (65 %) | sin dato | [Steam](https://store.steampowered.com/app/3654560/) |
| Dungeon Defenders | 18-10-2011 | Trendy (hoy Chromatic Games) | 14,99 $ | 12.310 (93,0 %) | 1–2 M | [Steam](https://store.steampowered.com/app/65800/), [SteamSpy](https://steamspy.com/app/65800) |
| Dungeon Defenders: Awakened | 28-05-2020 | Chromatic Games | 14,99 $ | 3.268 (67,5 %) | 0,1–0,2 M | [Steam](https://store.steampowered.com/app/1101190/), [SteamSpy](https://steamspy.com/app/1101190) |
| Orcs Must Die! | 11-10-2011 | Robot Entertainment | 9,99 $ | 6.699 (95,7 %) | 1–2 M | [Steam](https://store.steampowered.com/app/102600/), [SteamSpy](https://steamspy.com/app/102600) |
| Orcs Must Die! 2 | 30-07-2012 | Robot Entertainment | 14,99 $ | 12.963 (92,0 %) | 2–5 M | [Steam](https://store.steampowered.com/app/201790/), [SteamSpy](https://steamspy.com/app/201790) |
| Orcs Must Die! 3 | 23-07-2021 | Robot Entertainment | 29,99 $ | 11.014 (85,2 %) | 2–5 M | [Steam](https://store.steampowered.com/app/1522820/), [SteamSpy](https://steamspy.com/app/1522820) |
| Orcs Must Die! Deathtrap | 28-01-2025 | Robot Entertainment | 29,99 $ | 3.338 (71,5 %) | 0,2–0,5 M | [Steam](https://store.steampowered.com/app/2273980/), [SteamSpy](https://steamspy.com/app/2273980) |
| Sanctum | 15-04-2011 | Coffee Stain Studios | 9,99 $ | 1.988 (90,2 %) | 0,2–0,5 M | [Steam](https://store.steampowered.com/app/91600/), [SteamSpy](https://steamspy.com/app/91600) |
| Sanctum 2 | 15-05-2013 | Coffee Stain Studios | 14,99 $ | 7.462 (92,4 %) | 1–2 M | [Steam](https://store.steampowered.com/app/210770/), [SteamSpy](https://steamspy.com/app/210770) |
| Element TD 2 | 02-04-2021 (1.0) | Element Studios | 14,99 $ | 2.862 (90,1 %) | 0,2–0,5 M | [Steam](https://store.steampowered.com/app/1018830/), [SteamSpy](https://steamspy.com/app/1018830) |
| Legion TD 2 | 01-10-2021 (1.0) | AutoAttack Games | 24,99 $ | 12.809 (86,6 %) | 1–2 M | [Steam](https://store.steampowered.com/app/469600/), [SteamSpy](https://steamspy.com/app/469600) |
| Creeper World 3: Arc Eternal | 27-03-2014 | Knuckle Cracker | 14,99 $ | 4.114 (96,1 %) | 0,5–1 M | [Steam](https://store.steampowered.com/app/280220/), [SteamSpy](https://steamspy.com/app/280220) |
| Creeper World 4 | 03-12-2020 | Knuckle Cracker | 24,99 $ | 4.588 (94,9 %) | 0,2–0,5 M | [Steam](https://store.steampowered.com/app/848480/), [SteamSpy](https://steamspy.com/app/848480) |
| Creeper World IXE | 12-12-2024 | Knuckle Cracker | 19,99 $ | 694 (70,6 %) | 50–100 k | [Steam](https://store.steampowered.com/app/2257010/), [SteamSpy](https://steamspy.com/app/2257010) |
| Mindustry | 26-09-2019 | AnukenDev | 9,99 $ | 25.726 (95,8 %) | 1–2 M | [Steam](https://store.steampowered.com/app/1127400/), [SteamSpy](https://steamspy.com/app/1127400) |
| They Are Billions | 18-06-2019 (1.0) | Numantian Games | 29,99 $ | 46.610 (85,1 %) | 2–5 M | [Steam](https://store.steampowered.com/app/644930/), [SteamSpy](https://steamspy.com/app/644930) |
| Infinitode 2 | 06-05-2021 | Prineside | gratis | 4.295 (91,5 %) | 0,5–1 M | [Steam](https://store.steampowered.com/app/937310/), [SteamSpy](https://steamspy.com/app/937310) |
| Dungeon Warfare 2 | 06-07-2018 | Valsar | 14,99 $ | 1.136 (89,4 %) | 0,1–0,2 M | [Steam](https://store.steampowered.com/app/698540/), [SteamSpy](https://steamspy.com/app/698540) |
| Dungeon Warfare 3 | 29-08-2025 | Excidium, Valsar | 18,49 € | 701 (78 %) | sin dato | [Steam](https://store.steampowered.com/app/3419220/) |
| X-Morph: Defense | 30-08-2017 | EXOR Studios | 19,99 $ | 3.314 (90,6 %) | 0,2–0,5 M | [Steam](https://store.steampowered.com/app/408410/), [SteamSpy](https://steamspy.com/app/408410) |
| Defender's Quest (DX) | 30-10-2012 | Level Up Labs | 14,99 $ | 2.727 (94,7 %) | 0,5–1 M | [Steam](https://store.steampowered.com/app/218410/), [SteamSpy](https://steamspy.com/app/218410) |
| Rogue Tower | 28-01-2022 | Die of Death Games | 14,99 $ | 5.812 (82,7 %) | 0,5–1 M | [Steam](https://store.steampowered.com/app/1843760/), [SteamSpy](https://steamspy.com/app/1843760) |
| Thronefall | 11-10-2024 (1.0) | GrizzlyGames | 12,99 $ | 23.624 (95,9 %) | 1–2 M | [Steam](https://store.steampowered.com/app/2239150/), [SteamSpy](https://steamspy.com/app/2239150) |

**Plataformas, modelo de negocio y cifras fuera de Steam**
- Jugadores simultáneos en Steam el 30-12-2026 según SteamSpy: Bloons TD 6 11.342; Plants vs. Zombies GOTY 3.749; They Are Billions 3.352; Kingdom Rush 6 1.720; Mindustry 1.293; Kingdom Rush 5 832; Legion TD 2 679 — [SteamSpy, Bloons TD 6](https://steamspy.com/app/960090); [SteamSpy, PvZ](https://steamspy.com/app/3590); [SteamSpy, They Are Billions](https://steamspy.com/app/644930); [SteamSpy, Kingdom Rush 6](https://steamspy.com/app/4259190); [SteamSpy, Mindustry](https://steamspy.com/app/1127400); [SteamSpy, Kingdom Rush 5](https://steamspy.com/app/2849080); [SteamSpy, Legion TD 2](https://steamspy.com/app/469600)
- Bloons TD 6: iOS y Android en junio de 2018, Steam en diciembre de 2018, Epic en diciembre de 2022, Xbox One el 05-09-2023, PlayStation 4 el 31-07-2024 y Nintendo Switch el 18-06-2026; 58 actualizaciones mayores a 04-12-2026. Es de pago con compras dentro del juego, y parte de la crítica dice que por eso se siente "freemium" — [Wikipedia, Bloons TD 6](https://en.wikipedia.org/wiki/Bloons_TD_6)
- Bloons TD 6: estimaciones de terceros (no oficiales) de 5,9 a 6,5 millones de unidades y 47–50 millones de dólares brutos en Steam — [SteamData.ai](https://steamdata.ai/game/960090); [SteamPulse](https://steampulse.org/game/960090)
- Bloons TD 6: PCGamesN atribuyó su subida en Steam al precio rebajado a 1 dólar y a la nostalgia de los juegos Flash — [Wikipedia, Bloons TD 6](https://en.wikipedia.org/wiki/Bloons_TD_6)
- Kingdom Rush: Flash en julio de 2011 (más de 70 millones de partidas solo en Armor Games), iPad en diciembre de 2011, Android en mayo de 2013, Steam en enero de 2014; la franquicia superaba los 63 millones de descargas en móvil, PC y consola en 2024 — [Kingdom Rush Wiki](https://kingdomrushtd.fandom.com/wiki/Kingdom_Rush); [PocketGamer.biz, 2024](http://www.pocketgamer.biz/ironhide-co-founder-pablo-realini-talks-kingdom-rush-5-and-premiums-place-in-2024/)
- Kingdom Rush vendió más de 17 millones de copias entre App Store y Play Store (dato sin fecha) — [Wikipedia, Tower defense](https://en.wikipedia.org/wiki/Tower_defense)
- Kingdom Rush 6: premium a 6,99 $ en móvil con micropagos para algunos personajes; en Steam la ficha no lista DLC ni compras — [Pocket Gamer, reseña](https://www.pocketgamer.com/kingdom-rush-6-genesis/review/); [Steam, Kingdom Rush 6](https://store.steampowered.com/app/4259190/)
- Plants vs. Zombies (2009): fue el juego de PopCap que más rápido se vendió; la mitad de las ventas vino de jugadores "hardcore"; la versión de iOS vendió más de 300.000 copias en 9 días — [Wikipedia, Plants vs. Zombies](https://en.wikipedia.org/wiki/Plants_vs._Zombies_(video_game))
- Dungeon Defenders: más de 250.000 copias en dos semanas, 600.000 a finales de 2011 y más de un millón en febrero de 2012 entre Xbox Live, PlayStation Network y Steam — [Wikipedia, Dungeon Defenders](https://en.wikipedia.org/wiki/Dungeon_Defenders)
- Defense Grid: The Awakening: casi 116.000 copias en Xbox 360 a finales de 2011 — [Wikipedia, Defense Grid: The Awakening](https://en.wikipedia.org/wiki/Defense_Grid:_The_Awakening)
- Defense Grid 2: financiado en Kickstarter en 2012; Windows, Xbox One y PlayStation 4 en septiembre de 2014; Metacritic 81 en PC — [Wikipedia, Defense Grid 2](https://en.wikipedia.org/wiki/Defense_Grid_2)
- Sanctum (2011): más de 180.000 copias en agosto de 2011. Sanctum 2: Windows, OS X, Linux, PlayStation 3 y Xbox 360; Metacritic 77 — [Wikipedia, Sanctum](https://en.wikipedia.org/wiki/Sanctum_(2011_video_game)); [Wikipedia, Sanctum 2](https://en.wikipedia.org/wiki/Sanctum_2)
- Orcs Must Die! (2011): más de 50.000 unidades en Xbox y bastantes más en PC; premio "Strategy/Simulation Game of the Year" de la AIAS — [Wikipedia, Orcs Must Die!](https://en.wikipedia.org/wiki/Orcs_Must_Die!)
- Orcs Must Die! 3: exclusiva temporal de Stadia (julio de 2020); Windows, PlayStation 4, Xbox One y Series en julio de 2021 — [Wikipedia, Orcs Must Die! 3](https://en.wikipedia.org/wiki/Orcs_Must_Die!_3)
- They Are Billions: acceso anticipado el 13-12-2017, versión 1.0 con campaña el 18-06-2019; también en PlayStation 4 y Xbox One. Un artículo de GamesBeat (sin fecha visible, probablemente 2018) cita más de 750.000 copias; no pude abrir el artículo — [Wikipedia, They Are Billions](https://en.wikipedia.org/wiki/They_Are_Billions); [GamesBeat](https://gamesbeat.com/the-making-of-early-access-hit-they-are-billions/)
- Mindustry: código abierto (GPLv3), gratis desde la web del autor y de pago en Steam y App Store; Windows, macOS, Linux, Android e iOS — [Wikipedia, Mindustry](https://en.wikipedia.org/wiki/Mindustry)
- Legion TD 2: acceso anticipado desde 2017; secuela de un mapa de Warcraft III que, según sus creadores, jugó más de un millón de personas — [Steam, Legion TD 2](https://store.steampowered.com/app/469600/); [PC Gamer](https://pcgamer.com/legion-td-2s-creators-on-the-return-of-a-classic-warcraft-custom-game)
- Element TD 2: el mod original suma más de 5 millones de descargas entre Warcraft III, StarCraft II y Dota 2; salió de acceso anticipado en abril de 2021 — [Steam, Element TD 2](https://store.steampowered.com/app/1018830/); [PC Gamer](https://www.pcgamer.com/uk/element-td-2-is-an-artifact-from-the-golden-age-of-tower-defense)
- GemCraft: serie nacida en Flash en 2008; Chasing Shadows salió en web en abril de 2014 y en Steam en abril de 2015 a 9,99 $; en la versión de Steam los battle traits no cuestan shadow cores — [Wikipedia, GemCraft](https://en.wikipedia.org/wiki/GemCraft); [GemCraft Wiki, Chasing Shadows](https://gemcraft.fandom.com/wiki/GemCraft_Chapter_2:_Chasing_Shadows)

**Contexto de mercado en Steam (27-09-2026)**
- 3.202 juegos publicados con la etiqueta Tower Defense; lanzamientos por año: 155 (2020), 207 (2021), 237 (2022), 338 (2023), 535 (2024), 548 (2025) y 652 en 2026 hasta el 27 de septiembre, un 62 % más que en las mismas semanas de 2025 — [Steam Page Analyzer](https://www.steampageanalyzer.com/niches/tower-defense)
- De los 810 juegos del género publicados entre enero de 2024 y junio de 2025, el 15,4 % llegó a 100 reseñas y el 3,5 % a 1.000; la mediana quedó por debajo de 10 reseñas y el precio mediano fue 5,99 $ — [Steam Page Analyzer](https://www.steampageanalyzer.com/niches/tower-defense)
- Por precio, la franja de 15 a 19,99 $ tuvo el mayor porcentaje con 100+ reseñas (65,8 %) y la mediana más alta (254); por debajo de 5 $, solo el 4 % llegó a 100. La página avisa de que el precio alto se asocia a equipos mayores y no prueba causalidad — [Steam Page Analyzer](https://www.steampageanalyzer.com/niches/tower-defense)
- Subnichos con mejor tasa de 1.000+ reseñas: Base Building 9,7 %, Action RTS 7,8 %, Resource Management 6,5 %; los que más crecen en 2026 son Idler (+300 %), Incremental (+288 %) y Auto Battler (+233 %) — [Steam Page Analyzer](https://www.steampageanalyzer.com/niches/tower-defense)

**Elogios**
- Kingdom Rush: la crítica destaca la variedad que dan las mejoras ramificadas; TouchArcade valora que todas las mejoras tienen utilidad y que el juego no empuja a una concreta; IGN dice que ningún nivel resulta injusto; el arte se cita como elemento distintivo que refuerza el sistema de mejoras — [Wikipedia, Kingdom Rush](https://en.wikipedia.org/wiki/Kingdom_Rush)
- Kingdom Rush: el cofundador Pablo Realini resume la receta en buen arte, facilidad de aprendizaje y profundidad difícil de dominar, con juegos hechos a mano donde importan los detalles; los niveles se diseñan a mano — [PocketGamer.biz, 2024](http://www.pocketgamer.biz/ironhide-co-founder-pablo-realini-talks-kingdom-rush-5-and-premiums-place-in-2024/); [Kodeco, entrevista](https://www.kodeco.com/2769-making-a-hit-tower-defense-game-a-top-app-dev-interview)
- Kingdom Rush 6: Pocket Gamer (4,5/5) lo llama "una experiencia de tower defense casi definitiva" que refina más que innova; elogia los giros propios de cada nivel y que los héroes ayudan pero no ganan solos — [Pocket Gamer, reseña](https://www.pocketgamer.com/kingdom-rush-6-genesis/review/)
- Kingdom Rush 5: GamingTrend dice que los héroes le interesaron más que las torres y que encontrar la pareja óptima de héroes por mapa es muy divertido — [GamingTrend, reseña](https://gamingtrend.com/reviews/kingdom-rush-5-alliance-td-review-lacking-depth-where-it-matters/)
- Bloons TD 6: se elogia que es accesible por fuera y complejo por dentro; GameStar destaca el modo CHIMPS porque anula desbloqueos y pagos y deja solo la búsqueda de la mejor combinación de torres; PC Gamer elogia el desarrollo continuo con reequilibrios — [Wikipedia, Bloons TD 6](https://en.wikipedia.org/wiki/Bloons_TD_6)
- Plants vs. Zombies: el tutorial se integra en el juego (se aprende haciendo), con mensajes cortos que solo aparecen si el jugador comete el error; Fan sostuvo en GDC 2012 que sin ese tutorial el resto del juego no habría bastado, y recomendaba unas ocho palabras por mensaje — [Wikipedia, Plants vs. Zombies](https://en.wikipedia.org/wiki/Plants_vs._Zombies_(video_game)); [Game Developer, GDC 2012](https://gamedeveloper.com/design/gdc-2012-10-tutorial-tips-from-i-plants-vs-zombies-i-creator-george-fan)
- Plants vs. Zombies: Fan dio a plantas y zombis nombres que describen su función e hizo inmóviles a las plantas y lentos a los zombis para que el jugador ocasional entendiera los papeles sin explicación — [Wikipedia, Plants vs. Zombies](https://en.wikipedia.org/wiki/Plants_vs._Zombies_(video_game))
- Defense Grid: PC Gamer (90 %) y GamePro lo presentan como la versión pulida de un formato conocido; la meta de diseño era un juego que se pudiera jugar con una mano; IGN elogia en la secuela la rejugabilidad de los modificadores — [Wikipedia, Defense Grid: The Awakening](https://en.wikipedia.org/wiki/Defense_Grid:_The_Awakening); [PC Gamer](https://www.pcgamer.com/defense-grid-the-beer-game-that-changed-a-genre); [Wikipedia, Defense Grid 2](https://en.wikipedia.org/wiki/Defense_Grid_2)
- Dungeon Defenders: se elogia la mezcla de tower defense y rol de acción y, sobre todo, el cooperativo de 2 a 4 jugadores y el gancho del botín — [Engadget](https://www.engadget.com/2011/10/19/dungeon-defenders-review/); [Destructoid](https://destructoid.com/reviews/review-dungeon-defenders); [GamingTrend](https://gamingtrend.com/game_reviews/dungeon-defenders-review-pc)
- Orcs Must Die! 3: PC Gamer lo llama un regreso "conservador pero seguro"; 72 % de críticos lo recomiendan en OpenCritic — [Wikipedia, Orcs Must Die! 3](https://en.wikipedia.org/wiki/Orcs_Must_Die!_3)
- Orcs Must Die! Deathtrap: lo mejor valorado son las mutaciones y modificadores de mapa y la tensión de "apostar" para seguir la partida — [PC Gamer, reseña](https://www.pcgamer.com/games/action/orcs-must-die-deathtrap/)
- They Are Billions: el modo supervivencia es el núcleo elogiado, por su imprevisibilidad y tensión; un solo zombi que se cuela puede arrasar la base entera — [Wccftech, reseña](https://wccftech.com/review/they-are-billions-surviving-land-dead/); [PC Gamer, 2018](https://www.pcgamer.com/how-zombie-plague-rts-they-are-billions-went-viral/)
- Creeper World: la crítica elogia la jugabilidad pese a gráficos muy simples, y que la simplicidad gráfica permite leer todo el campo como un diagrama — [Wikipedia, Creeper World](https://en.wikipedia.org/wiki/Creeper_World)
- Legion TD 2: se describe como poco micro y mucho macro, centrado en decisiones estratégicas y teoría matemática; los desarrolladores venden estabilidad del metajuego con parches de equilibrio mensuales — [PC Gamer](https://pcgamer.com/legion-td-2s-creators-on-the-return-of-a-classic-warcraft-custom-game); [Steam, Legion TD 2](https://store.steampowered.com/app/469600/)
- Dungeon Warfare 2: se elogia la libertad de colocación frente a los puntos fijos de Kingdom Rush — [GuruGamer, reseña](https://gurugamer.com/mobile-games/dungeon-warfare-2-review-setting-new-tower-defense-standards-2521)

**Críticas**
- Orcs Must Die! Deathtrap: media de 69 en OpenCritic con un 40 % de críticos que lo recomiendan; PC Gamer (72) dice que sus sistemas chocan entre sí y que mejoras como "+25 % de daño" son demasiado anodinas; Game8 (66) califica de pésima la experiencia en solitario; GamingTrend lo ve un paso atrás frente a los anteriores — [OpenCritic](https://opencritic.com/game/17997/orcs-must-die-deathtrap); [PC Gamer, reseña](https://www.pcgamer.com/games/action/orcs-must-die-deathtrap/); [Game8](https://game8.co/articles/reviews/orcs-must-die-deathtrap-review); [GamingTrend](https://gamingtrend.com/reviews/orcs-must-die-deathtrap-review-so-close-to-orc-crushing-greatness-2)
- La saga Orcs Must Die! baja de valoración en Steam con cada entrega: 95,7 %, 92,0 %, 85,2 % y 71,5 % — [SteamSpy, OMD](https://steamspy.com/app/102600); [SteamSpy, OMD2](https://steamspy.com/app/201790); [SteamSpy, OMD3](https://steamspy.com/app/1522820); [SteamSpy, Deathtrap](https://steamspy.com/app/2273980)
- Kingdom Rush 5: GamingTrend (75) echa en falta sistemas más desarrollados; Pocket Gamer señala como principal problema el aumento de compras dentro del juego; Digital Chumps apunta que obliga a elegir el héroe correcto para cada nivel — [GamingTrend](https://gamingtrend.com/reviews/kingdom-rush-5-alliance-td-review-lacking-depth-where-it-matters/); [Pocket Gamer](https://www.pocketgamer.com/kingdom-rush-5-alliance/review); [Digital Chumps](https://digitalchumps.com/kingdom-rush-5-alliance-review-pc)
- Kingdom Rush 6: los micropagos en un juego de pago "se sienten explotadores", aunque no lo hunden — [Pocket Gamer, reseña](https://www.pocketgamer.com/kingdom-rush-6-genesis/review/)
- Ironhide reconoce que el modelo premium en móvil es menos viable cada año y que las compras dentro del juego no deben comprometer el diseño — [PocketGamer.biz, 2024](http://www.pocketgamer.biz/ironhide-co-founder-pablo-realini-talks-kingdom-rush-5-and-premiums-place-in-2024/)
- Bloons TD 6: se critica la necesidad de repetir partidas para desbloquear contenido y la dependencia de mecánicas de entregas anteriores — [Wikipedia, Bloons TD 6](https://en.wikipedia.org/wiki/Bloons_TD_6)
- Plants vs. Zombies: Replanted: 57 % de críticos lo recomiendan en OpenCritic; se critican errores, funciones ausentes y el precio de 20 dólares para un remaster casi idéntico; 65 % de reseñas positivas en Steam — [Wikipedia, Plants vs. Zombies: Replanted](https://en.wikipedia.org/wiki/Plants_vs._Zombies:_Replanted); [Steam](https://store.steampowered.com/app/3654560/)
- Defense Grid: se criticó que solo tuviera 20 niveles, la falta de editor de niveles y de multijugador; en Defense Grid 2 IGN califica el multijugador de "lento y lisiado" frente a la campaña — [Wikipedia, Defense Grid: The Awakening](https://en.wikipedia.org/wiki/Defense_Grid:_The_Awakening); [Wikipedia, Defense Grid 2](https://en.wikipedia.org/wiki/Defense_Grid_2)
- Sanctum 2: varias reseñas dicen que el disparo eclipsa al tower defense; se critican los recursos fijos por oleada, el tope de torres, las disputas por recursos en cooperativo y la monotonía de las oleadas — [GameWatcher](https://www.gamewatcher.com/reviews/sanctum-2-review/8920); [PC Invasion](https://pcinvasion.com/?p=38525); [GameRevolution](https://www.gamerevolution.com/?p=60150)
- Dungeon Defenders: combate superficial de un botón, gestión de botín que se vuelve una tarea y campaña en solitario muy dura — [GamesRadar](https://www.gamesradar.com/dungeon-defenders-review); [Engadget](https://www.engadget.com/2011/10/19/dungeon-defenders-review/)
- They Are Billions: la campaña añadida en la versión 1.0 se considera una gran decepción, con misiones genéricas y repetitivas sin la tensión del modo supervivencia; un usuario señala que no se puede guardar y cargar a mano en ningún modo — [Game Informer](https://www.gameinformer.com/review/they-are-billions/a-diminished-dance-with-the-dead); [Wccftech](https://wccftech.com/review/they-are-billions-surviving-land-dead/); [Metacritic, usuarios](https://legacy.prod.metacritic.com/game/pc/they-are-billions/user-reviews)
- Dungeon Warfare 2: la queja recurrente es que deriva en una metaprogresión de experiencia repetitiva — [Vaporlens](https://vaporlens.app/app/698540/dungeon_warfare_2)
- Creeper World 4: los usuarios critican la repetición, una historia más floja que la de Creeper World 3 y funciones nuevas mal explicadas — [GameBrain](https://gamebrain.co/game/creeper-world-4)
- Mindustry: las quejas habituales son los gráficos y la microgestión de recursos y defensas — [Steam, Mindustry](https://store.steampowered.com/app/1127400/)
- Element TD 2: los desarrolladores admitieron en notas de parche que muchas torres de apoyo igualaban en daño a las torres de triple elemento, lo que favorecía una estrategia dominante de seis elementos — [SteamDB, notas de parche](https://steamdb.info/patchnotes/14857572)
- Wintermaul: el autor de Magi Maul, un derivado posterior, señalaba que muchos mapas dependían demasiado del mazing como única mecánica; Wintermaul Redux se hizo para jugadores a los que no gustaba que la única forma de perder fuera desconectarse — [Hive Workshop, Magi Maul](https://www.hiveworkshop.com/threads/magi-maul-v5-7.259682); [Softpedia](https://news.softpedia.com/news/Wintermaul-Redux-149818.shtml)

### Inferences
- Los títulos con mejor valoración sostenida (Kingdom Rush 97 %, Bloons TD 6 97 %, Plants vs. Zombies 98 %, Defense Grid 96 %, Creeper World 3 96 %) comparten reglas legibles a simple vista y una única idea central bien explotada; ninguno es un híbrido de acción.
- Las secuelas que cambian el género base pierden valoración respecto a su predecesor: Deathtrap (roguelite) frente a Orcs Must Die! 3, Creeper World IXE frente al 4, Dungeon Defenders: Awakened frente al original. Añadir un módulo no es gratis: puede romper lo que ya funcionaba.
- Para un motor por módulos, el orden de prioridad que sugieren los datos es: (1) núcleo de camino fijo con torres ramificadas, vista previa de oleadas y control de velocidad; (2) héroe, hechizos y unidades bloqueadoras; (3) modos por reglas y modificadores apilables; (4) modo infinito; (5) mazing; (6) cooperativo; (7) PvP con envío de unidades; (8) avatar de acción o economía de producción, que son casi otro juego.
- El primer juego "de castillos y caballeros" encaja de lleno en el modelo Kingdom Rush, que es además el que tiene la receta de éxito mejor documentada por sus autores (arte reconocible, niveles a mano, pocas torres con ramas, héroes).
- El precio de 15–20 dólares es el habitual de los premium de referencia actuales (Kingdom Rush 5 y 6, Dungeon Warfare 3, Replanted) y coincide con la franja de mejor rendimiento del nicho en Steam; esto es correlación, no causa.
- La presencia de micropagos en juegos de pago es la crítica más repetida a los dos líderes comerciales (Bloons TD 6 y Kingdom Rush) y no les ha impedido vender, pero sí aparece en las reseñas.

### Gaps
- No encontré un post-mortem formal de Kingdom Rush, Bloons TD 6, Defense Grid 2 ni Orcs Must Die! Deathtrap; lo citado son entrevistas y reseñas. La serie de Polygon "The making of Defense Grid 2" existe pero no pude leer sus conclusiones.
- No hay cifras oficiales de ventas de Bloons TD 6, They Are Billions, Legion TD 2, Mindustry, Kingdom Rush 5 y 6, ni Deathtrap; solo estimaciones de terceros y horquillas de SteamSpy.
- Los artículos de PC Gamer sobre Defense Grid, Legion TD 2, Element TD 2 y They Are Billions solo se pudieron leer en su introducción; faltan las explicaciones de los desarrolladores sobre por qué funcionaron.
- No pude leer la charla de George Fan en GDC Vault; lo citado procede de la cobertura de prensa.
- SteamSpy no tiene datos de propietarios ni reseñas de Kingdom Rush 6 y Replanted, y no consulté los de Dungeon Warfare 3; los recuentos de esas tres filas salen de la ficha de Steam (solo reseñas en inglés en las dos primeras) y no son comparables con el resto.
- Una cifra de "más de un millón de jugadores" de Defense Grid: The Awakening apareció en un resumen de búsqueda sin página de origen verificada; no la doy por buena.
- Muchos hallazgos de reseñas (Kingdom Rush 5, Deathtrap, Sanctum 2, Dungeon Defenders, They Are Billions, Mindustry, Creeper World 4, Dungeon Warfare 2) y de mapas de Warcraft III proceden de resúmenes de búsqueda con enlace a la página, no de la lectura completa del artículo; conviene abrir la fuente antes de citar literalmente.
- La plataforma de consola de Orcs Must Die! Deathtrap (Xbox, PlayStation 5) solo aparece en titulares de prensa que no abrí; no está verificada aquí.
- Infinitode 2 figura como gratuito en Steam, así que no es estrictamente premium; no investigué su monetización.
