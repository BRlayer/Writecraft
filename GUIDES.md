# Cómo añadir un tema (3 pasos)

## Paso 1 — frontend/css/tokens.css

Añade el bloque `[data-theme="..."]` al final del archivo, con los tokens que quieras cambiar. No hace falta definir todos: los que falten heredan de :root (Paper).

Ejemplo:
```css
[data-theme="paper"] {
  --bg: #f5f2eb;
  --bg-subtle: #e9e6df;
  --surface: #ffffff;
  --surface-hover: #faf8f3;
  --text: #292722;
  --text-muted: #6b675f;
  --text-subtle: #8a857c;
  --border: #ddd9d0;
  --border-strong: #c9c4b8;

  --accent: #6b7f5e;           /* olive, for emphasis / borders / links */
  --accent-strong: #556b4a;    /* AA on white, for primary buttons */
  --accent-subtle: #e3e8de;    /* tinted background */
  --on-accent: #ffffff;        /* text on accent-strong */

  --danger: #a8443a;
  --danger-subtle: #f5e3e0;
  --success: #4f7a4a;
  --success-subtle: #e4ede2;
  --warning: #9a6b2f;
  --warning-subtle: #f2e8d8;
}
```


## Paso 2 — frontend/src/views/settings/AppearanceTab.js

Añade el tema al array THEMES:

```javascript
const THEMES = [
  { id: 'paper', label: 'Paper' },
  { id: 'ivory', label: 'Ivory' },
  { id: 'theme-name', label: 'Showed-name' },
]
```

## Paso 3 — frontend/css/layout.css

Añade el preview del tema (el cuadradito que se ve en Settings):
```css

.theme-preview-sand   { background: #f4efe4; }
.theme-preview-forest { background: #e6ebe2; }
.theme-preview-theme-name {background: #HEX-color}
```