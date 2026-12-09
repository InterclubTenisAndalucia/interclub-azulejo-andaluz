# Interclub Andalucía · instrucciones del repositorio

## Qué es este repositorio

Web publicada de **Interclub Tenis Andalucía** (`index.html`), inspirada en los
azulejos andaluces. Es un único archivo con CSS y JS inline.

- Web: `https://interclubtenisandalucia.github.io/interclub-azulejo-andaluz/`
- Panel privado: `admin.html` (no tocar salvo petición explícita).
- Configuración real de Supabase: `supabase-config.js` (no tocar).
- Base de datos: `supabase/migrations/` (no tocar).
- Guía visual: `DESIGN.md`.

## Skill del proyecto

Antes de ampliar o revisar la web, lee y aplica:

```text
.agents/skills/interclub-web-addons/SKILL.md
```

Referencias:

```text
.agents/skills/interclub-web-addons/references/implementation.md
.agents/skills/interclub-web-addons/references/motion-and-a11y.md
```

Si el selector no la muestra, abre esos archivos directamente: contienen todo
el contexto necesario.

## Reglas

1. Trabaja de forma **aditiva**: no reescribas funciones que ya funcionan.
2. Mantén un solo archivo: CSS y JS inline en `index.html`.
3. Conserva la identidad: azulejo, verde bosque, marfil, Fraunces + Manrope.
4. Respeta `prefers-reduced-motion: reduce`.
5. No toques `admin.html`, `assets/`, `supabase-config.js` ni
   `supabase/migrations/` si la tarea no lo pide.
6. No inventes datos oficiales: si no hay actas, muestra un estado vacío.

## Comprobar antes de terminar

- Consola del navegador sin errores.
- Las 8 tarjetas de club abren su ficha; pestañas, orden y comparador funcionan.
- Favoritos, buscador y filtro de favoritos correctos.
- Sin desbordamiento horizontal a 360, 768 y 1280 px.
- `admin.html` sigue cargando.

## Publicación

GitHub Pages sirve la rama `main` desde la raíz. Un commit en `main` publica
automáticamente en 1–2 minutos.
