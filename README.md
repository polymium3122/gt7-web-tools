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

Basic Settings and Select from Theme are editable and shareable: native selections, synchronized Base PP slider/input, validation, and confirmed reset. Copy Share Link creates a snapshot and updates the address without navigation. Opening the link restores the same active settings; later edits are marked as outside the current link. Invalid PP blocks copying. A selectable link is offered when clipboard access is unavailable. Reset clears the settings fragment; cancellation/Escape preserves edits. Switching methods preserves both drafts, including an invalid typed Basic PP value; car allocation is shared. Only the active mode blocks copying on validation errors. Confirmed reset restores the active mode and allocation, preserving the inactive draft. Advanced follows next.

## Settings URLs

Serve `dist/` using HTTP/HTTPS (for example GitHub Pages or `npm run preview`), not `file://`. Links use `#settings=<URI-encoded JSON>` and preserve the host's project base path. The snapshot records version 1, application catalog `gt7-2026-12-14`, section, method, allocation, and every effective value for the active mode. Hidden method drafts are excluded. No backend, storage, or URL shortener is involved. A plain `#settings` remains a section anchor.

The loader rejects malformed/oversized fragments (16 KiB ceiling), unsupported versions/catalogs/methods, missing/extra fields, wrong types, unknown enums, and out-of-domain PP. Rejected links disable the editor until Open Defaults is chosen; defaults are never presented as a successfully restored setup. Fragment navigation uses the same loader. URL values are assigned through control values/text content, not inserted as HTML. The catalog revision identifies this app's declared option set, not a game update. Version 1 supports Basic and Theme; existing Basic links keep their original contract. Loading a link resets inactive drafts to defaults.

Clipboard writes are asynchronous. If the user changes settings or navigates while a request is pending, the resulting old snapshot is not presented as the current configuration. Clipboard failure falls back to selected read-only text for manual copying. Compression and the largest Advanced manufacturer-subset URL will be evaluated when Advanced is implemented.

Manufacturer IDs and labels originate from `../tools/data/initial-snapshot/manufacturers.json`; provenance is in `src/domain/manufacturers.ts`. In-game roster equivalence remains pending. Gr.N/Gr.X are not game options. Car imagery and brand presentation are excluded; the future Manufacturer filter is textual. Track settings and the car-list replacement remain deferred.

The upper-year slider domain is deliberately unresolved; verify the duplicated 2034 endpoint in the supplied requirements before implementing it. Other planning notes live in `../documents/`.

## Structure

- `src/domain/`: catalogs, types, and independent default drafts.
- `src/main.ts`, `src/styles.css`: page shell and styles.
- `tests/`: meaningful state-isolation and catalog/domain checks.

All generated assets use a relative base path for static hosting beneath a subdirectory. Publication and hosting configuration are deferred. No settings are transmitted to a service.
