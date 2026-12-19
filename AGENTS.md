# Repository guide for coding agents

Read [docs/project-context.md](docs/project-context.md) before changing settings, sharing, storage, catalogs, or presets. Keep README.md short and oriented toward users and contributors; maintain detailed implementation context in docs/.

## Project shape

- Static TypeScript/Vite application with five HTML entry points; no framework or backend.
- src/main.ts is the settings editor; src/home.ts, src/car-list.ts, src/presets.ts, and src/saved.ts implement the other pages.
- src/domain/ contains settings metadata and local catalogs; src/ui/ contains dialogs and editor helpers.
- src/sharing/ owns versioned snapshots and readable exports; src/storage/ owns named browser saves.
- src/data/presets/ contains the checked-in Markdown presets. The repository must build without sibling project folders.

## Preserve these contracts

- Keep static hosting and project-subdirectory URLs working. Vite uses a relative base and real HTML entry points.
- Compressed #settings=v1.… is the only supported settings-link format. Earlier URI-encoded JSON links were deliberately retired before public release; do not restore their readers or migrations. Preserve stable catalog IDs, compressed-v1 links, and the frozen bitset mapping. Future catalog membership or format changes require an explicit revision and compatibility handling.
- Preserve localStorage records and project-path isolation. Never silently clear corrupt/unsupported data or replace rejected links with apparently loaded defaults.
- Keep presets read-only, personal copies independent, and saving explicit. Share links must not depend on local configuration IDs.
- Preserve intentional in-game metadata quirks, especially the duplicate upper-year 2034 choice. Do not infer missing car metadata or shuffle allocation behavior.
- Render user-controlled names and URL values through textContent/control values. Keep validation, modal cancellation, keyboard access, and narrow-screen layouts intact.

## Workflow

- Use the repository's existing Git identity and SSH host alias; do not substitute a global account.
- Run npm run check for TypeScript changes, npm test for relevant domain/codec/storage/importer changes, and npm run build before delivering application changes. npm run build includes type checking.
- For visual or interaction changes, verify the affected flow and relevant responsive layouts. Documentation-only changes need link and content checks, not application tests.
- Update docs/project-context.md when behavior or compatibility contracts change. Keep historical verification notes distinct from current requirements.
