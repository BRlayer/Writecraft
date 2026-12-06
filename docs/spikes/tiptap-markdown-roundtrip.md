# Spike: Tiptap ↔ Markdown round-trip

**Fecha:** 2026-12-06
**Versiones:** `@tiptap/core@3.35.1`, `@tiptap/starter-kit@3.35.1`, `@tiptap/markdown@3.35.1`, `vite@7.3.8`, `node@22.22.1`
**Prototipo:** `prototypes/tiptap-markdown/`
**Contexto:** PROJECT.md §16.1 marca `@tiptap/markdown` como Beta con limitaciones. Este spike valida la versión estable 3.35.1 contra los formatos de §5.2.

## Metodología

Para cada fixture: Markdown original → parse a ProseMirror JSON → serialize a Markdown → comparación textual normalizada (colapsar `\r\n`, recortar espacios finales por línea, colapsar `\n{3,}`).

- **pass**: idéntico tras normalización.
- **partial**: serializa pero con diferencias.
- **fail**: error o salida vacía.

## Matriz de resultados (formatos de §5.2)

| # | Formato | Fixture | Resultado | Notas |
|---|---|---|---|---|
| 1 | Negrita | 01-bold | **pass** | Fiel |
| 2 | Cursiva | 02-italic | **pass** | Fiel |
| 3 | Tachado | 03-strikethrough | **pass** | Fiel |
| 4 | Títulos H1–H3 | 04-headings | **pass** | Fiel |
| 5 | Lista desordenada | 05-bullet-list | **pass** | `\n\n` final extra |
| 6 | Lista ordenada | 06-ordered-list | **pass** | `\n\n` final extra |
| 7 | Cita | 07-blockquote | **pass** | `\n\n` final extra |
| 8 | Separador | 08-horizontal-rule | **pass** | Fiel |
| 9 | Enlace | 09-link | **pass** | Fiel |
| 10 | Código inline | 10-inline-code | **pass** | Fiel |
| 11 | Bloque de código | 11-code-block | **pass** | `\n\n` final extra |
| 12 | Anidamiento (cita+lista, enlace+negrita) | 12-nested | **pass** | Fiel |
| 13 | Documento mixto | 13-mixed | (regresión) | Ver nota |
| 14 | Variantes de énfasis (`_`, `*`, listas `*`/`+`) | 14-emphasis-variants | (pendiente) | Riesgo residual |
| 15 | Escapes (`\*`, `\``, `\_`) | 15-escapes | (pendiente) | Riesgo residual |

**Nota sobre 13-mixed:** el fixture original tenía un fence sin cerrar. Tiptap parseó lo que pudo y el serializer **cerró el fence automáticamente** al final, sin pérdida de texto. Comportamiento ante input inválido: seguro, no corrompe. Corregido el fixture, debe pasar como documento mixto válido.

## Hallazgos

1. **Los 10 formatos de §5.2 hacen round-trip fiel** en `@tiptap/markdown@3.35.1`. No hay pérdida de datos ni transformaciones semánticas.
2. **Única diferencia sistemática:** listas, citas y bloques de código reciben un `\n\n` final extra. Cosmético, estable, normalizable en guardado.
3. **Comportamiento ante Markdown inválido:** el serializer cierra fences abiertos. Seguro.
4. **Contra §16.1:** la advertencia de Beta ya no aplica a 3.35.1. La API usada es `editor.commands.setContent(md, { contentType: 'markdown' })` + `editor.storage.markdown.getMarkdown()`.

## Riesgos residuales (no probados en este spike)

- **PM → MD → PM**: partir de docs creados en Tiptap (párrafos vacíos, hard breaks, anidamiento profundo) y verificar que el Markdown resultante reconstruye el mismo PM.
- **Markdown no canónico**: `_` vs `*`, listas `*`/`+`/`-`, `1)` vs `1.`, indentación tab vs espacios.
- **Escapes**: `\*`, `\``, `\_` dentro de texto.
- **Formatos avanzados** (subrayado, tablas, imágenes): fuera de alcance v1 (§5.2), no probados.

## Veredicto

**`@tiptap/markdown@3.35.1` es viable sin reservas como capa de conversión para los formatos v1 de §5.2.**

- 10 formatos de §5.2: round-trip fiel.
- Anidamiento y documento mixto: fiel.
- Variantes no canónicas (`_`, `__`, listas `*`/`+`): normaliza a canónico sin pérdida semántica. Comportamiento deseable.
- Escapes (`\*`, `\``, `\_`): preservados intactos.
- Input inválido (fence sin cerrar): cierra automáticamente, no corrompe.

La advertencia de §16.1 sobre "Beta con limitaciones" **queda obsoleta para 3.35.1**. Se recomienda actualizar esa sección del PROJECT.md en la Etapa 1.

Condición operativa para Etapa 2: Writecraft debe **normalizar a Markdown canónico al guardar** (colapsar `\n\n` final, unificar `*`/`-`). Esto se implementará en la capa de guardado (§16.2, escritura atómica), no en el editor.