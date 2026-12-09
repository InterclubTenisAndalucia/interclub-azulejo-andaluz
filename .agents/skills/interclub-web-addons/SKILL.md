---
name: interclub-web-addons
description: Añade o revisa en la web de Interclub Tenis Andalucía (index.html) las fichas de club con plantilla de jugadores, favoritos, buscador, comparador y animaciones, de forma aditiva. Úsala cuando pidan ampliar la web del Interclub, añadir plantillas de jugadores, favoritos, comparador, buscador o más animaciones.
---

# Interclub Web Add-ons

## Cuándo usar

Cuando haya que ampliar la web `interclub-azulejo-andaluz` (o su copia
`interclub-azulejo-mejorado`) con:

- ficha de club al pulsar una tarjeta;
- plantilla de jugadores por club;
- favoritos persistentes y filtro de favoritos;
- comparador de dos jugadores;
- contador de resultados del buscador;
- nuevas animaciones de entrada, estrellas, tabla y diálogo.

## Reglas de oro

1. **No reescribir lo que ya funciona.** Insertar bloques nuevos de CSS y JS, y
   tocar solo los puntos de llamada imprescindibles.
2. **No tocar archivos ajenos.** El proyecto `CD Tenis Gilena` de la raíz no es
   esta web. Trabajar solo en la copia `interclub-azulejo-mejorado/`.
3. Mantener la arquitectura de **un solo archivo**: `index.html` con CSS y JS
   inline. No introducir dependencias nuevas.
4. `admin.html`, `supabase-config.js`, `assets/` y `supabase/migrations/` se
   quedan como están.
5. Respetar la identidad: azulejo, verde bosque, marfil, Fraunces + Manrope,
   esquinas rectas y detalles de cerámica.
6. Todo movimiento debe quedar detrás de `prefers-reduced-motion: reduce` y no
   debe secuestrar el scroll.

## Qué añade el paquete

| Pieza | Dónde vive |
| --- | --- |
| Buscador con contador y botón de borrar | `.clubs-tools`, `#club-results`, `#club-search-clear` |
| Favoritos persistentes (`localStorage`) | `interclub-favoritos-v1`, `[data-fav]`, `#fav-filter` |
| Ficha modal accesible por club | `<dialog id="club-dialog">` |
| Plantilla con filtros y orden | `#roster-panel`, `[data-roster-filter]`, `#roster-sort` |
| Comparador de dos jugadores | `.roster-compare`, `.compare-person` |
| Avisos accesibles | `#toast` con `role="status"` |
| Animaciones nuevas | `references/motion-and-a11y.md` |

## Datos de jugadores

La base pública **no tiene tabla `players`**. Los nombres solo existen dentro de
`fixture_reports.games` (JSONB, claves `homePlayers` / `awayPlayers`).

- En demo: `club.players` generado desde `demoRosters`.
- En modo oficial (`liveMode === true`): `deriveOfficialRoster(club)` lee
  `activeMatches` y calcula victorias, derrotas e individuales/dobles.
- Si no hay actas, la ficha muestra un estado vacío honesto; nunca inventar
  nombres como si fueran oficiales.

Forma de cada jugador:

```js
{ name, wins, losses, role: "Individual" | "Dobles", captain, hand, age }
```

## Instalación aditiva (resumen)

1. **CSS**: pegar el bloque nuevo justo antes de
   `@media (prefers-reduced-motion:reduce)`.
2. **HTML**: añadir `<dialog id="club-dialog">` y `<div id="toast">` antes de
   `<a class="back-to-top">`.
3. **JS**: pegar el bloque de fichas después de `renderMatches()` y antes de
   `renderSampleStats()`.
4. **Puntos de llamada**:
   - `renderClubs()` genera tarjetas con `data-club` y botones `data-fav`.
   - Un `click` delegado en `document` abre la ficha, alterna favoritos y
     resetea filtros.
   - `renderClubs()` regenera las tarjetas; la animación CSS `card-in` se
     reejecuta al recrear los nodos.
5. **No duplicar** el listener de `#club-search`: debe existir una sola vez.

Los detalles de código y los selectores exactos están en
`references/implementation.md`.

## Accesibilidad mínima

- `<dialog>` nativo con `showModal()` y `close()`; `Escape` y backdrop cierran.
- Devolver el foco al botón que abrió la ficha (`lastClubTrigger`).
- Tabs de plantilla con `role="tablist"`, `aria-selected` y flechas
  izquierda/derecha/Home/End.
- Favoritos con `aria-pressed` y etiqueta que cambia entre añadir/quitar.
- Contador del buscador en `aria-live="polite"`.
- Estado vacío con texto y botón para recuperar todos los clubes.
- Foco visible en todos los controles nuevos.

## Movimiento

- Entrada del diálogo, hechos y jugadores escalonados.
- Estrella con pulso + destello de puntos.
- Reentrada de tarjetas al buscar/filtrar.
- Subrayado dibujado en `.section-title em`.
- Hover de tabla, podio y avatares.
- Barra de progreso del toast.
- Menú móvil escalonado.

Todas las animaciones nuevas tienen que desactivarse o reducirse con
`prefers-reduced-motion: reduce`; el JS que crea partículas debe salir antes si
el usuario pide menos movimiento.

## Pruebas antes de publicar

1. Consola sin errores al cargar.
2. Abrir cada club, cambiar pestañas, ordenar, seleccionar 2 jugadores y
   comprobar el comparador.
3. Marcar/desmarcar favoritos, recargar y verificar que persisten. En `file://`
   Chromium puede no conservar `localStorage` entre recargas; probar en HTTP
   local o en producción.
4. Buscar, filtrar por favoritos, borrar búsqueda y comprobar el estado vacío.
5. `Escape`, backdrop y botón × cierran la ficha y devuelven el foco.
6. Anchos 360, 768 y 1280 px sin desbordamiento horizontal.
7. `prefers-reduced-motion` activo: sin partículas ni animaciones largas.
8. Regenerar el ZIP de despliegue y mantener `admin.html` intacto.

## Referencias

- `references/implementation.md`: código y puntos de anclaje.
- `references/motion-and-a11y.md`: catálogo de animaciones y comprobaciones.
