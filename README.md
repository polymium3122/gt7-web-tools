# GT7 Shuffle Race Settings

Static, text-only lobby settings companion. Built with TypeScript and Vite, without a UI framework or runtime service.

## Development

Requires Node 22.12+ and npm.

```powershell
npm ci
npm run dev
```

Open the Local URL printed by Vite. Check types with `npm run check`, run domain checks with `npm test`, and produce the static `dist/` build with `npm run build`. `npm run preview` serves that build. Dependencies are pinned in the lockfile; no global tool installation is needed.

## Current milestone

Basic Settings is editable: native car-type, PP-range, and allocation selections; a synchronized Base PP slider and numeric input; step buttons; inline validation; and a confirmed reset. Invalid numeric drafts stay visible without silently changing the saved in-memory value. Moving the slider repairs an invalid draft. Reset cancellation/Escape preserves edits. Reloading starts from defaults; URL sharing is the next increment, followed by Theme, Advanced, and verification. The creation method stays fixed to Basic until those modes are implemented. No disabled or nonfunctional share buttons are presented.

Manufacturer IDs and labels originate from `../tools/data/initial-snapshot/manufacturers.json`; provenance is in `src/domain/manufacturers.ts`. In-game roster equivalence remains pending. Gr.N/Gr.X are not game options. Car imagery and brand presentation are excluded; the future Manufacturer filter is textual. Track settings and the car-list replacement remain deferred.

The upper-year slider domain is deliberately unresolved; verify the duplicated 2034 endpoint in the supplied requirements before implementing it. Other planning notes live in `../documents/`.

## Structure

- `src/domain/`: catalogs, types, and independent default drafts.
- `src/main.ts`, `src/styles.css`: page shell and styles.
- `tests/`: meaningful state-isolation and catalog/domain checks.

All generated assets use a relative base path for static hosting beneath a subdirectory. Publication and hosting configuration are deferred. No settings are transmitted to a service.
