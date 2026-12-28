# Writecraft - TO-DO List & Roadmap

## Etapa 0: Diseño, Especificaciones y Estructura Técnica
- [x] **Investigación Crítica:** Prototipar la conversión bidireccional (round-trip) entre Tiptap/ProseMirror y Markdown. Validar límites, formatos soportados y posibles pérdidas de datos.
- [x] Definir paleta de colores final, tipografía e iconografía (Estética *Warm Minimalism*).
- [x] Diseñar los temas iniciales (Paper, Midnight, Ivory, Sage) y el sistema de temas personalizados.
- [x] Definir la estrategia definitiva de copias de seguridad y recuperación ante cierres inesperados.
- [x] Configurar el repositorio y la estructura inicial de carpetas (`backend/`, `frontend/`, `templates/`, `tests/`).
- [x] Configurar el entorno de desarrollo (Python 3, FastAPI, dependencias frontend).
- [x] Diseñar el esquema inicial de la base de datos SQLite y configurar el sistema de migraciones SQL numeradas.

## Etapa 1: Backend, Almacenamiento y Gestión de Proyectos
- [x] Implementar sistema de archivos: Creación de la estructura de carpetas para proyectos (`project.json`, `Documents/`, `Notes/`, `.writecraft/`, etc.).
- [x] Implementar lectura/escritura de archivos Markdown.
- [x] Implementar el sistema de JSON Sidecar para los metadatos de los documentos.
- [x] Implementar gestión del manifiesto `project.json` (creación, lectura, actualización).
- [x] Configurar SQLite: Crear tablas para el índice de proyectos, documentos, sesiones y estadísticas.
- [x] Crear endpoints de FastAPI para: Crear, listar, renombrar, archivar y eliminar proyectos.
- [x] Implementar lógica de eliminación segura (`Move to Trash` y `Detach from Writecraft`).
- [x] Implementar el sistema de plantillas de proyectos y estructuras personalizadas.
- [x] Implementar el servicio de indexación y reconstrucción de SQLite desde el sistema de archivos.

**Notas de cierre Etapa 1:**
- 169 tests pasando, ruff limpio.
- Plantillas builtin: narrative/novel, narrative/short_story, poetry/collection, essay/article, academic/paper, personal/journal, custom/empty.
- Pendiente para Etapa 2: editor (Tiptap), guardado con detección de cambios externos, versiones, recovery.


## Etapa 2: Editor Enriquecido, Guardado y Recuperación
- [x] Integrar Tiptap/ProseMirror en el frontend (basado en el prototipo de la Etapa 0).
- [x] Implementar la interfaz del Editor (3 paneles: Explorer, Writing Area, Inspector).
- [x] Implementar funcionalidades básicas de formato (Negrita, cursiva, tachado, títulos, listas, citas, separadores, enlaces, código).
- [x] Implementar sistema de guardado (Manual, Automático, Híbrido) con debounce (~1500ms) y guardado de seguridad (30s).
- [x] Implementar escritura temporal y sustitución atómica de archivos para garantizar la integridad del documento.
- [x] Implementar el sistema de Historial de Versiones (guardado en `.writecraft/versions/`).
- [x] Implementar File Watcher y detección de cambios externos (Hash SHA-256) con menú de resolución de conflictos.
- [x] Implementar el Modo de Concentración (Focus Mode) y sus configuraciones.

**Notas de cierre Etapa 2:**
- Editor con 10 formatos de §5.2 + alineación (izquierda/centro/derecha/justificado) persistente vía HTML inline en Markdown.
- Guardado: manual (botón Save) + autosave de seguridad cada 30s. **Debounce de 1500ms deshabilitado** por decisión (solo 30s + manual).
- Recovery files cada 30s; `beforeunload` con `sendBeacon`.
- Modal de conflicto bloqueante (reload / keep / copy).
- Exportación: `.md`, `.html` (Google Docs), `.docx`, `.zip` (con `.md` + `.html` + `.pdf`).
- Focus Mode: oculta sidebar/paneles, centra texto, 3 anchos, contador de palabras, persistencia en localStorage.
- **File Watcher del servidor pospuesto a Etapa 3+**; detección de cambios externos se hace por hash en el `PUT` (409).

## Etapa 3: Dashboard y Sesiones de Escritura
- [x] Diseñar e implementar la vista del Dashboard (Saludo, stats rápidas, proyectos activos, docs recientes, reto diario).
- [x] Implementar el sistema de "Sesiones de Escritura" (inicio, fin, duración activa, pausa por inactividad configurable).
- [x] Implementar lógica de conteo de palabras (netas, añadidas, eliminadas) por sesión.
- [x] Guardar y procesar registros de sesiones en SQLite.
- [x] Implementar la barra lateral de navegación (contraíble, tooltips, estado recordado, acceso a docs recientes).

**Notas de cierre Etapa 3:**
- Sesiones de escritura con start/end/heartbeat, integradas con el `PUT` de guardado.
- `activity_daily` agregada al cerrar sesión; rachas, récords y actividad semanal calculadas bajo demanda.
- Stats API: `/api/stats/overview`, `/weekly`, `/recent-documents`, `/today`.
- Dashboard con saludo, fecha, 4 cards (Today, Streak, Record, All-time), gráfica semanal SVG, documentos recientes clickables, proyectos activos clickables, polling cada 30s.
- "Recent documents" en lugar de "Recent sessions" (alinea con §3.1 y evita duplicados).
- Sidebar contraíble con persistencia en localStorage, tooltips, sección "Recent" con últimos documentos.
- Fix: `check_same_thread=False` en SQLite (conexiones cross-thread para el threadpool de FastAPI).
- **Pendiente para Etapa 4:** vista Progress completa (gráficas mensuales/anuales), comparación side-by-side de conflictos, file watcher.

## Etapa 4: Estadísticas (Progress) y Gamificación
- [x] Crear vista de "Progress" con gráficas de actividad (semanal, mensual, anual).
- [x] Implementar cálculo de rachas, récords y promedios.
- [x] Diseñar e implementar el subsistema de Gamificación (totalmente configurable).
- [x] Implementar moneda interna (Ink Points) y reglas de obtención (constancia, finalización, retos).
- [x] Implementar sistema de Logros (Achievements), Retos (Challenges) y Objetivos (Daily/Weekly Goals).
- [x] Crear vistas en Settings para configurar Appearance, Editor, Storage y Gamification.

**Notas de cierre Etapa 4:**
- **Stats backend:** promedios (diario, por sesión, duración), récord semanal, historial mensual (12 meses), challenges completados.
- **Progress UI:** 13 cards de stats + 3 gráficas SVG (semanal, mensual, anual).
- **Migración `002_gamification.sql`:** 7 tablas (`gamification_state`, `achievements_unlocked`, `ink_points_ledger`, `challenges_active`, `challenges_completed`, `goals`, `notifications`).
- **Ink Points:** ledger, ganancias (objetivo diario +10, semanal +50, reto +30/+150, logro +200, racha `+2×días` máx 200, primera sesión del día +3, proyecto completado escalonado 50/100/250/500/1000). Gastos: re-roll (50/150 IP), recuperar racha (2/3 de lo que ganarías, recupera la mitad, margen 2 días).
- **Achievements:** catálogo JSON (`achievements.json`, 20 logros), motor de evaluación, endpoint + UI.
- **Challenges:** catálogo JSON (`challenges.json`, 15 diarios + 10 semanales), rotación, evaluación, re-roll, historial.
- **Goals:** globales (daily/weekly words, configurables), por proyecto (`word_goal` + `deadline`).
- **Notificaciones:** in-app, panel con badge, toasts.
- **Settings UI:** 5 tabs (Appearance, Editor, Storage, Gamification, Danger Zone).
- **Danger Zone:** reset gamification (mantiene proyectos) y factory reset (borra todo).
- **Crear desde UI:** proyectos (Dashboard), documentos y carpetas (Explorer).
- **Acentos:** 5 acentos aplicados en toda la app, combinables con temas.
- **Temas:** Paper, Ivory, Sage, Midnight (+ los que añadas).
- **Pendiente para Etapa 5+:** notificaciones desktop, temas custom, comparación side-by-side de conflictos, file watcher, backup automático.

## Etapa Pre-Launch: Preparación para la primera versión pública
- [x] Implementar notificaciones de escritorio con recordatorio de tarea diaria (solo si no se ha completado el objetivo del día).
- [x] Crear `GUIDES.md` explicando cómo personalizar el proyecto (plantillas, apariencia, temas, acentos, y todo lo customizable).
- [x] Revisar y completar `README.md` con instrucciones probadas para Linux y Windows.
- [x] Crear scripts de instalación propios: `install.sh` (Linux) e `install.ps1` (Windows).

## Etapa Corrección: Corrección ortográfica en español

### COR.1 — Corrector del navegador (beta)
- [x] Activar `spellcheck="true"` y `lang="es"` en el editor de Tiptap (`createEditor.js`).
- [x] Añadir toggle en Settings → Editor: "Corrección ortográfica" (on/off).
- [x] Persistir el toggle en `localStorage('writecraft-spellcheck')` (default: on).
- [x] Al cambiar el toggle, aplicar/quitar `spellcheck` en el editor sin recargar.

### COR.2 — LanguageTool local (post-beta, opcional)
- [ ] Documentar en `GUIDES.md` cómo instalar LanguageTool local (Java + servidor).
- [ ] Añadir toggle en Settings → Editor: "Corrección avanzada (LanguageTool)" (off por defecto).
- [ ] Integrar LanguageTool como extensión de Tiptap (o como capa aparte) que consulte `http://localhost:8081/v2/check`.
- [ ] Mostrar sugerencias en un panel lateral o inline (subrayado + tooltip).
- [ ] Fallback claro si LanguageTool no está corriendo.



## Etapa i18n: Internacionalización (inglés + español)
- [x] Montar el sistema base de i18n (`t()`, diccionarios `en.json`/`es.json`, persistencia, detección de idioma del navegador).
- [x] Añadir selector de idioma en Settings → Appearance y re-render al cambiar.
- [x] Extraer strings de todas las vistas y componentes del frontend (Dashboard, Progress, Editor, Settings, Trash, Achievements, Challenges, Sidebar, Explorer, modales, toasts, widgets).
- [x] Traducir los catálogos de logros (`achievements.json`) y retos (`challenges.json`) con campos `_es`.


## Etapa 5: Companion
- [ ] Definir personalidad, diseño visual y sistema de estados de ánimo del Companion.
- [ ] Implementar motor de animaciones y expresiones.
- [ ] Implementar sistema de mensajes contextuales y reacciones a la actividad del usuario.
- [ ] Diseñar e implementar "Parallel Writing" (contenido ficticio pre-preparado, sin IA).
- [ ] Implementar sistema de progresión y desbloqueos (accesorios, espacios de escritorio) usando Ink Points.
- [ ] Integrar opciones de configuración del Companion en Settings (visibilidad, animaciones, modo concentración).

## Etapa 6: Writer's Toolkit (Herramientas Básicas)
- [x] Implementar Language Tools básicas (Contador de palabras/caracteres, detector de repeticiones, detector de adverbios).
- [x] Implementar Creative Tools (Writing Prompts, Random Generator, Snippet Manager, Writing Exercises).
- [~] Evaluar e integrar diccionarios locales / herramientas de análisis lingüístico (garantizando privacidad y cero envío de datos a la nube).

## Etapa 7: Narrative & Poetry Tools (Writer's Toolkit Avanzado)
- [x] Implementar Character Manager y Relationship Map (representación visual).
- [x] Implementar Worldbuilding y Location Manager.
- [x] Implementar Timeline, Plot Manager y Chapter Planner.
- [x] Implementar Poetry Tools: Syllable Counter, Rhyme Finder, Rhyme Scheme.
- [ ] Implementar Meter Analyzer ajustado a la métrica española (sinalefa, hiato, acento de la última palabra, ajustes métricos).

## Etapa 8: Idea Vault, Exportaciones e Integraciones
- [x] Implementar "Idea Vault" (captura rápida, categorías, etiquetas, estados, asociación a proyectos).
- [x] Implementar la conversión de Ideas en Documentos dentro de un proyecto.
- [ ] Implementar exportación a PDF y otros formatos.
- [~] Definir, probar y documentar el comportamiento al mover proyectos entre dispositivos.

## Etapa 9: Pruebas, Optimización y Empaquetado
- [ ] Realizar pruebas exhaustivas de integridad de almacenamiento (reconstrucción de SQLite, sidecars huérfanos, IDs duplicados).
- [ ] Optimizar rendimiento del editor (Tiptap) y del File Watcher.
- [ ] Definir sistema de empaquetado, instalación y actualizaciones (compatibilidad multi-OS).
- [ ] Revisión final de UI/UX, animaciones, espaciado y consistencia visual entre módulos.
- [ ] Preparar y lanzar versión estable (v1.0).

## Extras:
- [x] Escribir en GUIDES.md como editar los tipos de personajes, plantillas, rulestab, y todo eso
- [ ] Unir WritersToolKit al Inspector
- [ ] Añadir una funcionalidad para marcar un proyecto como completado

---
### ⚠️ Reglas de Desarrollo (Recordatorio)
- [ ] No implementar funcionalidades sin haber definido previamente su comportamiento.
- [ ] No modificar código existente sin inspeccionar primero su estructura.
- [ ] Mantener los módulos independientes y con responsabilidades claras.
- [ ] No introducir dependencias sin justificar su utilidad.
- [ ] **Nunca** almacenar el contenido principal de los documentos exclusivamente en SQLite.
- [ ] **Nunca** sobrescribir archivos externos sin advertir al usuario.
- [ ] **No** incorporar inteligencia artificial ni generación automática de contenido.
