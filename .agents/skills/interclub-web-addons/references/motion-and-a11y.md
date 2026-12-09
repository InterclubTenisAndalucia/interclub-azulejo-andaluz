# Movimiento y accesibilidad

## Catálogo de animaciones

| Nombre | Disparador | Implementación |
| --- | --- | --- |
| Entrada del diálogo | `dialog[open]` | `dialog-in` sobre `.club-dialog__panel` + `backdrop-in` |
| Cabecera y hechos | `dialog[open]` | `ceramic-arrive` con retardos 0.06–0.18 s |
| Jugadores escalonados | render del roster | `player-in` con `animation-delay: calc(var(--i) * 45ms + 90ms)` |
| Selección de jugador | click | `pick-pop` en `.player-card__pick` |
| Comparador | 2 jugadores elegidos | `ceramic-arrive` en `.roster-compare` |
| Estrella favorita | click | `fav-pulse` + `.fav-burst` con 10 puntos y anillo |
| Reentrada de tarjetas | buscar / filtrar | `.club-grid.is-visible .club-card` vuelve a ejecutar `card-in` al recrear los nodos |
| Subrayado del título | `.reveal.is-visible` | `scaleX(0) → 1` en `.section-title em::after` |
| Progreso del toast | `.toast.is-visible` | `toast-timer` 2.4 s |
| Menú móvil | `.nav-links.is-open` | `nav-item-in` escalonado |
| Hover de tabla | fila | fondo + `inset` verde + giro del puesto |
| Hover de podio | tarjeta | escudo con giro y sombra |
| Hover de jugador | tarjeta | avatar con giro |

## Reglas de implementación

1. No animar `width`, `height`, `top` o `left` en bucles; usar `transform` y
   `opacity`.
2. Las animaciones de entrada no deben dejar `fill: both` permanente sobre
   elementos con hover. La reentrada de tarjetas usa la animación CSS `card-in`
   que ya existe y termina en el estado normal.
3. Las partículas (`.fav-burst`) se crean en JS, se anclan con `position:fixed`
   a las coordenadas del botón, se insertan en el `<dialog>` cuando está
   abierto (para quedar por encima del backdrop) o en `body`, y se eliminan a
   los 900 ms.
4. No animar el scroll ni bloquear la rueda del usuario.
5. Los contadores existentes usan `data-count-to` y respetan
   `prefers-reduced-motion`.

## Reduced motion

Bloque obligatorio:

```css
@media (prefers-reduced-motion:reduce) {
  *,*::before,*::after {
    scroll-behavior:auto!important;
    animation-duration:.01ms!important;
    animation-delay:0ms!important;
    animation-iteration-count:1!important;
    transition-duration:.01ms!important;
  }
}
```

Además:

- `spawnFavoriteBurst()` sale antes si `matchMedia("(prefers-reduced-motion: reduce)").matches`.
- El subrayado del título sigue apareciendo, pero sin transición.
- Las tarjetas y el diálogo deben quedar visibles sin animación.

## Accesibilidad del diálogo

- `<dialog>` nativo + `showModal()`.
- `aria-labelledby="club-dialog-title"`.
- Cerrar con `Escape`, backdrop y botón ×.
- Guardar el disparador en `lastClubTrigger` y devolverle el foco en `close`.
- `body.is-modal-open { overflow:hidden; }` evita el scroll de fondo.
- El panel tiene `overflow:auto` y `overscroll-behavior:contain`.

## Pestañas del roster

```html
<div class="roster-tabs" role="tablist" aria-label="Filtrar plantilla">
  <button role="tab" aria-selected="true" tabindex="0">Todos</button>
  <button role="tab" aria-selected="false" tabindex="-1">Individuales</button>
</div>
<div id="roster-panel" role="tabpanel" tabindex="0"></div>
```

- Flecha derecha/izquierda mueve y activa.
- `Home` / `End` van al primero/último.
- `aria-controls` apunta al panel.
- El panel actualiza `aria-labelledby` al cambiar de pestaña.

## Contraste y foco

- Texto sobre verde: marfil `#f8f6ec`; no usar grises medios.
- Foco visible: `outline:3px solid var(--leaf); outline-offset:2px`.
- Objetivos táctiles de al menos 44 × 44 px en móvil (el cierre mide 36 px
  dentro de una barra de 56 px; ampliar el padding si se detecta un problema).
- No usar solo color para indicar favorito: `aria-pressed` y estrella
  rellena/vacía.

## Prueba manual de movimiento

1. Activar `prefers-reduced-motion` en DevTools → Rendering.
2. Abrir una ficha: no debe haber desplazamientos ni partículas.
3. Marcar un favorito: sin destello; el estado debe cambiar igualmente.
4. Buscar: las tarjetas aparecen al instante.
5. Con movimiento activo: comprobar que el hover sigue funcionando después de
   la entrada de las tarjetas.
