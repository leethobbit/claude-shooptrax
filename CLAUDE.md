# Shooptrax — Claude Instructions

## Versioning

This project uses **Semantic Versioning** ([semver.org](https://semver.org)): `MAJOR.MINOR.PATCH`

| Increment | When |
|-----------|------|
| `MAJOR` | Breaking changes to the API contract or sync protocol (e.g. incompatible schema changes, removed endpoints) |
| `MINOR` | New features that are backwards-compatible (e.g. new endpoints, new screens, new optional fields) |
| `PATCH` | Bug fixes, style tweaks, dependency updates, refactors with no behaviour change |

Version is tracked in **three places** — keep them in sync:
- `package.json` (root) — `version`
- `apps/web/package.json` — `version`
- `apps/server/package.json` — `version`

When bumping a version, update all three files in the same commit.

## Git Commit Rules

### Format
Use the **Conventional Commits** spec:

```
<type>(<scope>): <short summary>

[optional body]

[optional footer]
```

**Types:**
- `feat` — new feature (`MINOR` bump)
- `fix` — bug fix (`PATCH` bump)
- `chore` — maintenance, dependency updates, build changes (`PATCH`)
- `refactor` — code restructuring with no behaviour change (`PATCH`)
- `style` — CSS/UI-only changes (`PATCH`)
- `docs` — documentation only
- `test` — adding or updating tests

**Scopes** (optional but encouraged):
- `server`, `web`, `shared`, `docker`

**Examples:**
```
feat(web): add game search to collection screen
fix(server): return 204 on collection DELETE
chore(deps): update vite to 6.4
feat(server)!: change sync payload format [BREAKING]
```

Breaking changes: append `!` after the type/scope, and add `BREAKING CHANGE:` in the footer.

### Rules
- **Never commit directly to `main`** without reviewing the diff — this is a personal project but keep history clean
- **One logical change per commit** — don't bundle unrelated changes
- **Never use `--no-verify`** — if a hook fails, fix the root cause
- **Never amend published commits** — create a new commit instead
- **Do not auto-commit** — only commit when explicitly asked

### Do Not Commit
- `.env` files or any file containing `API_KEY`, secrets, or credentials
- `apps/server/public/` build output (generated at deploy time)
- `apps/web/dist/` build output
- `data/*.db` SQLite database files

## Running the App

All dev and production deployment is Docker-based.

### Development
```bash
pnpm docker:dev
# → Fastify (tsx --watch) on :3000
# → Vite HMR dev server on :5173
# Open http://localhost:5173
```

Mounts only source directories (`src/`, `index.html`, `vite.config.ts`) — `node_modules` stays in the container. Code changes hot-reload automatically.

### Production
```bash
pnpm docker:prod
# → Single container: Fastify serves the built PWA + API on :3000
# Open http://localhost:3000 (or your NAS address)
```

### Underlying commands
```bash
docker compose -f docker-compose.dev.yml up --build   # dev
docker compose up --build                              # prod
```

## Project-Specific Notes

- `@shooptrax/shared` is aliased to its TypeScript source in `vite.config.ts` to avoid CJS resolution issues in Vite
- `node:sqlite` requires `--experimental-sqlite` flag (included in Dockerfile CMD and dev script)
- The PWA build output (`apps/web/dist/`) is copied to `apps/server/public/` during the production Docker build only — never committed
- `VITE_SERVER_PROXY` env var controls the Vite proxy target: `http://server:3000` in Docker, `http://localhost:3000` locally
