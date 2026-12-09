# Implementación de referencia

Archivo canónico: `interclub-azulejo-mejorado/index.html`.
Si el archivo cambia, localizar por selectores y funciones, no por número de
línea.

## 1. Puntos de anclaje

| Zona | Ancla actual | Qué se inserta |
| --- | --- | --- |
| CSS nuevo | antes de `@media (prefers-reduced-motion:reduce)` | buscador, ficha, roster, toast y animaciones |
| HTML nuevo | antes de `<a class="back-to-top"` | `<dialog id="club-dialog">` y `#toast` |
| JS nuevo | después de `renderMatches()` y antes de `renderSampleStats()` | estado, render y eventos |
| Render de clubes | `renderClubs(query)` | tarjeta con `data-club`, `data-fav` y `club-open` |
| Render de podio | `renderPodium()` | botón `.club-name-btn` con `data-club` |
| Render de tabla | `renderStandings()` | botón `.club-name-btn` con `data-club` |
| Búsqueda | `#club-search` | un único listener `input` |

## 2. HTML

```html
<dialog class="club-dialog" id="club-dialog" aria-labelledby="club-dialog-title">
  <div class="club-dialog__panel">
    <div class="club-dialog__bar">
      <span>Ficha del club</span>
      <button class="club-dialog__close" id="club-dialog-close" type="button"
        aria-label="Cerrar la ficha del club">×</button>
    </div>
    <div id="club-dialog-body"></div>
  </div>
</dialog>
<div class="toast" id="toast" role="status" aria-live="polite" aria-atomic="true"></div>
```

La cabecera de clubes añade herramientas:

```html
<div class="clubs-tools">
  <div class="search-wrap">
    <label class="search-field">
      <span aria-hidden="true">⌕</span>
      <span class="visually-hidden">Buscar club</span>
      <input id="club-search" type="search" placeholder="Buscar club o localidad"
        autocomplete="off" aria-describedby="club-results">
    </label>
    <button class="search-clear" id="club-search-clear" type="button"
      aria-label="Borrar búsqueda" hidden>×</button>
  </div>
  <button class="fav-filter" id="fav-filter" type="button" aria-pressed="false">
    <span aria-hidden="true">★</span> Favoritos <span id="fav-count">0</span>
  </button>
</div>
<p class="club-results" id="club-results" aria-live="polite"></p>
```

## 3. Datos demo

```js
const demoRosters = {
  "CD Tenis Gilena": [
    ["Á. Molina", 5, 1, "Individual", true],
    ["R. Vega", 4, 2, "Individual"],
    ["J. Luque", 4, 1, "Individual"],
    ["M. Rivas", 3, 3, "Individual"],
    ["D. Camacho", 4, 1, "Dobles"],
    ["P. Osuna", 3, 2, "Dobles"]
  ]
  // ...una entrada por club
};

clubs.forEach(function(club, clubIndex) {
  club.players = (demoRosters[club.name] || []).map(function(data, index) {
    return {
      name: data[0],
      wins: data[1],
      losses: data[2],
      role: data[3],
      captain: !!data[4],
      hand: demoHands[index],
      style: demoStyles[index],
      age: 20 + ((clubIndex * 3 + index * 2) % 12)
    };
  });
});
```

En modo oficial no hay tabla de jugadores. Se derivan de las actas:

```js
function deriveOfficialRoster(club) {
  const records = new Map();
  activeMatches.forEach(function(match) {
    const isHome = match.home === club.name;
    const isAway = match.away === club.name;
    if (!isHome && !isAway) return;
    const side = isHome ? 0 : 1;
    match.parts.forEach(function(part) {
      const names = String(part.players[side] || "").split("/")
        .map(function(name) { return name.trim(); }).filter(Boolean);
      const result = partResult(part);
      const won = (isHome && result.winner === "home") || (isAway && result.winner === "away");
      const isDoubles = part.type === "Dobles";
      names.forEach(function(name) {
        const record = records.get(name) || { name, wins: 0, losses: 0, singles: 0, doubles: 0 };
        record.wins += won ? 1 : 0;
        record.losses += won ? 0 : 1;
        if (isDoubles) record.doubles += 1; else record.singles += 1;
        records.set(name, record);
      });
    });
  });
  return Array.from(records.values()).map(function(record) {
    return {
      name: record.name,
      role: record.doubles > record.singles ? "Dobles" : "Individual",
      wins: record.wins,
      losses: record.losses,
      captain: false,
      hand: null,
      age: null
    };
  });
}

function getClubPlayers(club) {
  if (!club) return [];
  return liveMode ? deriveOfficialRoster(club) : (club.players || []).slice();
}
```

## 4. Favoritos

```js
const FAVORITES_KEY = "interclub-favoritos-v1";

function readFavorites() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(FAVORITES_KEY) || "[]");
    return new Set(Array.isArray(parsed) ? parsed.filter(x => typeof x === "string") : []);
  } catch (error) {
    return new Set();
  }
}

let favoriteClubs = readFavorites();

function saveFavorites() {
  try {
    window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(Array.from(favoriteClubs)));
  } catch (error) {}
}

function toggleFavorite(clubName) {
  const wasFavorite = favoriteClubs.has(clubName);
  if (wasFavorite) favoriteClubs.delete(clubName);
  else favoriteClubs.add(clubName);
  saveFavorites();
  if (favoritesOnly) renderClubs(currentSearch);
  syncFavoriteButtons();
  if (!clubDialog.open) {
    showToast(wasFavorite ? clubName + " fuera de favoritos" : clubName + " añadido a favoritos");
  }
}
```

`syncFavoriteButtons()` recorre `[data-fav]`, actualiza `aria-pressed`, el texto
y las clases `.is-favorite` de las tarjetas, y llama a `updateClubTools()`.

## 5. Tarjeta de club

```js
const players = getClubPlayers(club);
const isFavorite = favoriteClubs.has(club.name);
const rosterLabel = players.length
  ? players.length + " " + (players.length === 1 ? "jugador" : "jugadores")
  : "Ver actas";

const card = `
  <article class="club-card ${isFavorite ? "is-favorite" : ""}" data-club="${club.name}">
    <button class="club-fav" type="button" data-fav="${club.name}"
      aria-pressed="${isFavorite}" aria-label="${isFavorite ? "Quitar" : "Añadir"} ${club.name} ${isFavorite ? "de" : "a"} favoritos">
      ${isFavorite ? "★" : "☆"}
    </button>
    <div class="club-card-top">${crestMarkup(club)}</div>
    <div><h3>${club.name}</h3><p>${club.town}</p></div>
    <div class="club-card-footer">...</div>
    <button class="club-open" type="button" data-club="${club.name}">
      Ver plantilla
      <span class="club-open__meta">${rosterLabel} <i aria-hidden="true">→</i></span>
    </button>
  </article>
`;
```

El HTML real se construye con concatenación y `escapeHTML`; no cambiar a
`innerHTML` con datos sin escapar.

## 6. Ficha y plantilla

- `clubDialogMarkup(club)` devuelve cabecera, cuatro hechos (puesto, puntos,
  jugadores, cruces), pestañas y panel.
- `playerMarkup(player, index)` usa `--i` para el escalonado y `--rate` para la
  barra de victorias.
- `renderRosterPanel(club)` filtra por `rosterFilter` (`all`, `individual`,
  `doubles`), ordena por `rosterSort` (`wins`, `name`, `role`) y pinta el estado
  vacío si no hay actas.
- `togglePlayerPick(name)` limita la comparación a dos jugadores.
- `renderComparePanel(club)` muestra u oculta `.roster-compare` y pinta
  `.compare-person` + `VS`.

```js
function openClubDialog(clubName, trigger) {
  const club = clubs.find(c => c.name === clubName);
  if (!club) return;
  activeClubName = clubName;
  lastClubTrigger = trigger || null;
  rosterFilter = "all";
  rosterSort = "wins";
  pickedPlayers = [];
  clubDialogBody.innerHTML = clubDialogMarkup(club);
  renderRosterPanel(club);
  syncFavoriteButtons();
  if (!clubDialog.open) {
    if (typeof clubDialog.showModal === "function") clubDialog.showModal();
    else clubDialog.setAttribute("open", "");
  }
  document.body.classList.add("is-modal-open");
  const panel = clubDialog.querySelector(".club-dialog__panel");
  if (panel) panel.scrollTop = 0;
  window.requestAnimationFrame(() => {
    document.getElementById("club-dialog-close")?.focus({ preventScroll: true });
  });
}

function closeClubDialog() {
  if (clubDialog.open && typeof clubDialog.close === "function") clubDialog.close();
  else {
    clubDialog.removeAttribute("open");
    document.body.classList.remove("is-modal-open");
  }
}

clubDialog.addEventListener("close", function() {
  document.body.classList.remove("is-modal-open");
  if (lastClubTrigger && lastClubTrigger.isConnected) {
    lastClubTrigger.focus({ preventScroll: true });
  }
  lastClubTrigger = null;
  activeClubName = null;
});
```

## 7. Eventos

```js
document.addEventListener("click", function(event) {
  const favoriteButton = event.target.closest("[data-fav]");
  if (favoriteButton) {
    event.preventDefault();
    event.stopPropagation();
    spawnFavoriteBurst(favoriteButton);
    favoriteButton.classList.remove("is-pulsing");
    void favoriteButton.offsetWidth;
    favoriteButton.classList.add("is-pulsing");
    toggleFavorite(favoriteButton.getAttribute("data-fav"));
    return;
  }
  if (event.target.closest("[data-clear-clubs]")) {
    resetClubFilters();
    return;
  }
  const clubTrigger = event.target.closest("[data-club]");
  if (clubTrigger) openClubDialog(clubTrigger.getAttribute("data-club"), clubTrigger);
});
```

- `#club-search` → `input` → `renderClubs(value)`.
- `#club-search` → `Enter` abre el primer resultado; `Escape` limpia.
- `#club-search-clear` → `resetClubFilters()`.
- `#fav-filter` → alterna `favoritesOnly` y vuelve a renderizar.
- `#roster-sort` → `change` → ordena.
- Tabs → click + flechas/Home/End.
- Tecla `/` enfoca el buscador si no se está escribiendo.

## 8. CSS

Selectores principales:

```css
.clubs-tools, .search-wrap, .search-clear, .fav-filter, .club-results
.club-fav, .club-open, .club-open__meta, .club-empty__reset
.club-dialog, .club-dialog__panel, .club-dialog__bar, .club-dialog__head
.club-dialog__crest, .club-dialog__id, .club-dialog__fav, .club-dialog__body
.club-facts, .club-fact, .club-dialog__section-head, .roster-sort
.roster-tabs, .roster-panel, .player-card, .player-card__*
.roster-empty, .roster-note, .roster-compare, .compare-*
.toast, .fav-burst
```

Variables usadas: `--rate`, `--i`, `--meter`, `--ease-out`, `--ease-spring`,
`--forest`, `--forest-deep`, `--leaf`, `--porcelain`, `--tile-highlight`.

Reglas de layout clave:

- `.club-card { justify-content:flex-start; cursor:pointer; }`
- `.club-card-footer { margin-top:auto; }`
- `.club-card-top { padding-right:40px; }` para dejar sitio a la estrella.
- `.club-facts` 4 columnas → 2 a 980 px → 1 a 380 px.
- `.club-dialog` ancho `min(780px, 100vw - 28px)` y `max-height:90vh`.
- En móvil la cabecera de la ficha pasa a 2 columnas y el favorito ocupa toda
  la fila.

## 9. Modo oficial

`loadOfficialCompetition()` sustituye `clubs` y activa `liveMode = true`.
Después vuelve a llamar a `renderClubs(...)`. Por eso:

- las tarjetas deben leer `getClubPlayers(club)`, no `club.players` directamente;
- el estado vacío debe explicar que faltan actas;
- no añadir una consulta pública a `players` (no existe).

## 10. Publicación

Sustituir solo `index.html` (y `robots.txt` si aplica) en el repositorio, sin
borrar `admin.html`, `assets/`, `supabase-config.js` ni `supabase/migrations/`.
Regenerar el ZIP de despliegue después de validar en navegador.
