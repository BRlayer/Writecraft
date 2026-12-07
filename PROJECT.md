# Writecraft

> A dedicated space for writing, organizing ideas, and developing creative projects.

**Writecraft** es una aplicación de escritorio *local-first* diseñada para ofrecer un entorno completo de escritura. Su objetivo es ayudar a escritores a organizar sus proyectos, desarrollar ideas, estructurar textos, analizar su escritura y mantener un seguimiento de su progreso.

No pretende ser simplemente otro procesador de textos o una aplicación de notas. Writecraft busca reunir en un mismo lugar las herramientas necesarias para acompañar todo el proceso de escritura: desde una idea inicial hasta un proyecto terminado.

---

# 1. Visión general

## 1.1. Objetivo principal

Crear una aplicación que permita trabajar con diferentes formas de escritura:

- Novelas y relatos.
- Poesía y poemarios.
- Ensayos y artículos.
- Trabajos académicos e informes.
- Diarios y escritura personal.
- Otros proyectos de escritura personalizados.

La aplicación debe facilitar tanto la escritura diaria como la planificación y el desarrollo de proyectos a largo plazo.

## 1.2. Filosofía del proyecto

Writecraft se construye alrededor de los siguientes principios:

| Principio | Descripción |
|---|---|
| Writing first | La escritura es el elemento central de la aplicación. |
| Local-first | Los archivos y los datos pertenecen al usuario y se almacenan localmente. |
| Modular | Las funcionalidades deben estar organizadas en módulos independientes. |
| Configurable | El usuario puede adaptar la aplicación a sus preferencias. |
| Non-intrusive | Las herramientas y los elementos visuales no deben interrumpir la escritura. |
| Data ownership | El usuario mantiene el control sobre sus documentos y proyectos. |
| No AI | La aplicación no depende de inteligencia artificial ni de generación automática de contenido. |

## 1.3. Qué diferencia a Writecraft

Writecraft combina cuatro dimensiones:

1. **Writing:** un editor completo para escribir y revisar documentos.
2. **Organization:** herramientas para organizar proyectos, documentos, personajes, ideas y recursos.
3. **Progress:** estadísticas, objetivos, sesiones y seguimiento de la actividad.
4. **Engagement:** gamificación y un companion que acompañe al usuario durante su experiencia.

Estas dimensiones deben funcionar conjuntamente sin convertir la aplicación en un entorno excesivamente complejo.

---

# 2. Arquitectura general de la aplicación

La interfaz estará organizada mediante una barra lateral izquierda contraíble.

## 2.1. Navegación principal

| Sección | Función |
|---|---|
| Dashboard | Página principal y resumen de actividad. |
| Projects | Gestión de proyectos de escritura. |
| Editor | Espacio principal de escritura y edición. |
| Writer's Toolkit | Herramientas de análisis, organización y creatividad. |
| Idea Vault | Almacén independiente de ideas y fragmentos. |
| Progress | Estadísticas y seguimiento del progreso. |
| Companion | Mascota virtual y compañero de escritura. |
| Settings | Configuración general y personalización. |

El editor será principalmente una vista de trabajo a la que se accederá abriendo documentos desde Projects. También podrá existir un acceso directo a documentos recientes.

## 2.2. Barra lateral

La navegación deberá permitir:

- Contraer y expandir la barra lateral.
- Mostrar únicamente iconos cuando esté contraída.
- Utilizar tooltips para identificar las secciones.
- Recordar el estado de la barra lateral.
- Acceder rápidamente a documentos recientes.
- Iniciar una sesión de escritura mediante un botón de acceso directo.

---

# 3. Dashboard

El Dashboard será la página inicial de Writecraft.

Su diseño combinará elementos visuales y editoriales. Debe mostrar información útil sin parecer un panel de administración ni sobrecargar al usuario.

**Implementado (Etapa 3):** Dashboard con saludo dinámico, fecha, 4 cards (palabras
hoy, racha actual, récord personal, total histórico), gráfica semanal SVG (7 días),
lista de documentos recientes (clickable) y proyectos activos (clickable). Polling
cada 30 s. "Recent documents" en lugar de "Recent sessions" para alinearse con §3.1
y evitar duplicados. El "reto diario" y el acceso al companion quedan para Etapa 5+.

**Ampliado (Etapa 4):** sección "Gamification" con cards de IP actual, reto diario (con barra de progreso y botón re-roll), reto semanal, y logro reciente. Toasts al desbloquear logros / completar retos, que se marcan como leídos tras mostrarse.

## 3.1. Elementos principales

- Saludo personalizado.
- Fecha actual.
- Botón **Start Writing**.
- Palabras escritas durante el día.
- Racha actual.
- Tiempo de escritura.
- Récord personal.
- Actividad semanal.
- Objetivo diario.
- Proyectos activos.
- Documentos recientes.
- Reto diario.
- Acceso al companion.

## 3.2. Información contextual

El Dashboard podrá mostrar mensajes relacionados con la actividad real del usuario.

Ejemplos:

- Has superado tu objetivo diario.
- Llevas varios días escribiendo consecutivamente.
- Hace tiempo que no trabajas en uno de tus proyectos.
- Has alcanzado un nuevo récord de escritura.
- Tienes un proyecto cerca de completarse.

Estos mensajes no deben generar presión ni castigar la inactividad.

Las estadísticas detalladas estarán disponibles en Progress.

---

# 4. Projects

Esta sección permitirá crear, organizar y administrar todos los proyectos de escritura.

## 4.1. Creación de proyectos

La creación de un proyecto estará dividida en varios pasos:

1. Nombre y tipo de proyecto.
2. Descripción y objetivo.
3. Selección de una plantilla.
4. Configuración de carpetas y documentos.

Cada proyecto tendrá una identidad propia y una estructura de archivos independiente.

## 4.2. Tipos de proyectos

Se proponen las siguientes categorías iniciales:

**Narrative**
- Novela.
- Relato.
- Colección de relatos.

**Poetry**
- Poema individual.
- Poemario.

**Essay**
- Ensayo argumentativo.
- Artículo.
- Investigación.

**Academic**
- Trabajo académico.
- Informe.

**Personal**
- Diario.
- Cuaderno de reflexiones.

**Custom**
- Proyecto vacío.
- Estructura personalizada.

## 4.3. Plantillas

Writecraft incluirá plantillas iniciales para facilitar la organización.

El usuario podrá:

- Crear carpetas.
- Crear documentos.
- Renombrar elementos.
- Reordenar carpetas y documentos.
- Duplicar estructuras.
- Eliminar elementos.
- Guardar estructuras personalizadas como plantillas.
- Modificar las plantillas existentes.

Las plantillas serán puntos de partida, no estructuras obligatorias.

## 4.4. Gestión de proyectos

Cada proyecto podrá:

- Abrirse y editarse.
- Renombrarse.
- Archivarse.
- Restaurarse.
- Eliminarse.
- Consultar sus estadísticas.
- Consultar su estructura.
- Cambiar de ubicación.

La eliminación de un proyecto siempre requerirá confirmación.

Se contemplan dos opciones principales:

1. **Move to Trash:** mover el proyecto a una papelera recuperable.
2. **Detach from Writecraft:** conservar los archivos físicos, pero dejar de administrar el proyecto desde la aplicación.

La eliminación permanente será una operación independiente y deberá advertirse claramente.

---

# 5. Editor

El editor es el componente central de Writecraft.

Se utilizará un editor visual enriquecido, similar a un procesador de textos moderno, pero los documentos se almacenarán internamente en Markdown.

## 5.1. Distribución

El editor tendrá tres paneles principales:

**Panel izquierdo — Explorer**
- Carpetas.
- Documentos.
- Capítulos.
- Notas.
- Recursos del proyecto.

**Panel central — Writing Area**
- Editor de texto.
- Barra de herramientas.
- Contenido del documento.

**Panel derecho — Inspector**
- Estadísticas.
- Información del documento.
- Notas contextuales.
- Herramientas relacionadas con la escritura.

Los paneles podrán ocultarse para adaptar el espacio de trabajo.

## 5.2. Formato de texto

El editor ofrecerá inicialmente:

- Negrita.
- Cursiva.
- Tachado.
- Títulos y subtítulos.
- Listas ordenadas y desordenadas.
- Citas.
- Separadores.
- Enlaces.
- Código en línea.
- Bloques de código.

El subrayado, las tablas, las imágenes, las notas al pie y otros formatos avanzados deberán incorporarse únicamente cuando se haya comprobado su compatibilidad con el sistema de almacenamiento.

**Implementado (Etapa 2):** los 10 formatos listados + **alineación**
(izquierda / centro / derecha / justificado). La alineación se persiste como
HTML inline (`<p align="center">…</p>`) en el Markdown, ya que Markdown estándar
no tiene sintaxis para ello. El round-trip está validado.

## 5.3. Funcionalidades de edición

- Deshacer y rehacer.
- Buscar y reemplazar.
- Selección y edición de texto.
- Contador de palabras.
- Contador de caracteres.
- Contador de párrafos.
- Información sobre la sesión.
- Guardado manual y automático.
- Historial de versiones.
- Recuperación de contenido.

## 5.4. Modo de concentración

El editor incluirá un modo de concentración que reduzca los elementos visuales de la interfaz.

Características:

- Ocultar la barra lateral.
- Ocultar el panel de estadísticas.
- Reducir la barra superior.
- Centrar el área de escritura.
- Configurar el ancho de lectura.
- Ocultar o mostrar el contador de palabras.
- Activar o desactivar el temporizador.
- Ocultar o mostrar el companion.
- Configurar la barra de herramientas.

El objetivo es permitir escribir sin distracciones, utilizando el mismo editor y sin cambiar de documento o perder el contexto.

**Implementado (Etapa 2):** Focus Mode con toggle (`Ctrl/Cmd+Shift+F`), salida
con `Esc` o botón "Exit", ocultación de sidebar/Explorer/Inspector, centrado del
texto, 3 anchos de lectura (`narrow` 60ch / `normal` 68ch / `wide` 80ch),
contador de palabras opcional. Persistencia en `localStorage`.

**Pendiente (Etapa 3+):** temporizador, ocultación del companion, configuración
de barra de herramientas desde Settings.

## 5.5. Guardado

Se contemplan tres modalidades:

| Modalidad | Funcionamiento |
|---|---|
| Manual | El usuario decide cuándo guardar. |
| Automático | Writecraft guarda los cambios automáticamente. |
| Híbrido | Guardado automático y posibilidad de guardar manualmente. |

La modalidad híbrida será la configuración inicial propuesta.

Valores preliminares:

- Guardado automático después de aproximadamente 1.500 ms sin cambios.
- Guardado de seguridad cada 30 segundos.
- Guardado al cambiar de documento.
- Guardado al cerrar la aplicación.
- Recuperación temporal activada.

Estos valores podrán modificarse desde Settings.

**Implementado (Etapa 2):**

- **Modalidad híbrida:** guardado manual (botón Save) + guardado de seguridad
  automático cada 30 s si hay cambios sin guardar.
- **Debounce de 1500 ms deshabilitado por decisión:** tras evaluar la
  experiencia, se optó por no guardar en cada pausa de escritura, sino solo
  con el timer de seguridad (30 s) y el guardado manual. Motivo: el debounce
  generaba escrituras excesivas y hacía el indicador de estado nervioso. El
  recovery (cada 30 s) sigue cubriendo el riesgo de pérdida por crash.
- **Recovery files** en `.writecraft/recovery/<doc_uuid>.md`, escritos cada
  30 s mientras hay cambios sin guardar. Se borran al guardar con éxito.
- **`beforeunload`** intenta guardar con `navigator.sendBeacon` (fallback:
  recovery files).
- **Escritura atómica** (temp + fsync + `os.replace`) ya existía desde Etapa 1
  en `backend/storage/filesystem.py`.

**Nota:** los toasts de gamification no interfieren con el guardado. El autosave sigue siendo cada 30s + manual.

## 5.6. Detección de cambios externos

Writecraft deberá detectar si un documento ha sido modificado fuera de la aplicación.

Por ejemplo, si el usuario abre un archivo Markdown con otro editor y modifica su contenido.

En ese caso, Writecraft ofrecerá:

- Recargar el documento externo.
- Mantener la versión local.
- Guardar una copia independiente.
- Comparar las versiones, cuando esta funcionalidad esté implementada.

Nunca deberá sobrescribir silenciosamente cambios externos.

## 5.7. Historial de versiones

El historial almacenará versiones importantes de los documentos.

Se crearán versiones en situaciones como:

- Cuando el usuario solicite un punto de guardado.
- Antes de restaurar una versión anterior.
- Al cerrar un documento si ha habido cambios relevantes.
- Antes de resolver determinados conflictos externos.

No se creará una versión nueva con cada guardado automático.

Las versiones serán independientes de los archivos temporales de recuperación.

**Implementado (Etapa 2):** storage de versiones en
`.writecraft/versions/<doc_uuid>/<timestamp>.md`. Endpoints para listar, crear
(manual o con contenido explícito), leer y restaurar. Restaurar crea una versión
del estado actual antes de aplicar la versión restaurada (reversible).
Sin límite de versiones en v1. La UI de historial de versiones (selector visual)
queda para Etapa 3+; en Etapa 2 está la API completa.

---

# 6. Writer's Toolkit

Writer's Toolkit reunirá herramientas especializadas para ayudar al usuario durante el proceso de escritura.

No sustituirá al editor: será un conjunto de herramientas complementarias.

## 6.1. Narrative Tools

Herramientas para desarrollar historias y narrativas.

- Character Manager: gestión de personajes.
- Relationship Manager: relaciones entre personajes.
- Relationship Map: representación visual de relaciones.
- Worldbuilding: desarrollo de mundos ficticios.
- Location Manager: gestión de localizaciones.
- Timeline: cronología de acontecimientos.
- Plot Manager: organización de tramas.
- Chapter Planner: planificación de capítulos.
- Story Structure: estructuras narrativas.

## 6.2. Poetry Tools

Herramientas específicas para poesía.

- Syllable Counter: contador de sílabas.
- Rhyme Finder: búsqueda de rimas.
- Meter Analyzer: análisis métrico.
- Rhyme Scheme: organización de esquemas de rima.
- Stanza Organizer: organización de estrofas.
- Poetry Vocabulary: vocabulario poético.

El análisis métrico del español deberá contemplar particularidades como:

- Sinalefa.
- Hiato.
- Acento de la última palabra del verso.
- Ajustes métricos.
- Diferencias entre sílabas gramaticales y métricas.

## 6.3. Language Tools

Herramientas de análisis lingüístico.

- Vocabulary Analyzer.
- Repetition Detector.
- Adverb Detector.
- Synonym Finder.
- Grammar Checker.
- Personal Dictionary.
- Análisis de diversidad léxica.
- Detector de muletillas y expresiones repetidas.

Se podrá estudiar la integración de herramientas externas como LanguageTool, pero será necesario evaluar sus condiciones de uso, privacidad, disponibilidad y posibles limitaciones.

El texto del usuario no deberá enviarse a servicios externos sin su conocimiento y autorización.

## 6.4. Creative Tools

Herramientas para estimular la creatividad.

- Writing Prompts.
- Random Generator.
- Idea Development.
- Snippet Manager.
- Writing Exercises.

Estas herramientas podrán ofrecer ejercicios, estímulos e ideas de partida sin generar textos completos mediante inteligencia artificial.

---

# 7. Idea Vault

Idea Vault será un espacio independiente para almacenar ideas sin necesidad de asociarlas inmediatamente a un proyecto.

Su objetivo es permitir capturar rápidamente cualquier pensamiento que pueda resultar útil más adelante.

## 7.1. Tipos de contenido

- Ideas.
- Frases.
- Metáforas.
- Títulos.
- Personajes.
- Tramas.
- Escenas.
- Reflexiones.
- Fragmentos de texto.
- Conceptos.

## 7.2. Información de cada elemento

Cada entrada podrá contener:

- Título.
- Contenido.
- Categoría.
- Etiquetas.
- Fecha de creación.
- Proyecto asociado, si existe.
- Estado.

Estados propuestos:

- Pending.
- Developed.
- Archived.

## 7.3. Integración con Projects

Las ideas podrán:

- Asociarse a un proyecto.
- Convertirse en documentos.
- Desarrollarse dentro de Writer's Toolkit.
- Archivarse.
- Recuperarse posteriormente.

La captura inicial deberá ser rápida y no exigirá completar todos los campos.

---

# 8. Progress

Progress permitirá consultar la evolución del usuario y analizar sus hábitos de escritura.

**Implementado (Etapa 3):**

- **Sesiones:** start/end/heartbeat con pausa por inactividad (5 min por defecto).
  `words_before`, `words_after`, `net_words`, `active_seconds` por sesión.
- **`activity_daily`:** agregación al cerrar sesión (palabras netas, segundos
  activos, número de sesiones).
- **Rachas:** actual y mejor, calculadas desde `activity_daily` (días consecutivos
  con al menos una sesión cerrada con `net_words > 0`). La racha actual sigue
  "viva" si ayer hubo actividad.
- **Récords:** palabras en un día, palabras en una sesión, mejor racha.
- **API:** `GET /api/stats/overview`, `/weekly`, `/recent-documents`, `/today`.

**Implementado (Etapa 4):**

- Vista `Progress` (`#/progress`) con 13 cards de estadísticas y 3 gráficas SVG (semanal, mensual, anual).
- Backend ampliado con promedios (diario, por sesión, duración), récord semanal, historial mensual (12 meses).
- API: `GET /api/stats/overview` (ampliado), `GET /api/stats/monthly`.

## 8.1. Estadísticas generales

- Total de palabras escritas.
- Palabras escritas diariamente.
- Caracteres.
- Número de documentos.
- Tiempo acumulado de escritura.
- Promedio de palabras por sesión.
- Promedio diario.
- Días activos.

## 8.2. Rachas y récords

- Racha actual.
- Mejor racha.
- Récord de palabras en un día.
- Récord de palabras en una sesión.
- Récord semanal.
- Días consecutivos escribiendo.

## 8.3. Historial de actividad

Se almacenará información de las sesiones:

- Fecha.
- Hora de inicio.
- Hora de finalización.
- Duración activa.
- Proyecto.
- Documento.
- Palabras antes de la sesión.
- Palabras después de la sesión.
- Diferencia neta de palabras.

Se podrán consultar gráficas semanales, mensuales y anuales.

## 8.4. Criterios de medición

Es importante distinguir entre:

- Palabras que contiene actualmente un documento.
- Palabras añadidas durante una sesión.
- Palabras eliminadas durante una sesión.
- Producción neta.
- Producción histórica acumulada.

Abrir un documento no debe contabilizar todas sus palabras como producción nueva.

Las sesiones deberán registrar la actividad real de escritura, no simplemente el número de palabras que contiene el documento.

También se contempla pausar el tiempo activo después de un periodo configurable de inactividad.

**Implementado (Etapa 3):** se distinguen `words_before`, `words_after` y
`net_words` por sesión. La distinción entre palabras **añadidas** y **eliminadas**
(no solo netas) requiere diff entre el contenido inicial y final de la sesión;
queda para Etapa 4+.

El tiempo activo se acumula por heartbeats, con un tope de 5 min por intervalo
para evitar inflar sesiones con largos periodos de inactividad.

---

# 9. Companion

El companion será uno de los elementos distintivos de Writecraft.

Combinará tres conceptos:

1. Mascota virtual.
2. Personaje con su propio diario y progresión.
3. Compañero que propone retos y actividades.

Su función será acompañar al usuario y hacer que la experiencia de escritura resulte más atractiva.

## 9.1. Características principales

- Nombre personalizable.
- Personalidad.
- Expresiones.
- Animaciones.
- Reacciones a la actividad.
- Estados de ánimo simulados.
- Mensajes contextuales.
- Retos y actividades.
- Elementos desbloqueables.

## 9.2. Parallel Writing

El companion tendrá una función llamada provisionalmente **Parallel Writing**.

Mientras el usuario escribe, el companion podrá aparentar que también está trabajando en su propio diario, cuaderno o proyecto ficticio.

Podrá mostrar:

- Fragmentos de su diario.
- Pequeñas historias.
- Reflexiones.
- Progresos ficticios.
- Mensajes relacionados con la actividad.

Este contenido estará previamente preparado y organizado. No dependerá de generación automática mediante IA.

## 9.3. Progresión

El usuario podrá desbloquear elementos para personalizar al companion:

- Accesorios.
- Animaciones.
- Expresiones.
- Elementos decorativos.
- Espacios de escritorio.
- Pequeñas historias.

## 9.4. Configuración

El companion podrá desactivarse o configurarse de diferentes maneras.

Opciones propuestas:

- Mostrar u ocultar el companion.
- Activar o desactivar animaciones.
- Activar o desactivar mensajes.
- Activar o desactivar Parallel Writing.
- Permitir o impedir su aparición en el modo de concentración.

El companion nunca será obligatorio para utilizar Writecraft.

Tampoco deberá castigar al usuario por dejar de escribir o romper una racha.

---

# 10. Gamification

La gamificación será un subsistema independiente y configurable.

Su propósito será incentivar la constancia y reconocer el progreso, sin convertir la escritura en una obligación.

**Implementado (Etapa 4):**

- Migración `002_gamification.sql` con 7 tablas.
- Ink Points: ledger, ganancias, gastos, re-roll de retos, recuperación de racha.
- Achievements: catálogo JSON (20 logros), motor de evaluación, UI en `#/achievements`.
- Challenges: catálogo JSON (15 diarios + 10 semanales), rotación, evaluación, re-roll, historial en `#/challenges`.
- Goals: globales (daily/weekly) configurables desde Settings; por proyecto (`word_goal` + `deadline`).
- Notificaciones in-app: endpoints + toasts + panel con badge.
- Settings: tab de Gamification con 9 toggles + goals configurables.
- Danger Zone: reset gamification (mantiene proyectos) y factory reset (borra todo), con doble confirmación.
- Todo el subsistema es configurable: si `enabled = '0'`, no interfiere con la escritura.

## 10.1. Componentes

- Streaks.
- Daily Goals.
- Weekly Goals.
- Achievements.
- Levels.
- Challenges.
- Rewards.
- Notifications.
- Companion Progression.

Cada componente podrá activarse o desactivarse según las preferencias del usuario.

## 10.2. Sistema de recompensas

Se ha propuesto una moneda interna llamada provisionalmente **Ink Points (IP)**.

Podrá obtenerse mediante:

- Completar objetivos.
- Cumplir retos.
- Desbloquear logros.
- Mantener hábitos de escritura.
- Terminar proyectos.
- Completar ejercicios.

Los puntos podrán utilizarse para desbloquear elementos cosméticos del companion.

No se recompensará exclusivamente el volumen de palabras. La constancia, la finalización de proyectos y otras actividades también deberán tener valor.

---

# 11. Settings

Settings reunirá las opciones de configuración de la aplicación.

## 11.1. Appearance

- Tema claro.
- Tema oscuro.
- Tema del sistema.
- Color de acento.
- Personalización de fondos.
- Personalización de superficies.
- Personalización de bordes.
- Personalización de texto.
- Tipografía.
- Tamaño del texto.

## 11.2. Editor

- Configuración del guardado.
- Intervalo de guardado.
- Ancho de lectura.
- Preferencias de formato.
- Configuración del modo de concentración.
- Comportamiento de los paneles.

## 11.3. Storage

- Ubicación principal de los proyectos.
- Gestión de copias de seguridad.
- Recuperación de documentos.
- Preferencias de almacenamiento.

## 11.4. Companion

- Visibilidad.
- Animaciones.
- Mensajes.
- Parallel Writing.
- Presencia en el modo de concentración.

## 11.5. Gamification

- Activar o desactivar rachas.
- Configurar objetivos.
- Activar o desactivar notificaciones.
- Activar o desactivar logros.
- Configurar recompensas.

---

# 12. Diseño visual

La identidad visual inicial seguirá una estética denominada **Warm Minimalism**.

Se busca una interfaz limpia, cálida, elegante y funcional.

**Ampliado (Etapa 4):** sistema de acentos (olive, terracotta, slate, plum, mustard) combinables con los temas. Se aplican vía `data-accent` en `<html>` y `color-mix` para adaptar `--accent-subtle` al fondo. Settings → Appearance permite cambiarlos en vivo.

## 12.1. Paleta inicial propuesta

| Elemento | Color |
|---|---|
| Background | `#F5F2EB` |
| Surface | `#FFFFFF` |
| Secondary | `#E9E6DF` |
| Text | `#292722` |
| Muted | `#77736B` |
| Border | `#DDD9D0` |

Estos colores son una propuesta inicial y podrán modificarse durante el desarrollo.

## 12.2. Temas

Se contemplan varios temas iniciales:

- Paper.
- Midnight.
- Ivory.
- Sage.

El usuario podrá crear y personalizar sus propios temas.

## 12.3. Principios de interfaz

- Minimalismo.
- Jerarquía visual clara.
- Espaciado equilibrado.
- Animaciones sutiles.
- Paneles configurables.
- Pocos elementos innecesarios.
- Prioridad al área de escritura.
- Consistencia entre módulos.

## 12.4. Implementación (Etapa 0)

El design system está implementado en:
- `docs/design/design-system.md` — decisiones, contraste WCAG AA validado.
- `frontend/css/tokens.css` — tokens primitivos, semánticos y 4 temas.
- `frontend/css/base.css`, `frontend/css/components.css`.
- `frontend/index.html` — demo viva con selector de temas.

Decisiones concretas:
- Tipografía: **Literata** (editor, lectura larga) + **Inter** (UI).
- Iconografía: **Lucide** (trazo lineal, SVG inline).
- Acento: verde oliva `#6B7F5E` (énfasis) / `#556B4A` (botón primario AA).
- Muted: `#6B675F` (ajustado para WCAG AA sobre `#F5F2EB`).

---

# 13. Sistema de almacenamiento

Writecraft será una aplicación local-first.

Los documentos serán archivos reales y no dependerán de una base de datos para poder abrirse o editarse.

Se utilizará una arquitectura de cuatro capas.

> **Implementación (Etapa 1):** el esquema SQLite concreto está en
> `backend/database/migrations/001_init.sql`. Tablas: `schema_migrations`,
> `projects`, `documents`, `writing_sessions`, `activity_daily`, `trash`,
> `app_meta`. El runner con migraciones numeradas está en
> `backend/database/migrations.py`. El indexador filesystem → SQLite en
> `backend/services/indexing.py`.

## 13.1. Markdown

Los documentos se almacenarán como archivos `.md`.

Será el formato principal del contenido escrito.

Ventajas:

- Portabilidad.
- Compatibilidad con otros editores.
- Fácil lectura.
- Fácil recuperación.
- Independencia de Writecraft.

## 13.2. JSON Sidecar

Cada documento tendrá un archivo JSON asociado que almacenará sus metadatos.

Ejemplo:

```text
Chapter_01.md
Chapter_01.md.writecraft.json
```

Contenido de ejemplo:

```json
{
  "schema_version": 1,
  "id": "document-uuid",
  "type": "document",
  "title": "Chapter 01",
  "created_at": "...",
  "updated_at": "...",
  "format": "markdown",
  "tags": [],
  "properties": {}
}
```

El identificador UUID permitirá reconocer el documento incluso si cambia de nombre o ubicación.

## 13.3. SQLite

SQLite almacenará información estructurada de la aplicación.

No se utilizará para almacenar el contenido principal de los documentos.

Su función será mantener:

- Índice de proyectos.
- Índice de documentos.
- Sesiones de escritura.
- Actividad.
- Estadísticas.
- Progreso.
- Gamificación.
- Información de la papelera.

La base de datos será reconstruible a partir de los archivos y manifiestos cuando sea necesario.

## 13.4. Sistema de archivos

El sistema de archivos almacenará:

- Proyectos.
- Documentos.
- Metadatos.
- Versiones.
- Recuperaciones temporales.
- Papelera.
- Copias de seguridad.

## 13.5. Jerarquía de autoridad

| Información | Fuente principal |
|---|---|
| Contenido de documentos | Markdown |
| Metadatos de documentos | JSON Sidecar |
| Identidad y configuración de proyectos | `project.json` |
| Índice y estadísticas estructuradas | SQLite |
| Historial de versiones | Archivos de versiones |
| Preferencias generales | `settings.json` |

SQLite funcionará como índice y registro estructurado, no como única fuente de información.

---

# 14. Organización de archivos

La estructura de almacenamiento propuesta para un proyecto será:

```text
projects/
└── project-uuid/
    ├── project.json
    │
    ├── Documents/
    │   ├── Chapter_01.md
    │   ├── Chapter_01.md.writecraft.json
    │   ├── Chapter_02.md
    │   └── Chapter_02.md.writecraft.json
    │
    ├── Notes/
    ├── Characters/
    ├── Settings/
    ├── Timeline/
    ├── Resources/
    │
    └── .writecraft/
        ├── versions/
        ├── trash/
        └── recovery/
```

La estructura podrá adaptarse a cada tipo de proyecto.

## 14.1. Project Manifest

Cada proyecto tendrá un archivo `project.json`.

Ejemplo:

```json
{
  "schema_version": 1,
  "id": "project-uuid",
  "name": "My Novel",
  "type": "narrative",
  "template": "three_act_novel",
  "description": "...",
  "objective": "...",
  "status": "active",
  "created_at": "...",
  "updated_at": "...",
  "settings": {
    "word_goal": 1000
  }
}
```

El manifiesto almacenará la identidad y configuración principal del proyecto.

La lista de documentos no se mantendrá necesariamente en el manifiesto: se descubrirá mediante el escaneo de los archivos del proyecto.

> **Implementación (Etapa 1):** el modelo Pydantic `ProjectManifest` está en
> `backend/storage/project_manifest.py`, con `extra="forbid"` y validación de
> `type`/`status` contra sets conocidos. La creación y descubrimiento en
> `backend/core/projects/project.py`.

## 14.2. Directorio de la aplicación

Ubicación inicial propuesta para Linux:

```text
~/.local/share/writecraft/
├── application/
│   ├── writecraft.db
│   ├── settings.json
│   └── companion/
│
├── projects/
├── templates/
├── backups/
└── cache/
```

El usuario podrá cambiar la ubicación de sus proyectos desde Settings.

---

# 15. Arquitectura técnica

La arquitectura propuesta separa la interfaz, la lógica de negocio, el almacenamiento y la base de datos.

## 15.1. Tecnologías

| Tecnología | Función |
|---|---|
| Python 3 | Backend y lógica principal. |
| FastAPI | API local. |
| SQLite | Base de datos estructurada. |
| HTML | Estructura de la interfaz. |
| CSS | Diseño visual. |
| JavaScript | Interactividad del frontend. |
| Tiptap / ProseMirror | Editor visual enriquecido. |
| Markdown | Formato persistente de los documentos. |
| JSON | Metadatos y configuración. |
| Filesystem | Almacenamiento físico. |

> **Versiones confirmadas (Etapa 1, 2026-12):**
> - Python 3.13.18 (gestionado con `uv`, aislado del sistema)
> - FastAPI 0.165, uvicorn 0.55, Pydantic 2.14
> - SQLite (vía `sqlite3` stdlib) con WAL, foreign_keys ON
> - Tiptap 3.35.1 (spike; se integra en Etapa 2)
> - Frontend: HTML + CSS + JS nativo (sin bundler en Etapa 1)

## 15.2. Estructura de código propuesta

```text
Writecraft/
│
├── main.py
│
├── backend/
│   ├── api/
│   │   ├── routes/
│   │   └── dependencies.py
│   │
│   ├── core/
│   │   ├── projects/
│   │   ├── documents/
│   │   ├── editor/
│   │   ├── writing/
│   │   ├── progress/
│   │   ├── gamification/
│   │   ├── companion/
│   │   └── toolkit/
│   │
│   ├── database/
│   │   ├── connection.py
│   │   ├── migrations/
│   │   └── repositories/
│   │
│   ├── storage/
│   │   ├── filesystem.py
│   │   ├── markdown.py
│   │   ├── json_storage.py
│   │   ├── sidecar.py
│   │   ├── project_manifest.py
│   │   └── version_storage.py
│   │
│   └── services/
│       ├── recovery.py
│       ├── indexing.py
│       └── integrity.py
│
├── frontend/
│   ├── index.html
│   │
│   ├── css/
│   │
│   ├── js/
│   │   ├── api/
│   │   ├── components/
│   │   ├── modules/
│   │   └── editor/
│   │
│   └── assets/
│
├── templates/
├── tests/
├── requirements.txt
└── README.md
```

Esta es una estructura conceptual inicial. No significa que todos los archivos y directorios deban crearse desde el principio.

---

# 16. Decisiones técnicas importantes

## 16.1. Editor visual y Markdown

La propuesta es utilizar Tiptap/ProseMirror como editor visual y Markdown como formato persistente.

El modelo interno de edición podrá utilizar ProseMirror JSON, mientras que los archivos del usuario seguirán siendo Markdown.

No se desarrollará un parser Markdown propio desde cero.

**Advertencia técnica:** la integración oficial `@tiptap/markdown` ofrece conversión entre Markdown y el modelo de Tiptap, pero su documentación la ha identificado como Beta y señala limitaciones en determinados formatos. Antes de adoptarla definitivamente será necesario construir un prototipo y comprobar la conversión de ida y vuelta (*round-trip*) con todos los formatos que Writecraft pretenda soportar.

**Veredicto del spike (Etapa 0):** `@tiptap/markdown@3.35.1` es **viable sin
reservas** como capa de conversión para los formatos v1 de §5.2. Round-trip
fiel para los 10 formatos; variantes no canónicas normalizan a Markdown
canónico sin pérdida semántica; escapes preservados; input inválido se maneja
sin corromper. La advertencia anterior sobre "Beta con limitaciones" queda
obsoleta para esta versión.

Condición operativa para Etapa 2: Writecraft debe normalizar a Markdown
canónico al guardar (colapsar `\n\n` final, unificar `*`/`-`).

Detalle completo: `docs/spikes/tiptap-markdown-roundtrip.md`.

**Serializer y loader custom (Etapa 2):** `@tiptap/markdown@3.35.1` no expone
hooks estables para serializadores por nodo, y Markdown no tiene sintaxis para
la alineación. Para soportar alineación persistente se implementaron:

- `frontend/src/editor/serializer.js`: serializador propio que recorre el
  ProseMirror JSON y emite Markdown canónico. Los bloques alineados (≠ izquierda)
  se emiten como HTML inline (`<p align="center">…</p>`, `<h1 align="right">…</h1>`).
  Cubre los 10 formatos de §5.2 + alineación.
- `frontend/src/editor/loader.js`: al cargar, detecta los bloques HTML alineados,
  los sustituye por placeholders Unicode (U+E000), deja que Tiptap parsee el
  Markdown normal, y luego recorre el JSON para quitar los placeholders y aplicar
  `attrs.textAlign` al nodo correspondiente.

**Limitaciones conocidas:** el loader no maneja alineación dentro de listas,
blockquotes o tablas (solo párrafos y headings top-level). El serializer no cubre
subrayado, tablas ni imágenes (fuera de §5.2 v1). Ampliar cuando se añadan esos
formatos.

## 16.2. Integridad de los documentos

El contenido Markdown tendrá prioridad sobre el índice SQLite.

El guardado deberá utilizar escritura temporal y sustitución atómica del archivo cuando sea posible.

Como el sistema de archivos y SQLite no comparten una misma transacción, se necesitarán mecanismos de recuperación y reconciliación.

## 16.3. Detección de modificaciones

Se propone utilizar:

- File watcher.
- Hash SHA-256.
- Comprobación al abrir documentos.
- Comprobación al recuperar el foco de la aplicación.

Antes de guardar se comprobará que el archivo no haya cambiado externamente. Si ha cambiado, se producirá un conflicto que deberá resolverse sin sobrescribir datos silenciosamente.

## 16.4. Migraciones

La base de datos utilizará migraciones SQL numeradas.

Las modificaciones del esquema deberán ser controladas y no implicarán borrar o reiniciar la base de datos existente.

## 16.5. Recuperación e indexación

Writecraft deberá poder reconstruir su índice SQLite a partir de los manifiestos, sidecars y documentos disponibles.

Durante el proceso deberá detectar:

- Documentos sin sidecar.
- Sidecars sin documento.
- Identificadores duplicados.
- Proyectos ausentes.
- Archivos modificados externamente.
- Inconsistencias entre SQLite y el sistema de archivos.

No se crearán identidades nuevas ni se eliminarán archivos silenciosamente durante una reconstrucción.

---

# 17. Roadmap de desarrollo

El desarrollo se dividirá en etapas para evitar construir demasiadas funcionalidades simultáneamente.

| Etapa | Contenido | Estado |
|---|---|
| 0 | Diseño visual, especificaciones y estructura técnica. | ✅ Completado
| 1 | Backend, almacenamiento y gestión de proyectos. | ✅ Completado
| 2 | Editor enriquecido, guardado y recuperación. | ✅ Completado
| 3 | Dashboard y sesiones de escritura. | ✅ Pendiente
| 4 | Estadísticas y gamificación. | ⏳ Pendiente
| 5 | Companion. | 🚫 Por empezar
| 6 | Writer's Toolkit. | 🚫 Por empezar
| 7 | Timeline, personajes y worldbuilding. | 🚫 Por empezar
| 8 | Exportaciones e integraciones. | 🚫 Por empezar
| 9 | Pruebas, optimización y versión estable. | 🚫 Por empezar

Cada etapa deberá tener sus funcionalidades implementadas y probadas antes de avanzar de forma significativa hacia la siguiente.

---

# 18. Criterios de desarrollo

Durante el desarrollo de Writecraft se seguirán estas reglas:

1. No implementar funcionalidades sin haber definido previamente su comportamiento.
2. No modificar código existente sin inspeccionar primero su estructura y funcionamiento.
3. Evitar reescrituras innecesarias.
4. Mantener los módulos independientes y con responsabilidades claras.
5. No introducir dependencias sin justificar su utilidad.
6. No almacenar el contenido principal de los documentos exclusivamente en SQLite.
7. No sobrescribir archivos externos sin advertir al usuario.
8. No eliminar datos sin confirmación explícita.
9. Mantener el funcionamiento local de las características esenciales.
10. No incorporar inteligencia artificial.
11. Probar las operaciones de almacenamiento, recuperación y migración.
12. Priorizar la integridad de los documentos sobre la comodidad de la interfaz.

---

# 19. Aspectos pendientes de definir

Las siguientes cuestiones todavía necesitan investigación, prototipos o decisiones definitivas.

## Editor
- Soporte definitivo para subrayado.
- Tablas e imágenes.
- Comportamiento de formatos avanzados.
- Historial de versiones: UI visual (selector, diff). La API está lista (Etapa 2).
- File watcher del servidor (pospuesto a Etapa 8+; la detección de cambios externos por hash ya está implementada).
- Picker de tamaño de letra con desplegable de presets (actualmente input numérico libre).
- Renombrar, borrar y mover documentos desde la UI del Explorer (la API existe; falta la UI).
- Renombrar y borrar carpetas desde la UI.

**Resuelto:**
- Tiptap ↔ Markdown: veredicto del spike y serializer/loader custom (ver §16.1).
- Alineación (izquierda/centro/derecha/justificado): persistente vía HTML inline en Markdown (ver §5.2 y §16.1).
- Tamaño de letra: persistente vía `<span style="font-size: Xpt">` (Etapa 3).
- Exportación: `.md`, `.html` (Google Docs), `.docx`, `.zip` con `.md` + `.html` + `.pdf` (Etapa 2).
- Crear proyecto, documento y carpeta desde la UI (Etapa 4).

## Almacenamiento
- Política de recuperación ante cierres inesperados: estrategia definida (ADR-001); implementación de backups automáticos en Etapa 5+.
- Gestión de conflictos complejos: resuelto el caso base (hash + modal bloqueante); comparación side-by-side en Etapa 5+.
- Comportamiento al mover proyectos entre dispositivos: rutas portables implementadas; falta probar el flujo completo.

**Resuelto:**
- Estrategia de copias de seguridad: ver `docs/decisions/ADR-001-backup-and-recovery.md`.
- Indexación de documentos: ahora se indexa todo el proyecto excepto `.writecraft/`, no solo `Documents/` y `Notes/` (Etapa 4).
- Creación de carpetas dentro de un proyecto: endpoint `POST /api/projects/{uuid}/folders` + UI (Etapa 4).

## Interfaz
- Diseño final de cada módulo.
- Iconografía completa (inventario por módulo).
- Animaciones.
- Diseño responsive de los paneles.

**Resuelto:**
- Tipografía definitiva: Literata (editor) + Inter (UI). Ver `docs/design/design-system.md`.
- Vista Progress: 13 cards + 3 gráficas SVG (semanal, mensual, anual) (Etapa 4).
- Sistema de acentos: 5 acentos (olive, terracotta, slate, plum, mustard) combinables con los temas, aplicados en vivo (Etapa 4).
- Temas: Paper, Ivory, Sage, Midnight (+ los que se añadan). Persistencia en `localStorage` (Etapa 4).
- Panel de Achievements: `#/achievements` con catálogo agrupado por categoría y progreso (Etapa 4).
- Panel de Challenges: `#/challenges` con retos activos, progreso, re-roll e historial (Etapa 4).
- Notificaciones in-app: endpoints, toasts y badge (Etapa 4).
- Settings UI: 5 tabs (Appearance, Editor, Storage, Gamification, Danger Zone) (Etapa 4).
- Danger Zone: reset gamification y factory reset con doble confirmación (Etapa 4).

## Writer's Toolkit
- Herramientas que entrarán en la primera versión.
- Disponibilidad de diccionarios locales.
- Integraciones externas.
- Precisión del análisis lingüístico y métrico.

## Companion
- Personalidad y diseño visual.
- Sistema de progresión.
- Cantidad de contenido narrativo.
- Sistema de desbloqueos.
- Parallel Writing: contenido narrativo predefinido (sin IA).
- Integración con Ink Points para desbloquear cosméticos.

## Gamification
- Notificaciones desktop (off por defecto en Settings; requiere permiso del navegador).
- Temas personalizados por el usuario (color pickers + persistencia de tokens).
- Recuperación de racha: implementación actual simplificada (inserta actividad en "ayer"); refinar para el día exacto roto.
- Panel completo de notificaciones (historial con marcar leídas individualmente; ahora solo badge + toasts).
- Comparación side-by-side de conflictos.
- Sistema de niveles (levels) más allá de los logros.
- Más logros y retos en el catálogo (actualmente 20 logros + 25 retos).
- Recompensas cosméticas (accesorios del companion, temas desbloqueables).

**Resuelto:**
- Nombre de la moneda: **Ink Points (IP)**.
- Sistema de logros: catálogo JSON + motor de evaluación (Etapa 4).
- Sistema de retos: catálogo JSON + rotación + evaluación + re-roll (Etapa 4).
- Reglas de recompensas: +10 objetivo diario, +50 semanal, +30/+150 retos, +200 logros, racha `+2×días` (máx 200), primera sesión del día +3, proyecto completado escalonado 50/100/250/500/1000 (Etapa 4).
- Configuración de objetivos: daily/weekly words configurables desde Settings (Etapa 4).
- Ink Points como moneda para re-roll de retos y recuperación de racha (Etapa 4).
- Reset gamification y factory reset (Etapa 4).

## Distribución
- Sistema de empaquetado.
- Instalación y actualizaciones.
- Firma y distribución de versiones.

**Parcialmente resuelto:**
- Soporte Windows/macOS/Linux: rutas portables ya implementadas en
  `backend/storage/paths.py` (resolución por SO, sanitización Windows-first,
  colisiones case-insensitive). Falta empaquetado e instalador.
- README con instrucciones de instalación para Linux (Ubuntu/Debian/Parrot) y Windows (WSL2 + nativo). Falta validar en máquinas limpias.

# 20. Objetivo final

Writecraft aspira a convertirse en un entorno de escritura completo, flexible y personal.

Una aplicación en la que el usuario pueda:

- Crear y desarrollar proyectos.
- Escribir en un editor cómodo y completo.
- Organizar sus ideas.
- Planificar historias y textos.
- Analizar su escritura.
- Consultar su progreso.
- Mantener hábitos de escritura.
- Personalizar su espacio de trabajo.
- Disfrutar de un companion que acompañe su actividad.

Todo ello manteniendo una idea fundamental:

**Writecraft debe ayudar al usuario a escribir mejor y con mayor constancia, no hacer que pase más tiempo administrando la aplicación que escribiendo.**

---

*Documento de referencia general del proyecto Writecraft. Las funcionalidades y tecnologías descritas representan el estado actual de la planificación; las propuestas y aspectos pendientes no deben considerarse decisiones definitivas hasta su validación.*
