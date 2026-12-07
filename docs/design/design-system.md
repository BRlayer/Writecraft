# Writecraft — Design System (Etapa 0)

Estado: base inicial. Sujeta a iteración en Etapas 1–2.

## Principios

Warm Minimalism: cálido, limpio, elegante, funcional. La interfaz se retira; el texto manda.
Derivados de PROJECT.md §12.3.

## Tipografía

| Uso | Familia | Motivo |
|---|---|---|
| Editor (lectura larga) | **Literata** (serif, variable) | Diseñada para lectura prolongada en pantalla. Reduce fatiga. |
| UI (interfaz) | **Inter** (sans, variable) | Legible a tamaños pequeños, neutra, se retira. |
| Código | monospace del sistema | Sin dependencia extra. |

Fallbacks: UI `"Inter", "Roboto", system-ui, sans-serif`. Editor `"Literata", Georgia, serif`.

Escala modular 1.2, base 16px: `--text-xs` (12) … `--text-4xl` (36).
Leading: tight 1.2 (headings), normal 1.5 (UI), relaxed 1.7 (editor).

Fuentes self-hosted. Etapa 0: TTF variable en `frontend/assets/fonts/`. Etapa 1: migrar a `.woff2`. Licencia OFL 1.1.

## Color

Tokens semánticos (los temas solo redefinen estos):

| Token | Rol |
|---|---|
| `--bg` | Fondo de la app |
| `--bg-subtle` | Fondo secundario (chips, code inline) |
| `--surface` | Superficie de cards/paneles |
| `--surface-hover` | Hover de superficie |
| `--text` | Texto principal |
| `--text-muted` | Texto secundario |
| `--text-subtle` | Texto terciario |
| `--border` / `--border-strong` | Bordes |
| `--accent` | Énfasis, links, bordes activos |
| `--accent-strong` | Botón primario (AA sobre blanco) |
| `--accent-subtle` | Fondo tintado de acento |
| `--on-accent` | Texto sobre accent-strong |
| `--danger/success/warning` + `-subtle` | Estados |

### Contraste validado (WCAG AA)

Paper: `#292722`/`#f5f2eb` ≈ 12.6:1 · `#6b675f`/`#f5f2eb` ≈ 4.6:1 · `#556b4a`/`#ffffff` ≈ 5.5:1.
Midnight: `#e8e3d9`/`#1a1815` ≈ 13:1 · `#a8a294`/`#1a1815` ≈ 7.5:1.

Decisión: `--text-muted` se oscureció de `#77736b` (≈4.0:1) a `#6b675f` (≈4.6:1) para cumplir AA.
Acento oliva se parte en dos: `--accent` (énfasis) y `--accent-strong` (botón primario AA).

## Temas

| Tema | Carácter |
|---|---|
| **Paper** (default) | Fondo cálido claro, el de §12.1 |
| **Ivory** | Claro más neutro, sin beige |
| **Sage** | Claro con matiz verde |
| **Midnight** | Oscuro cálido |

Mecanismo: `<html data-theme="...">` + overrides de tokens semánticos en `tokens.css`. Sin JS para el cambio básico; JS solo para persistir en `localStorage`.

Temas personalizados (Etapa 1+): overrides de tokens guardados en `settings.json`.

## Iconografía

**Lucide** — trazo lineal uniforme (2px), grid 24px, SVG inline. Licencia ISC.
Uso: `<svg class="icon" viewBox="0 0 24 24">…</svg>` con `stroke: currentColor`.

## Espaciado y forma

Spacing 4px base: `--space-1` (4) … `--space-7` (48).
Radios: sm 4, md 6, lg 10, full 999.
Sombras cálidas y sutiles (`rgba(41,39,34,…)`), nunca negras.
Motion: `--ease-out`, 120–200ms. Respetar `prefers-reduced-motion`.

## Accesibilidad

- Contraste AA en texto normal y elementos interactivos.
- `:focus-visible` con outline de acento.
- `prefers-reduced-motion` respetado.
- Iconos decorativos `aria-hidden`; iconos con significado, con `aria-label`.

## Pendiente (Etapas siguientes)

- Icon set completo (inventario de iconos por módulo).
- Densidad de UI (compacta vs cómoda).
- Componentes complejos: sidebar, tabs, modales, tooltips.
- Modo concentración (tipografía y ancho de lectura ya preparados).