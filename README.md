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