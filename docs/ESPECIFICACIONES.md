# Grimorio digital para Blood on the Clocktower — Especificación funcional y técnica

> Versión 0.1 · 29-11-2026 · Estado: borrador para revisión (sin código todavía)

## 0. Propósito y alcance

Desarrollar una **aplicación web propia, responsive y 100 % offline**, para que el Narrador (Storyteller) gestione el grimorio durante partidas **presenciales** de _Blood on the Clocktower_. Sirve de referencia funcional y visual **Grim-Sim** (https://grim-sim.shoffing.com, v1.6.3), analizada el 29-11-2026.

Convenciones del documento:

| Marca             | Significado                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------------ |
| ✅ **Verificado** | Lo he usado y he visto el resultado en la aplicación de referencia.                              |
| 🔎 **Indicio**    | Aparece en los textos de la interfaz o en el estado guardado, pero no lo he podido ejecutar.     |
| 💡 **Propuesta**  | Decisión de diseño para **nuestra** aplicación (no existe, o existe de otra forma, en Grim-Sim). |

---

## PARTE A — Análisis de la aplicación de referencia (Grim-Sim)

### A.1 Tecnología observada ✅

- **Expo / React Native for Web**: un único bundle JS (~8,4 MB) en `/_expo/static/js/web/entry-*.js`.
- **Redux + redux-persist**: todo el estado se guarda en `localStorage` bajo la clave `persist:root`.
- **redux-undo** en el estado de las fichas (`past / present / future`), que da el deshacer/rehacer.
- Rutas tipo SPA: `/`, `/game-setup`, `/game-setup/share-script`, `/script?s=<edición>&l=<idioma>`, `/draw-characters-instructions`, `/draw-characters`, `/night-order`, `/settings`, `/show-jinxes`.
- Los datos de personajes (habilidades, orden nocturno, recordatorios, jinxes) **van dentro del bundle**: no se pide nada a ninguna API externa.
- Recursos (fuentes Arvo, Cardo, Germania One, New Rocker; iconos Material Design; imágenes WebP/PNG; sonidos) servidos desde el mismo dominio.
- **No hay service worker ni manifiesto PWA**: hace falta conexión para cargar la aplicación la primera vez y cada vez que se recarga sin caché. ✅
- Carga **Google Analytics** (peticiones a `www.google-analytics.com`). ✅
- Al tocar las fichas en la pantalla de sorteo, la página **escribió en el portapapeles** del sistema (se detectó durante la prueba). No he determinado con qué fin.

### A.2 Estructura general de la interfaz ✅

Pantalla principal = **el grimorio** a pantalla completa, con fondo oscuro de damasco y un ojo decorativo en el centro. Los elementos fijos van en las esquinas:

| Posición                               | Elemento                       | Función                                                                         |
| -------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------- |
| Arriba izquierda                       | Botón cronómetro (verde)       | Muestra u oculta el **temporizador de día** (mm:ss, iniciar/pausar, reiniciar). |
| Arriba derecha                         | Icono de pantalla completa     | Activa la Fullscreen API.                                                       |
| Abajo izquierda                        | Deshacer · Rehacer · Recentrar | Historial de cambios y reencuadre de la vista.                                  |
| Abajo derecha                          | Botón «libro» (morado)         | Abre el **menú de controles de partida** (FAB vertical).                        |
| Arriba izquierda (con el menú abierto) | «Game Info» desplegable        | Resumen de votos y de jugadores vivos o muertos.                                |
| Centro (grimorio vacío)                | «Start a new game!»            | Lleva a la configuración de partida.                                            |

Menú de controles (de arriba abajo): **Characters · Add reminder · Night Order · Info tokens · Demon bluffs · Game setup · Settings · Clear grimoire** (este último en rojo).

### A.3 Flujo principal de una partida

```
[Grimorio vacío] → Start a new game → [Game Setup]
     ├─ Draw characters → [Instrucciones] → [Sorteo (la bolsa)] → Start the game → [Grimorio]
     └─ Skip drawing characters → [Grimorio] (fichas colocadas en círculo, sin nombres)
```

### A.4 Configuración de partida (`/game-setup`) ✅

1. **Select Edition**: Trouble Brewing, Sects and Violets, Bad Moon Rising o **Custom**.
   - Con _Custom_ aparece un desplegable «Select custom script» con la opción **«Upload custom script»**.
   - En el código, el formato que acepta es el JSON de la herramienta oficial de scripts: un array cuyos elementos son ids (`"washerwoman"`) u objetos `{id}`, más un objeto opcional `{"id":"_meta","name":…,"author":…}`. Solo usa los **ids** (se queda con el último segmento tras `_`), así que **no admite personajes homebrew** con datos propios. 🔎 (leído en el código; no he subido ningún fichero).
   - **Share script**: genera una URL `…/script?s=tb&l=en_GB` y su **código QR**, con un botón para copiar. Esa URL muestra a los jugadores la hoja del script: título, «By The Pandemonium Institute» y los personajes agrupados por tipo, con icono y habilidad. ✅
2. **Players**: un deslizador para el número de jugadores (por defecto 8) que muestra la distribución según la tabla oficial («5 Townsfolk, 1 Outsiders, 1 Minions, 1 Demons»).
3. **Characters (n / N)**:
   - **Select Random**: elige una combinación válida al azar, según la distribución.
   - Una rejilla por tipo (Townsfolk, Outsiders, Minions, Demons) con contador `(x / objetivo)`. Cada personaje se muestra con icono y botón **+**; cuando ya está elegido aparecen **− 1x +** (se admiten **copias**) y un marco verde.
   - Encima, unas «chips» de color con los personajes elegidos.
   - **Show/Hide Abilities**: muestra la habilidad y un enlace «Open wiki» bajo cada personaje.
4. **Jinxes**: la lista de jinxes entre los personajes elegidos («No jinxes found.»).
5. **Final Counts**: TOTAL, TOWN, OUT, MIN, DEM (🔎 TRAV) con el valor actual frente al objetivo.
6. **Avisos de validación** ✅:
   - «Must select exactly N characters.»
   - «Remember setup steps for the Baron: [+2 Outsiders]»: es solo un **recordatorio**; los objetivos **no se ajustan solos**.
   - «Remember setup steps for the Drunk» + «Must not put the Drunk in the bag.»
   - Si hay errores al continuar, aparece un diálogo «You have setup errors… Are you sure you want to continue?» con **Cancel / Continue**: el Narrador puede saltarse la validación.
7. Botones finales: **Draw characters** (principal) y **Skip drawing characters**.
8. La selección se **conserva** entre partidas (`pendingCharacters`).

### A.5 Sorteo de personajes, «la bolsa» (`/draw-characters`) ✅

- **Pantalla de instrucciones**: siluetas de los jugadores numeradas #1…#N en círculo, con el hueco del Narrador abajo, y el texto _«Starting with the player to the left of the "Storyteller's Gap", call your players up one at a time in clockwise order…»_ → botón **Got it!**
- **La bolsa**: N fichas boca abajo en rejilla, cada una con un **glifo distinto** para diferenciarlas sin revelar nada.
- El jugador toca una ficha → se **revela en grande** con nombre e icono y la habilidad en una barra inferior coloreada según el equipo. Arriba: un campo **«What's your name?»** y el botón **«Accept your fate.»** (no acepta con el nombre vacío).
- Las fichas ya sacadas se ven oscurecidas, con el **nombre del jugador**.
- Al terminar: **Start the game** → el grimorio se crea con los jugadores **en el orden del sorteo**, colocados en el sentido de las agujas del reloj desde la izquierda del hueco del Narrador.
- Estado guardado: `drawTokens{ key: {characterId, drawnIdx, name} }`.

### A.6 El grimorio (pantalla principal)

#### A.6.1 Fichas de personaje ✅

- Ficha redonda tipo «esfera de reloj» con el icono y el nombre curvado en la parte inferior. El nombre del jugador va en una etiqueta debajo.
- **Insignias de orden nocturno**: un círculo **azul** arriba a la izquierda (posición en la _primera noche_) y uno **rojo** arriba a la derecha (posición en las _demás noches_). Se **recalculan** según los personajes en juego (verificado tras un reemplazo).
- **Color del icono según el equipo actual**: azul para el bien, rojo para el mal. Al usar _Change team_ el icono cambia de color.
- **Muerto**: un sudario negro sobre la ficha. **Voto fantasma disponible**: un anillo punteado alrededor que desaparece al usarlo.
- **Marcado para ejecución**: una insignia `💀 🗳 x5` con el número de votos.
- Posición libre (x, y) y `zIndex` para cada ficha. 🔎 Se arrastran con el puntero; las posiciones se guardan, pero el arrastre sintético no se pudo probar.

#### A.6.2 Menú contextual de una ficha (al tocarla) ✅

Un panel con dos columnas:

- **Izquierda**: nombre del personaje + (jugador), habilidad, «First night: …» (azul), «Other nights: …» (rojo) y **Open wiki**.
- **Derecha**, las acciones:
  - **Add reminder**: abre el selector de recordatorios y coloca el recordatorio junto a la ficha.
  - **Kill player** / **Revive player**.
  - **Use ghost vote** / 🔎 **Restore ghost vote** (solo con el jugador muerto).
  - **Mark for Execution**: un campo «How many votes?» + ✓. 🔎 **Clear Mark**. En el estado hay un único `executionVoteCount` global, así que 🔎 seguramente solo puede haber un marcado a la vez.
  - **Change team**: alterna entre bien y mal.
  - **Replace**: abre el selector de personajes y cambia el personaje manteniendo jugador y posición.
  - **Show**: muestra el personaje **a pantalla completa** al jugador (tarjeta con la habilidad y la ficha, fondo del color del equipo) con un botón «ocultar».
  - **Set player name**.
  - **Remove** (🔎 con la confirmación «Are you sure you want to remove this character?»).

#### A.6.3 Recordatorios (reminder tokens) ✅

- Fichas pequeñas con el icono del personaje de origen y el texto (p. ej. «Poisoned»).
- **Selector de recordatorios**: buscador «Search reminders.», una rejilla con los recordatorios de los **personajes en juego** y el interruptor **Show all**, que muestra todos los de la edición (incluidos los de viajeros como «3 votes» o «Negative vote»).
- «Long-press to start multi-select mode.» → 🔎 «Add Reminders (n)» para añadir varios de una vez.
- Al tocar un recordatorio colocado: **Replace / Remove**.
- Se crean junto a la ficha de origen y tienen posición propia (`reminders{}` en el estado).
- Observación: el recordatorio «Drunk» aparece aunque el Borracho no esté en juego, porque es un recordatorio que se pone sobre otro personaje.

#### A.6.4 Selector de personajes (Characters / Replace / Bluffs / Info tokens) ✅

- Un modal con el buscador «Search characters.», secciones por tipo (Demons, Minions, Townsfolk, Outsiders y opcionalmente **Travellers** y **Fabled**) y enlace a la wiki en cada uno.
- Pie: el botón **Jinxes** (pantalla verde con la lista de jinxes en juego y «Show all»), **View Abilities**, y los interruptores **Travellers** y **Fabled**.
- Acciones por personaje según el contexto:
  - _Characters_ (menú): **añadir al grimorio** (icono de persona), **Show** (ojo) y wiki.
  - _Replace_: **intercambiar** (⇄) y wiki.
  - _Bluffs_: solo muestra **personajes buenos que no están en juego**.
- Fabled que aparecen: Angel, Bootlegger, Buddhist, Deus ex Fiasco, Djinn, Doomsayer, Duchess, Ferryman, Fibbin, Fiddler, Gardener, Hell's Librarian, Revolutionary, Sentinel, Spirit of Ivory, Storm Catcher, Toymaker y dos personajes de nombre chino. Travellers de TB: Beggar, Bureaucrat, Gunslinger, Scapegoat, Thief.

#### A.6.5 Game Info ✅

Se despliega desde la esquina superior izquierda con el menú abierto:

- «**4** votes required to execute.» → con 7 vivos, `ceil(vivos/2)`.
- «**7** votes on the board (**0** ghost).» → vivos + votos fantasma que quedan.
- «**7** players are alive (5 good, 2 evil).» / «**1** players are dead (0 good, 1 evil).» → por **equipo actual** (incluye los cambios de _Change team_).

### A.7 Orden nocturno (`/night-order`) ✅

- Pestañas **First Night / Other Nights**.
- Tarjetas en orden oficial con icono, nombre y la instrucción para el Narrador. En la primera noche se incluyen los pasos especiales **Minion Info** y **Demon Info**.
- Por defecto solo salen los **personajes en juego**; con **Show all** salen todos los de la edición, viajeros incluidos.
- **Show players**: añade bajo cada paso una etiqueta con el jugador y su **posición horaria** («Ana @ 8 o'clock»), calculada a partir del ángulo de la ficha respecto al centro. Los jugadores muertos salen atenuados, con una lápida.
- **Al tocar una tarjeta se marca como hecha** (tachada y atenuada). **Reset** desmarca todo. El progreso se guarda por separado para cada pestaña.

### A.8 Info tokens ✅

- Diez tarjetas predefinidas, cada una con color e icono: _This is the Demon_, _These are your Minions_, _These characters are not in play_, _This character selected you_, _This player is_, _You are_, _You are GOOD_, _You are EVIL_, _Did you nominate today?_ y _Did you vote today?_
- Al tocar una se muestra **a pantalla completa** para enseñarla a un jugador. Las que tienen `showCharacters` incluyen un botón **+** para añadir **uno o varios personajes** (con el selector).
- **Add custom**: texto + color (paleta). Se guardan en `infoTokens.custom`.

### A.9 Demon bluffs ✅

- Un modal con huecos «Add bluff» (aparece uno nuevo cada vez que se rellena el anterior) y el botón **Show bluffs**.
- **Show bluffs** muestra a pantalla completa «These characters are not in play» con los bluffs elegidos.

### A.10 Temporizador de día ✅

- Cuenta atrás con la duración fijada en Ajustes (8 minutos por defecto): **play/pausa** y **reinicio**.
- Al terminar, 🔎 muestra «Time's up!» y hace sonar la alarma elegida.

### A.11 Ajustes (`/settings`) ✅

- **Idioma**: Deutsch, English, Español, Español argentino, Français, Italiano, коми кыв, Norsk bokmål, Norsk nynorsk, Português brasileiro, Русский, ภาษาไทย, Türkçe, Slovenščina, Svenska, Українська…
- **Day Timer (minutes)**.
- **Timer Alarm**: Gong (verificado) y, según los textos de la interfaz, 🔎 None, Bing Bong y Large Benjamin.
- Atribuciones de los recursos (Freepik y Freesound), enlace a Ko-fi y número de versión.

### A.12 Otras funciones globales

- **Deshacer / Rehacer** ✅: afectan a las fichas y recordatorios. Al empezar partida desde la configuración, el historial se reinicia.
- **Recentrar** ✅ (botón con un punto de mira) y vista con desplazamiento y escala (`grim.offset`, `grim.scale`). 🔎 Pan y zoom con gestos.
- **Clear grimoire** ✅ (con la confirmación 🔎 «Are you sure you want to clear the grimoire?»).
- **Persistencia** ✅: al recargar o cerrar la pestaña se mantiene todo el estado.

### A.13 Limitaciones observadas en la referencia

1. **No funciona offline** (no hay service worker): en un local sin cobertura no carga.
2. **Responsive limitado** ✅: en móvil (375×812) las fichas mantienen las coordenadas absolutas de escritorio y quedan **fuera de la pantalla**, y hay que recentrar o desplazar a mano.
3. Los scripts personalizados solo admiten **personajes oficiales**, sin homebrew.
4. El número de forasteros no se ajusta solo con Barón y similares; solo se avisa.
5. Un único marcado de ejecución global. 🔎
6. Lleva analítica de terceros.

### A.14 Estado persistido de la referencia (resumen) ✅

```text
gameSetup   { edition, customScripts[], pendingCharacters[], drawTokens{}, playerCount }
grim        { edition, demonBluffs[], offset{x,y}, scale }
tokens      { past[], present{ characters{}, reminders{}, executionVoteCount }, future[] }
  characters[key] { key, position{x,y}, zIndex, id, team, player{name, alive, ghostVote}, markedForExecution }
infoTokens  { default[{text,color,icon,showCharacters}], custom[] }
nightOrder  { tab, firstNightItemsDone[], otherNightsItemsDone[] }
settings    { locale, dayDurationMinutes, alarm }
```

---

## PARTE B — Especificación funcional de nuestra aplicación

### B.1 Objetivos y principios

1. **Offline-first** 💡: se instala como **PWA** y, tras la primera visita, funciona sin conexión. Sin backend, sin cuentas y sin analítica.
2. **Pensada para jugar en mesa**: botones grandes, uso con una mano, pantalla siempre encendida (Wake Lock) y cambios rápidos entre lo que ve el Narrador y lo que se enseña al jugador.
3. **Responsive de verdad**: el grimorio se adapta a móvil, tablet y escritorio, en vertical y en horizontal.
4. **Paridad funcional** con lo verificado en la Parte A, más las mejoras indicadas con 💡.
5. **Interfaz propia**: diseño y código originales; la referencia solo marca qué hace falta.

### B.2 Usuarios y contexto

- **Usuario principal**: el Narrador, con una tablet o un móvil.
- **Usuarios secundarios**: los jugadores, solo en pantallas de «mostrar» (la bolsa, Show, Info tokens, bluffs, hoja del script).
- **Contexto**: una mesa física, a menudo con poca luz y quizá sin conexión.

### B.3 Requisitos funcionales

Prioridad: **M** = MVP · **S** = segunda iteración · **C** = deseable.

#### RF-1 Gestión de scripts y ediciones

| ID     | Requisito                                                                                                                                                                         | Prio |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| RF-1.1 | Elegir entre las ediciones base (TB, S&V, BMR).                                                                                                                                   | M    |
| RF-1.2 | Importar un script con el **JSON de la herramienta oficial** (ids + `_meta`), desde un fichero o pegando el texto.                                                                | M    |
| RF-1.3 | 💡 Admitir **personajes homebrew** definidos en el JSON (objetos con `ability`, `team`, `reminders`, `firstNight`…).                                                              | S    |
| RF-1.4 | Guardar varios scripts personalizados y elegir entre ellos.                                                                                                                       | M    |
| RF-1.5 | Hoja del script para jugadores (vista de solo lectura).                                                                                                                           | M    |
| RF-1.6 | 💡 Compartir el script por QR **sin servidor**: el QR lleva el script codificado en el _fragment_ de la URL (`#s=<base64url comprimido>`) o, para las ediciones base, solo su id. | S    |
| RF-1.7 | Exportar el script a JSON.                                                                                                                                                        | S    |

#### RF-2 Configuración de partida

| ID     | Requisito                                                                                                                                                     | Prio |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| RF-2.1 | Elegir de 5 a 15 jugadores (+ viajeros) y mostrar la distribución oficial.                                                                                    | M    |
| RF-2.2 | Seleccionar personajes por tipo, con copias (− n +), contadores y chips de resumen.                                                                           | M    |
| RF-2.3 | Selección aleatoria válida.                                                                                                                                   | M    |
| RF-2.4 | Mostrar u ocultar las habilidades.                                                                                                                            | M    |
| RF-2.5 | Listar los jinxes de la selección.                                                                                                                            | M    |
| RF-2.6 | Validaciones: total, reparto por tipo, avisos de configuración (`setup`) y personajes que no van a la bolsa (Borracho…). Permitir continuar con confirmación. | M    |
| RF-2.7 | 💡 Ofrecer **«Aplicar ajuste»** para los modificadores de configuración (Barón +2 forasteros, etc.), que recalcule los objetivos.                             | S    |
| RF-2.8 | Recordar la última selección.                                                                                                                                 | M    |
| RF-2.9 | Añadir viajeros a la configuración (contador TRAV).                                                                                                           | S    |

#### RF-3 Sorteo («la bolsa»)

| ID     | Requisito                                                                                                                     | Prio |
| ------ | ----------------------------------------------------------------------------------------------------------------------------- | ---- |
| RF-3.1 | Pantalla de instrucciones con el diagrama de asientos y el hueco del Narrador.                                                | M    |
| RF-3.2 | Fichas boca abajo diferenciadas por glifo, barajadas.                                                                         | M    |
| RF-3.3 | Revelar la ficha con su habilidad, pedir el nombre y confirmar; marcar la ficha como sacada.                                  | M    |
| RF-3.4 | Generar el grimorio con los jugadores en el orden del sorteo, en círculo y en el sentido de las agujas del reloj.             | M    |
| RF-3.5 | Saltar el sorteo y colocar las fichas en círculo (orden aleatorio, sin nombres).                                              | M    |
| RF-3.6 | 💡 Ocultar la ficha revelada tras unos segundos o con un toque (privacidad), sin enseñar nunca la ficha del jugador anterior. | S    |
| RF-3.7 | 💡 Bloquear la navegación «atrás» durante el sorteo, para que un jugador no vea otras fichas por accidente.                   | S    |

#### RF-4 Grimorio

| ID      | Requisito                                                                                                                                                                                                                                                         | Prio |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| RF-4.1  | Mostrar las fichas de personaje con icono, nombre, jugador, color de equipo e insignias de orden nocturno (1.ª y demás noches).                                                                                                                                   | M    |
| RF-4.2  | Arrastrar las fichas y recordatorios (ratón y táctil); el elemento arrastrado pasa al frente.                                                                                                                                                                     | M    |
| RF-4.3  | Pan y zoom (pinza o rueda) y botón **Recentrar**/«ajustar a pantalla».                                                                                                                                                                                            | M    |
| RF-4.4  | 💡 **Coordenadas relativas** (normalizadas) y botón «**Reordenar en círculo**», para que el grimorio se adapte a cualquier pantalla.                                                                                                                              | M    |
| RF-4.5  | Menú de ficha: añadir recordatorio, matar/revivir, usar/restaurar voto fantasma, marcar para ejecución (votos)/quitar marca, cambiar equipo, reemplazar, mostrar, nombre del jugador, eliminar (con confirmación) y la información de la habilidad y de la noche. | M    |
| RF-4.6  | Recordatorios: selector filtrado por los personajes en juego, «mostrar todos», búsqueda, multiselección, reemplazar y eliminar.                                                                                                                                   | M    |
| RF-4.7  | 💡 Recordatorios **libres** (texto propio).                                                                                                                                                                                                                       | S    |
| RF-4.8  | Añadir personajes al grimorio desde el selector (incluidos viajeros y fabled).                                                                                                                                                                                    | M    |
| RF-4.9  | Deshacer/rehacer ilimitado dentro de la partida (con un tope configurable).                                                                                                                                                                                       | M    |
| RF-4.10 | Limpiar el grimorio, con confirmación.                                                                                                                                                                                                                            | M    |
| RF-4.11 | Game Info: votos necesarios `ceil(vivos/2)`, votos disponibles (vivos + fantasmas) y vivos/muertos por equipo.                                                                                                                                                    | M    |
| RF-4.12 | 💡 Avisar si se marca para ejecución con menos votos que el marcado actual o que el mínimo.                                                                                                                                                                       | C    |
| RF-4.13 | 💡 Contador de **día y noche** («Noche 1 → Día 1 → Noche 2…») que fije la pestaña del orden nocturno.                                                                                                                                                             | S    |
| RF-4.14 | 💡 Modo «ocultar grimorio» (pantalla neutra) para dejar la tablet en la mesa.                                                                                                                                                                                     | S    |

#### RF-5 Orden nocturno

| ID     | Requisito                                                                                                      | Prio |
| ------ | -------------------------------------------------------------------------------------------------------------- | ---- |
| RF-5.1 | Pestañas de primera noche y demás noches; pasos especiales (Minion Info, Demon Info; 💡 Dusk/Dawn opcionales). | M    |
| RF-5.2 | Filtrar por personajes en juego, o mostrar todos.                                                              | M    |
| RF-5.3 | Mostrar el jugador y su posición horaria; los muertos atenuados.                                               | M    |
| RF-5.4 | Marcar pasos como hechos y reiniciar.                                                                          | M    |
| RF-5.5 | 💡 Reiniciar automáticamente los pasos hechos al empezar una nueva noche (RF-4.13).                            | S    |
| RF-5.6 | 💡 Ver el orden nocturno como panel lateral sin salir del grimorio (en tablet horizontal).                     | S    |

#### RF-6 Pantallas para jugadores

| ID     | Requisito                                                                                  | Prio |
| ------ | ------------------------------------------------------------------------------------------ | ---- |
| RF-6.1 | «Show» de un personaje a pantalla completa.                                                | M    |
| RF-6.2 | Info tokens predefinidos y personalizados (texto, color e icono), con personajes añadidos. | M    |
| RF-6.3 | Demon bluffs (3 huecos, solo personajes buenos que no están en juego) y mostrarlos.        | M    |
| RF-6.4 | Pantalla de jinxes.                                                                        | M    |
| RF-6.5 | 💡 Girar 180° la pantalla de mostrar (para el jugador de enfrente).                        | C    |

#### RF-7 Temporizador

| ID     | Requisito                                                                            | Prio |
| ------ | ------------------------------------------------------------------------------------ | ---- |
| RF-7.1 | Cuenta atrás configurable: iniciar, pausar y reiniciar.                              | M    |
| RF-7.2 | Alarma sonora seleccionable (sonidos propios con licencia libre) y opción «Ninguna». | M    |
| RF-7.3 | 💡 Vibración (Vibration API) y aviso visual de «¡Tiempo!».                           | C    |

#### RF-8 Ajustes, idioma y datos

| ID     | Requisito                                                                                            | Prio |
| ------ | ---------------------------------------------------------------------------------------------------- | ---- |
| RF-8.1 | Idiomas: **español** (por defecto) e inglés; preparado para más.                                     | M    |
| RF-8.2 | Duración del día y sonido de la alarma.                                                              | M    |
| RF-8.3 | 💡 **Exportar e importar la partida** (JSON) para cambiar de dispositivo o hacer copia de seguridad. | S    |
| RF-8.4 | 💡 Tamaño de las fichas (S/M/L) y tema (oscuro / alto contraste).                                    | S    |
| RF-8.5 | 💡 Mantener la pantalla encendida (Wake Lock) durante la partida.                                    | S    |
| RF-8.6 | Enlace a la wiki, opcional y visible solo con conexión.                                              | C    |

### B.4 Requisitos no funcionales

| ID    | Requisito                                                                                                                                               |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RNF-1 | **Offline total** tras la primera carga: el service worker precachea la app, las imágenes, las fuentes, los sonidos y los datos.                        |
| RNF-2 | **Sin dependencias externas en ejecución**: ni CDN, ni API, ni analítica. Fuentes e iconos van autoalojados.                                            |
| RNF-3 | Responsive desde 360 px de ancho; objetivos táctiles de al menos 44 px.                                                                                 |
| RNF-4 | Rendimiento: 60 fps al arrastrar con 20 fichas y 40 recordatorios en una tablet de gama media; menos de 2 s hasta poder interactuar con la caché llena. |
| RNF-5 | Persistencia automática después de cada cambio; nunca se pierde la partida al recargar o cerrar.                                                        |
| RNF-6 | Accesibilidad: contraste AA, etiquetas ARIA en los botones de icono y manejo básico con teclado en escritorio.                                          |
| RNF-7 | Navegadores: las dos últimas versiones de Chrome/Edge, Safari iOS/iPadOS y Firefox.                                                                     |
| RNF-8 | Privacidad: ningún dato sale del dispositivo.                                                                                                           |

### B.5 Aviso sobre contenidos y licencias ⚠️

_Blood on the Clocktower_, sus nombres de personajes, textos de habilidad e ilustraciones son propiedad de **The Pandemonium Institute**. Antes de publicar hay que:

- **No copiar** los iconos, imágenes ni textos de Grim-Sim.
- Revisar las condiciones de TPI para herramientas de la comunidad. Mientras tanto, conviene preparar la arquitectura para que **los datos de personajes y las imágenes sean un «pack de datos» intercambiable** (RF-1.3), con iconos genéricos propios por defecto y la opción de que cada usuario cargue el suyo.
- Usar sonidos y fuentes con licencias libres compatibles y documentar las atribuciones.

---

## PARTE C — Especificación técnica

### C.1 Arquitectura propuesta 💡

Una aplicación **cliente pura (SPA + PWA)**, sin servidor de aplicación. Se puede servir como ficheros estáticos desde cualquier hosting, o incluso desde un `localhost` en el portátil del Narrador.

```
┌──────────────────────────── Navegador ─────────────────────────────┐
│  UI (React + TS)                                                   │
│   ├─ routes/  Setup · Draw · Grimoire · NightOrder · Show · Settings│
│   ├─ components/  Token · ReminderToken · CharacterPicker · …      │
│   └─ hooks/  useDrag · usePanZoom · useTimer · useWakeLock          │
│                     │ acciones / selectores                         │
│  Dominio (TS puro, sin React, testeable)                            │
│   ├─ rules/  distribución, votos, validaciones, jinxes, orden noche │
│   ├─ layout/ círculo, normalización, posición horaria               │
│   └─ script/ parseo/validación JSON oficial + homebrew              │
│                     │                                               │
│  Estado (Zustand + immer + historial undo/redo)                     │
│   └─ persistencia ──► IndexedDB (idb-keyval)  [+ migraciones]       │
│                                                                     │
│  Datos estáticos (JSON versionado): ediciones, personajes, jinxes,  │
│  orden nocturno, info tokens por defecto, traducciones              │
│                                                                     │
│  Service Worker (Workbox vía vite-plugin-pwa): precache de todo     │
└─────────────────────────────────────────────────────────────────────┘
```

### C.2 Stack propuesto

| Capa                | Elección                                                                            | Motivo                                                                                                        |
| ------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Build               | **Vite** + **TypeScript**                                                           | Rápido, salida estática y buen soporte de PWA.                                                                |
| UI                  | **React 18**                                                                        | Ecosistema amplio y componentes reutilizables. _Alternativa válida: Svelte o Vue si el equipo lo prefiere._   |
| Estilos             | CSS Modules o Tailwind + variables CSS para temas                                   | Responsive y temas sin dependencias de ejecución.                                                             |
| Estado              | **Zustand** + `immer` + un middleware de historial propio (o `zundo`)               | Más simple que Redux; deshacer y rehacer selectivos.                                                          |
| Persistencia        | **IndexedDB** (`idb-keyval`) con un esquema versionado                              | Más capacidad y robustez que `localStorage` (scripts e imágenes homebrew).                                    |
| Rutas               | React Router (modo hash, para hosting estático y para abrir desde un fichero local) | Compatible offline.                                                                                           |
| Gestos              | **Pointer Events** nativos (+ `@use-gesture/react` opcional)                        | Unifican ratón y táctil para arrastre, pinza y pulsación larga.                                               |
| Render del grimorio | DOM absoluto dentro de un contenedor transformado (`transform: translate/scale`)    | Suficiente para unas 60 piezas; accesible y fácil de estilizar. _SVG/Canvas solo si el rendimiento lo exige._ |
| i18n                | `i18next` (o `@lingui`) con ficheros JSON                                           | Español e inglés desde el MVP.                                                                                |
| QR                  | `qrcode` (generado en local)                                                        | Sin servicios externos.                                                                                       |
| PWA                 | `vite-plugin-pwa` (Workbox, `generateSW`, precache)                                 | Offline e instalable.                                                                                         |
| Tests               | **Vitest** (dominio) + **Playwright** (E2E, incluido el modo offline)               | Las reglas de juego son críticas.                                                                             |
| Calidad             | ESLint + Prettier + `tsc --noEmit` en CI                                            | —                                                                                                             |

### C.3 Modelo de datos

#### C.3.1 Datos estáticos (catálogo)

```ts
type Team =
  "townsfolk" | "outsider" | "minion" | "demon" | "traveller" | "fabled";
type Alignment = "good" | "evil";

interface CharacterDef {
  id: string; // 'washerwoman'
  name: string; // nombre localizado (o clave i18n)
  team: Team;
  ability: string;
  edition?: "tb" | "snv" | "bmr" | "other";
  icon: string; // ruta del pack de datos
  firstNight: number; // 0 = no despierta; si no, orden global
  otherNight: number;
  firstNightReminder?: string; // instrucción del Narrador
  otherNightReminder?: string;
  reminders: string[]; // recordatorios propios ('Poisoned')
  remindersGlobal?: string[]; // recordatorios disponibles aunque no esté en juego ('Drunk')
  setup?: boolean; // modifica la configuración
  setupModifier?: Partial<
    Record<"townsfolk" | "outsider" | "minion" | "demon", number>
  >; // 💡 p. ej. Barón {outsider:+2, townsfolk:-2}
  notInBag?: boolean; // 💡 p. ej. Borracho
  wikiUrl?: string;
}

interface Jinx {
  a: string;
  b: string;
  reason: string;
}

interface SpecialNightStep {
  // Minion Info, Demon Info, (Dusk/Dawn)
  id: string;
  name: string;
  firstNight?: number;
  otherNight?: number;
  reminder: string;
}

interface Script {
  id: string; // 'tb' | uuid
  name: string;
  author?: string;
  characterIds: string[];
  homebrew?: CharacterDef[]; // RF-1.3
  source: "builtin" | "imported";
}

// Tabla oficial de distribución
const DISTRIBUTION: Record<
  number,
  [town: number, out: number, min: number, dem: number]
>;
// 5:[3,0,1,1] … 15:[9,2,3,1]
```

#### C.3.2 Estado de la aplicación (persistido)

```ts
interface AppState {
  schemaVersion: number;
  settings: Settings;
  scripts: Script[]; // importados
  setup: SetupState; // configuración en curso
  draw: DrawState | null; // sorteo en curso
  game: GameState | null; // grimorio activo (con historial)
  infoTokens: { custom: InfoTokenDef[] };
}

interface Settings {
  locale: "es" | "en";
  dayDurationMinutes: number;
  alarm: "none" | "gong" | "bell" | "chime";
  tokenSize: "S" | "M" | "L";
  theme: "dark" | "high-contrast";
  keepAwake: boolean;
}

interface SetupState {
  scriptId: string;
  playerCount: number; // 5..15
  travellerCount: number;
  selection: Record<string, number>; // characterId -> copias
}

interface DrawState {
  tokens: {
    key: string;
    characterId: string;
    glyph: number;
    drawnOrder?: number;
    playerName?: string;
  }[];
}

interface GameState {
  scriptId: string;
  phase: { kind: "night" | "day"; number: number }; // 💡 RF-4.13
  view: { offset: Vec2; scale: number }; // no entra en el historial
  seats: Record<string, CharacterToken>;
  reminders: Record<string, ReminderToken>;
  bluffs: (string | null)[]; // 3 huecos
  nightProgress: { first: string[]; other: string[] }; // ids de los pasos hechos
  execution: { tokenKey: string; votes: number } | null;
}

interface CharacterToken {
  key: string; // uuid
  characterId: string;
  alignment: Alignment; // equipo actual (Change team)
  pos: Vec2; // 💡 normalizado 0..1 respecto al área del grimorio
  z: number;
  player: { name: string; alive: boolean; ghostVote: boolean };
}

interface ReminderToken {
  key: string;
  sourceCharacterId: string | null; // null = recordatorio libre
  text: string;
  pos: Vec2;
  z: number;
  attachedTo?: string; // 💡 key de la ficha (para moverlos juntos)
}

interface InfoTokenDef {
  id: string;
  text: string;
  color: string;
  icon: string;
  showCharacters: boolean;
}

type Vec2 = { x: number; y: number };
```

#### C.3.3 Reglas derivadas (selectores puros)

| Selector                               | Fórmula / lógica                                                                                                             |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `votesRequired`                        | `ceil(alive / 2)` (verificado: 7 vivos → 4)                                                                                  |
| `votesOnBoard`                         | `alive + dead.filter(ghostVote).length`                                                                                      |
| `aliveByAlignment` / `deadByAlignment` | Agrupación por `alignment` actual.                                                                                           |
| `nightOrder(first\|other)`             | Los pasos especiales + personajes en juego (o todos) con `firstNight`/`otherNight > 0`, ordenados; insignia = posición 1..n. |
| `clockPosition(token)`                 | El ángulo de la ficha respecto al centro del grimorio pasado a horas 1–12.                                                   |
| `setupErrors(setup)`                   | Total ≠ jugadores; reparto ≠ objetivo (ajustado por los modificadores); personajes `notInBag` sin resolver.                  |
| `jinxesInPlay`                         | Los jinxes con `a` y `b` en la selección o en el grimorio.                                                                   |
| `bluffCandidates`                      | Los personajes buenos del script que no están en el grimorio.                                                                |
| `circleLayout(n)`                      | `n` puntos sobre una elipse inscrita, dejando un hueco abajo para el Narrador, en el sentido de las agujas del reloj.        |

### C.4 Componentes principales

| Componente                                       | Responsabilidad                                                                              | Interacciones clave                                            |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `AppShell`                                       | Rutas, tema, pantalla completa, Wake Lock y aviso de actualización del SW.                   | —                                                              |
| `GrimoireCanvas`                                 | El contenedor con pan y zoom, que renderiza las fichas y recordatorios.                      | Pinza, rueda, arrastre del fondo, recentrar.                   |
| `CharacterTokenView`                             | La ficha con icono, nombre, jugador, insignias, sudario, voto fantasma y marca de ejecución. | Tocar abre `TokenSheet`; arrastrar la mueve.                   |
| `ReminderTokenView`                              | El recordatorio pequeño.                                                                     | Tocar abre Reemplazar/Eliminar; arrastrar lo mueve.            |
| `TokenSheet`                                     | El panel de información y acciones de la ficha (RF-4.5).                                     | Bottom sheet en móvil y modal en tablet o escritorio.          |
| `CharacterPicker`                                | El selector de personajes reutilizable (modos `add`, `replace`, `bluff`, `info`).            | Búsqueda, filtros Travellers/Fabled, ver habilidades.          |
| `ReminderPicker`                                 | El selector de recordatorios.                                                                | Búsqueda, «mostrar todos», multiselección con pulsación larga. |
| `GameControlsFab`                                | El menú flotante de acciones globales.                                                       | —                                                              |
| `GameInfoPanel`                                  | Votos y vivos/muertos.                                                                       | —                                                              |
| `DayTimer`                                       | La cuenta atrás y la alarma.                                                                 | Play/pausa/reinicio.                                           |
| `SetupScreen`                                    | Edición/script, jugadores, selección, jinxes, contadores, validación.                        | Aleatorio, copias, confirmación con errores.                   |
| `ScriptImport` / `ScriptSheet` / `ScriptShareQR` | Importar, ver y compartir scripts.                                                           | Fichero o texto; QR local.                                     |
| `DrawInstructions` / `DrawBag`                   | El flujo de la bolsa.                                                                        | Revelar, nombre, aceptar, empezar partida.                     |
| `NightOrderScreen`                               | Las pestañas y pasos con «hecho», con jugadores y posiciones.                                | Toggles Show players / Show all / Reset.                       |
| `ShowScreen`                                     | Pantalla completa para el jugador (personaje, info token, bluffs, jinxes).                   | Ocultar; añadir personajes; girar 180°.                        |
| `InfoTokensScreen`                               | La lista de info tokens y su editor.                                                         | Crear o borrar tokens propios.                                 |
| `SettingsScreen`                                 | Ajustes, export/import y atribuciones.                                                       | —                                                              |

### C.5 Interacción y responsive

- **Puntero unificado** (Pointer Events): un toque corto abre el menú; arrastrar a más de 6 px mueve la pieza; una pulsación larga de más de 500 ms activa la multiselección donde corresponda.
- **Coordenadas normalizadas** (0..1) multiplicadas por el tamaño real del contenedor. El orden de los asientos se conserva al cambiar de orientación o de dispositivo.
- **Puntos de corte**: `< 600 px` (móvil: bottom sheets y fichas más pequeñas), `600–1024 px` (tablet) y `> 1024 px` (escritorio: panel lateral opcional para el orden nocturno).
- **Tamaño de ficha** calculado según el número de jugadores y el lado corto de la pantalla, con un mínimo táctil.
- En las pantallas de «mostrar», `prefers-reduced-motion` desactiva las animaciones del giro de fichas.

### C.6 Persistencia, historial y migraciones

- Se guarda con debounce (unos 300 ms) después de cada acción, en IndexedDB, bajo una clave por sección.
- **Historial**: solo de `game` (fichas, recordatorios, bluffs, ejecución), sin la `view` ni el progreso del orden nocturno. Tope de 200 pasos. Se reinicia al empezar una partida nueva.
- `schemaVersion` con funciones `migrate(vN → vN+1)`.
- Export/import de la partida y de los scripts en JSON, validado con **zod**.

### C.7 Offline y distribución

- `vite-plugin-pwa` con `registerType: 'prompt'`: el precache cubre JS, CSS, fuentes, iconos, sonidos y datos JSON.
- Manifiesto: `display: standalone` u `orientation: any`, con iconos propios.
- **Prueba de aceptación**: abrir la app → activar el modo avión → recargar → jugar una partida completa.
- Despliegue: cualquier hosting estático (GitHub Pages, Netlify…) o un `npx serve` local. Rutas en modo hash para no necesitar reescrituras en el servidor.

### C.8 Estructura de carpetas propuesta

```
grimoire/
├─ docs/                    # este documento, decisiones (ADR)
├─ public/
│  ├─ icons/  sounds/  fonts/
├─ src/
│  ├─ data/                 # ediciones, characters.json, jinxes.json, nightsteps.json, distribution.ts
│  ├─ domain/               # rules/, layout/, script/ (TS puro + tests)
│  ├─ state/                # store.ts, slices, history, persistence, migrations
│  ├─ i18n/                 # es.json, en.json
│  ├─ components/           # Token, ReminderToken, pickers, sheets, fab…
│  ├─ screens/              # Setup, Draw, Grimoire, NightOrder, Show, Settings, Script
│  ├─ hooks/                # usePointerDrag, usePanZoom, useTimer, useWakeLock
│  └─ main.tsx
├─ tests/e2e/               # Playwright
└─ vite.config.ts
```

### C.9 Plan de entregas propuesto

| Fase                 | Contenido                                                                                                         | Criterio de salida                             |
| -------------------- | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| **0. Base**          | Proyecto Vite+TS, PWA, i18n, store con persistencia, datos de TB                                                  | La app se instala y abre offline.              |
| **1. MVP grimorio**  | Setup (TB/S&V/BMR), saltar sorteo, grimorio con fichas, menú de ficha, recordatorios, deshacer/rehacer, Game Info | Se puede jugar una partida de TB sin conexión. |
| **2. Mesa completa** | Sorteo (la bolsa), orden nocturno, Show, info tokens, bluffs, temporizador y ajustes                              | Paridad con lo verificado en Grim-Sim.         |
| **3. Scripts**       | Importar JSON oficial, hoja del script, QR local, jinxes                                                          | Partida con un script importado.               |
| **4. Mejoras**       | Homebrew, modificadores de configuración, fases día/noche, export/import, modo oculto, temas                      | Según prioridad.                               |

### C.10 Riesgos y decisiones pendientes

| #   | Tema                                                                    | Opciones / acción                                                                                                                        |
| --- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Licencia de textos e iconos de personajes**                           | Consultar las condiciones de TPI; plan B con un pack de datos cargable por el usuario e iconos genéricos.                                |
| 2   | Origen de los datos de personajes (habilidades, orden nocturno, jinxes) | Mantener un JSON propio, versionado y en español; documentar la fuente.                                                                  |
| 3   | Framework UI (React vs Svelte/Vue)                                      | Recomendado React + Zustand; confirmar con el equipo.                                                                                    |
| 4   | Varios marcados de ejecución a la vez                                   | Recomendado: uno solo, como en la referencia, con un aviso de empate o superación.                                                       |
| 5   | Compartir el script sin servidor                                        | Probar en móviles reales que el QR sigue siendo legible con scripts largos codificados en el fragment; si no, compartir el fichero JSON. |
| 6   | Sincronización con un segundo dispositivo                               | **Fuera de alcance** (requeriría red o backend).                                                                                         |

---

## Anexo — Glosario

- **Grimorio**: el tablero del Narrador con todas las fichas.
- **Recordatorio (reminder)**: una ficha pequeña que marca efectos (envenenado, protegido…).
- **Info token**: una tarjeta que el Narrador enseña a un jugador («Este es el Demonio»…).
- **Bluffs**: los 3 personajes buenos que no están en juego y que se enseñan al Demonio.
- **Jinx**: una regla especial entre dos personajes concretos.
- **Voto fantasma**: el único voto que le queda a un jugador muerto.
- **Hueco del Narrador**: el espacio en el círculo de asientos donde se sienta el Narrador.
