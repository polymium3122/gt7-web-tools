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

Basic, Advanced, and Select from Theme are editable and shareable. Basic has synchronized PP input/slider validation. Advanced includes all supplied filters, four multi-select dialogs, manufacturer search, discrete No Limit sliders, and the Tire Type/Compound dependency. Switching methods preserves drafts, including invalid Basic PP; allocation is shared. Confirmed reset restores the active mode and allocation while preserving other drafts.

Multi-select dialogs commit with OK; Cancel/Escape discard changes. All applies to the full catalog even during search. Committing an empty set restores All. The `---` drivetrain/aspiration entries are selectable. Contradictory finite PP or year bounds block sharing without changing the inputs. Tire Compound retains its draft while disabled and displays `--` for Default tires.

Copy Share Link updates the address without navigation. Opening a link restores the active settings; later edits are marked as outside the link. A selectable link is offered when clipboard access is unavailable. Reset clears the settings fragment.

## Readable settings text

Copy Settings exports the active method and every effective value in editor order, with allocation last. Multi-select subsets use full labels in catalog order; complete sets read All. Default tires report the compound as Not applicable (Default tires), preserving the stored draft. Inactive mode drafts are omitted. The unusual in-game year ranges are retained exactly as supplied.

An existing share link is included only when it restores the current effective settings. Copy Settings itself does not create or update the URL. Invalid active inputs or a rejected settings link block both copy actions. The generated text appears in a read-only field for review and manual copying if clipboard access fails; it clears when settings or the included link change. Pending clipboard results are not presented as current after edits/navigation.

## Settings URLs

Serve `dist/` using HTTP/HTTPS (for example GitHub Pages or `npm run preview`), not `file://`. Links use `#settings=<URI-encoded JSON>` and preserve the host's project base path. The snapshot records version 1, application catalog `gt7-2026-12-14`, section, method, allocation, and every effective value for the active mode. Hidden method drafts are excluded. No backend, storage, or URL shortener is involved. A plain `#settings` remains a section anchor.

The loader rejects malformed/oversized fragments (16 KiB ceiling), unsupported versions/catalogs/methods, missing/extra fields, wrong types, unknown enums, and out-of-domain PP. Rejected links disable the editor until Open Defaults is chosen; defaults are never presented as a successfully restored setup. Fragment navigation uses the same loader. URL values are assigned through control values/text content, not inserted as HTML. The catalog revision identifies this app's declared option set, not a game update. Version 1 supports Basic, Theme, and Advanced; existing Basic links keep their original contract. Loading a link resets inactive drafts to defaults.

Clipboard writes are asynchronous. If the user changes settings or navigates while a request is pending, the resulting old snapshot is not presented as the current configuration. Clipboard failure falls back to selected read-only text for manual copying. Advanced multi-selections use All or stable include/exclude IDs, choosing the shorter URI-encoded form. A tested 39-of-78 manufacturer selection produces a 1,141-character URL using the test host/base path; length varies with other filters and the hosting address. No compression is required for this case. Default tires omit the inactive compound from snapshots; recipients start with the default Hard draft.

Manufacturer IDs and labels originate from `../tools/data/initial-snapshot/manufacturers.json`; provenance is in `src/domain/manufacturers.ts`. In-game roster equivalence remains pending. Gr.N/Gr.X are not game options. Car imagery and brand presentation are excluded; the Manufacturer filter is textual. Track settings and the car-list replacement remain deferred.

On 2026-12-14 the user reconfirmed the upper-year domain as supplied: 1929–2034, a repeated 2034 position, then No Limit. Both positions store the numeric value 2034; shared links restore to the first matching position. The lower-year domain still ends at 2035. Other planning notes live in `../documents/`.

## Structure

- `src/domain/`: catalogs, types, and independent default drafts.
- `src/main.ts`, `src/styles.css`: page shell and styles.
- `tests/`: meaningful state-isolation and catalog/domain checks.

All generated assets use a relative base path for static hosting beneath a subdirectory. Publication and hosting configuration are deferred. No settings are transmitted to a service.
