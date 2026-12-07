# ADR-001 — Estrategia de backup y recuperación

- **Estado:** aceptado
- **Fecha:** 2026-12-07
- **Contexto:** Etapa 0, antes de implementar guardado y sesiones (Etapas 1–3).

## Contexto

Writecraft es local-first (§1.2). Los datos del usuario viven en archivos
(`.md`, sidecars `.json`, `project.json`) y en una DB SQLite que actúa como
índice, no como fuente de verdad (§13). Necesitamos una estrategia explícita
de copias de seguridad y de recuperación ante cierres inesperados que:

1. No dependa de servicios externos (§1.2, §18.9).
2. Nunca sobrescriba datos del usuario en silencio (§18.7).
3. Distinga con claridad **recuperación** (protección contra crash, efímera)
   de **versiones** (historial de puntos significativos, persistente) (§5.5, §5.7).
4. Sea simple en v1 y extensible después.

## Decisión

### Qué se backupa

| Elemento | Se backupa | Notas |
|---|---|---|
| `projects/` (proyectos completos) | Sí | Incluye `Documents/`, `Notes/`, etc. y `project.json`. |
| Sidecars `.writecraft.json` | Sí | Van junto al `.md`. |
| `application/writecraft.db` | Sí | Índice reconstruible, pero se incluye para restaurar rápido. |
| `application/settings.json` | Sí | Preferencias del usuario. |
| `templates/` | No | Reconstruible / reinstalable. |
| `cache/` | No | Efímero por definición. |
| Fuentes, assets de app | No | Forman parte de la instalación. |

### Frecuencia y retención (v1)

- **Backup automático diario:** al arrancar la app, si no existe un backup de hoy,
  se crea uno. Se ejecuta en background para no bloquear el arranque.
- **Backup manual:** disponible desde la UI (Etapa 3+). En v1 no hay botón; el
  backup diario y los backups pre-restauración cubren la necesidad.
- **Retención:** últimos **7 backups diarios**. Los más antiguos se eliminan.
- **Backups pre-restauración:** antes de restaurar un backup, se crea uno del
  estado actual (marcado como `pre-restore`) y **no se borra automáticamente**.
  El usuario decide cuándo limpiarlo.

Semanal / mensual (rolling 7+4+12) se pospone a Etapa 4, cuando exista UI de
Settings. No se implementa ahora para no cargar código sin superficie de uso.

### Formato y ubicación

- Cada backup es un archivo comprimido `.tar.gz` con nombre:
  `writecraft-backup-YYYY-MM-DD-HHMMSS.tar.gz` (o `-pre-restore` en el sufijo).
- Contiene: `projects/`, `application/writecraft.db`, `application/settings.json`.
- Ubicación: `backups/` en el directorio de la aplicación (§14.2).
- Ubicación de `backups/` configurable en Settings (Etapa 1+).

### Recuperación ante cierre inesperado

- Mientras se edita un documento, Writecraft escribe **archivos de recuperación**
  en `.writecraft/recovery/` con el contenido actual y un timestamp.
- Frecuencia: junto al autosave (§5.5), aprox. cada 30 s.
- Al guardar exitosamente el `.md`, el archivo de recuperación correspondiente
  **se borra**. Los recovery files son efímeros.
- Al arrancar la app, si existen recovery files **huérfanos** (más nuevos que
  el `.md` asociado, o sin `.md` asociado), se ofrecen al usuario para:
  - Restaurar (sobrescribe el `.md`, creando antes una versión en el historial).
  - Descartar (borra el recovery file).
  - Guardar copia independiente (no toca el `.md` original).
- **Nunca** se aplican automáticamente. Requieren acción explícita del usuario.

### Distinción con historial de versiones

| Sistema | Propósito | Vida | Ubicación |
|---|---|---|---|
| **Recovery** | Protección contra crash | Efímera (se borra al guardar) | `.writecraft/recovery/` |
| **Versions** | Puntos de guardado significativos | Persistente | `.writecraft/versions/` |

Son sistemas **independientes**. Un recovery file **nunca** se convierte en
versión automáticamente. Una versión se crea solo en los casos de §5.7:

- El usuario solicita un punto de guardado.
- Antes de restaurar una versión anterior.
- Al cerrar un documento con cambios relevantes.
- Antes de resolver conflictos externos.

### Integridad al restaurar

- Cada `.md` tiene un `content_hash` (SHA-256) en su sidecar.
- Al restaurar un backup, se verifica el hash de cada `.md` contra su sidecar.
- Si hay discrepancia, se **reporta** y **no se sobrescribe** el archivo actual
  sin confirmación explícita del usuario.
- La DB SQLite restaurada se trata como índice: si no coincide con los archivos,
  se reconstruye (ver §16.5).

### Conflictos externos

- Antes de guardar un `.md`, se compara el hash actual en disco con el esperado
  por la app. Si difiere, es un conflicto (§16.3).
- Opciones al usuario:
  - Recargar el archivo externo (descartar cambios locales).
  - Mantener la versión local (sobrescribe la externa, con backup previo).
  - Guardar copia independiente (no toca ninguna de las dos).
- **Nunca** overwrite silencioso.
- Comparación de versiones lado a lado: Etapa 2+.

## Consecuencias

- **Positivas:** estrategia simple en v1, sin dependencias externas, con
  separación clara recovery/versions, y sin sobrescrituras silenciosas.
- **Negativas:** retención rolling completa (semanal/mensual) se pospone a Etapa 4;
  backups en `tar.gz` requieren que el usuario tenga espacio en disco suficiente
  (se documentará en Settings).
- **Riesgos:** si el proceso de backup diario falla (disco lleno, permisos), debe
  reportarse en UI sin bloquear la app. Se implementará en Etapa 1.

## Referencias

- PROJECT.md §4.4 (papelera), §5.5 (guardado), §5.7 (versiones), §13 (almacenamiento),
  §14.2 (directorio de la app), §16.3 (detección de modificaciones), §16.5 (reconstrucción),
  §18.7 (no sobrescribir), §18.9 (local-first).