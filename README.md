uv python install 3.13

# Writecraft

Local-first writing environment for organizing, drafting and tracking creative projects.

## Development

Requirements: Python 3.13.x, [uv](https://docs.astral.sh/uv/).

```bash
uv sync
uv run uvicorn main:app --reload
```

Then open http://127.0.0.1:8000/.

    Health check: http://127.0.0.1:8000/api/health

    API docs: http://127.0.0.1:8000/docs

Project status

Etapa 0 — design, specs and technical structure. See PROJECT.md.
text


---

## Después de crear los archivos

Ejecuta, dentro de `~/Escritorio/Writecraft/`:

```bash
# 1. Crear .venv con Python 3.13 y resolver dependencias
uv sync

# 2. Verificar Python del entorno
uv run python --version
# → Python 3.13.18

# 3. Verificar imports
uv run python -c "import fastapi, uvicorn, pytest, httpx; print('imports ok')"

# 4. Arrancar el servidor
uv run uvicorn main:app --reload

En otra terminal (o pestaña) del navegador:

    http://127.0.0.1:8000/ → debe mostrar el placeholder.

    http://127.0.0.1:8000/api/health → {"status":"ok","app":"writecraft"}.

Con eso validamos la tarea de entorno y podemos ir a git init + primer commit, y de ahí a la Fase A (spike Tiptap ↔ Markdown).

Pégame la salida de uv sync y de las verificaciones. Si algo falla (por ejemplo, requires-python se queja, o el import de httpx no va), lo ajustamos antes de seguir.