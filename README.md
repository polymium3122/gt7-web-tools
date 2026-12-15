# GT7 Lobby Companion

Static, text-only lobby settings companion and car catalog. Built with TypeScript and Vite, without a UI framework or runtime service.

## Pages and car catalog

Home (`index.html`) links to Shuffle Race Settings (`settings.html`), Car List (`cars.html`), Presets (`presets.html`), and Saved Room Configurations (`saved.html`). All four child pages have a top-left Back to Home link. The Vite build emits five real HTML entry points, so they work on static hosts and project subdirectories without routing rewrites. Deploy the complete `dist/` directory. Existing links to Home/index.html with a `#settings` anchor or `#settings=...` snapshot redirect to settings.html with the fragment preserved; newly copied links target settings.html. The settings snapshot format remains version 6.

Presets shows seven cards imported from the supplied `../presets/` Markdown files. Each includes its title, description, and complete sample car list. Sample cars start collapsed and expand independently by mouse or keyboard, without applying the preset. Clicking a card opens Settings with its full room setup applied through the existing version 6 share-link codec. Presets open read-only with their name and provenance shown. Duplicate prompts for a name, saves an independent personal copy, and opens it for editing. Presets remain shareable; copied snapshot links open independently of the preset and local library. Sample cars are illustrative; the app does not generate an in-game car list. The corrected 90s JDM title and PP settings both use 530–560.

The bundled source copies live in `src/data/presets/` so the repository builds independently on static hosting. To update or add a preset, copy its Markdown file from `../presets/` into that directory, then run `npm test` and `npm run build`. Cards are discovered automatically. Imports match the editor's labels, retain all specified settings, and reject unknown/duplicate fields, unsupported options, or invalid active values. Omitted fields use room defaults. See `../documents/08-presets.md` for the import format and verification.

Car List starts with 78 manufacturers and their car counts. Selecting one opens its cars; All manufacturers returns to the manufacturer list. Manufacturer selection uses a query parameter so direct links, reload, and browser Back/Forward work. Name search is case and accent insensitive: it searches the entire catalog from the manufacturer view and only the current manufacturer's cars after selecting one. An empty result has an explicit message. Search text and expanded rows are temporary page state.

The local catalog includes all 587 cars from the saved 14 December 2026 official website snapshot, reduced to text fields without imagery or descriptions. Desktop shows Car name, PP, Year, Drivetrain, Aspiration, and Group. At widths up to 1024px, rows show names and copy buttons; opening one reveals the details and closes the previously opened row. Expand controls support keyboard activation and expose expanded state. Copy buttons copy the full car name, report success, and offer a selectable name when clipboard access is unavailable.

PP retains two decimal places from the website snapshot. Year derives only from an explicit apostrophe year suffix in the car name; values through '26 are 2000–2026, later suffixes are 1927–1999, matching this frozen catalog (including the 1929 Barker Tourer). Cars without that suffix display --; years are not inferred from model numbers. Gr.N and Gr.X display --, and active groups use labels such as Gr. 3. Source values remain in the local catalog. No server or live catalog request is required. See `../documents/07-home-and-car-list.md` for scope and verification.

## Saved room configurations

Home links to a dedicated Saved Room Configurations page with Open, Rename, Duplicate, Delete, and last-save times. This replaces the editor's Saved Setups panel. Existing saves are immediately available using the unchanged version 1 localStorage library; no destructive migration is needed.

The editor shows the configuration name and whether it is a preset, personal configuration, shared configuration, or new configuration. Preset fields and resets are locked; Duplicate and sharing remain available. Personal configurations offer Save Changes and Duplicate. New and shared configurations offer Save Configuration and Duplicate. Naming dialogs accept 1–80 characters with case-insensitive uniqueness; Duplicate suggests a unique name ending in “– Copy”. Duplicates have independent IDs, and open for editing after saving. Save Changes updates only the currently opened record and rejects stale records changed in another tab. Edits require an explicit save; reload/navigation of a modified personal configuration requests the browser's unsaved-changes warning. Reset leaves the saved record unchanged until Save Changes.

Personal URLs use `settings.html?configuration=<local-id>` and reopen the saved record. Preset URLs identify the checked-in preset using `?preset=<preset-id>` and always load its original settings. Copy Share Link and readable exports remove these identity parameters and include a complete version 6 snapshot. Recipients can edit or save a personal copy without depending on the sender's localStorage. Share links do not include configuration names.

The library remains under `gt7-lobby-companion:saved-setups:v1:<project-path>`. Saves are confined to the browser, origin, and project path and disappear when site data is cleared; there is no account, cloud synchronization, or autosave. Invalid settings block save/duplicate. Unsupported/corrupt data and blocked/full storage report errors without silently clearing existing saves. Deletion requires confirmation. Library storage events refresh other open library pages. See `../documents/10-room-configurations.md` for implementation and verification.

## Development

Requires Node 22.12+ and npm.

```powershell
npm ci
npm run dev
```

Open the Local URL printed by Vite. Check types with `npm run check`, run domain checks with `npm test`, and produce the static `dist/` build with `npm run build`. `npm run preview` serves that build. Dependencies are pinned in the lockfile; no global tool installation is needed.

## Current implementation

The complete requested Shuffle Race room form is editable and shareable: the unnamed top group, Shuffle Race Settings, Track Settings, Time/Weather Settings, Race Settings, Penalty Settings, and Driving Options Limitations, in the supplied order. Basic, Advanced, and Select from Theme are supported. Basic has synchronized PP input/slider validation. Advanced includes all supplied filters, four multi-select dialogs, manufacturer search, discrete No Limit sliders, and the Tire Type/Compound dependency. Switching methods preserves drafts, including invalid Basic PP; allocation is shared. Confirmed reset restores the active mode and allocation while preserving other drafts.

Multi-select dialogs commit with OK; Cancel/Escape discard changes. All applies to the full catalog even during search. Committing an empty set restores All. The `---` drivetrain/aspiration entries are selectable. Contradictory finite PP or year bounds block sharing without changing the inputs. Tire Compound retains its draft while disabled and displays `--` for Default tires.

Copy Share Link updates the address without navigation. Opening a link restores the active settings; later edits are marked as outside the link. A selectable link is offered when clipboard access is unavailable. The local Shuffle reset clears the fragment and restores its active draft/allocation. Reset Room Settings confirms before restoring every room section and all method drafts.

Field titles are larger and bolder than values across selections, numeric sliders, multi-select triggers, and custom weather slots (1.3rem titles, 1.15rem values), with wrapping for long labels on narrow screens.

## Readable settings text

Copy Settings exports all room sections in editor order, using the active Shuffle method and allocation last within that section. Multi-select subsets use full labels in catalog order; complete sets read All. Default tires report the compound as Not applicable (Default tires), preserving the stored draft. Inactive mode drafts are omitted. The unusual in-game year ranges are retained exactly as supplied.

An existing share link is included only when it restores the current effective settings. Copy Settings itself does not create or update the URL. Invalid active inputs or a rejected settings link block both copy actions. The generated text appears in a read-only field for review and manual copying if clipboard access fails; it clears when settings or the included link change. Pending clipboard results are not presented as current after edits/navigation.

## Settings URLs

Serve `dist/` using HTTP/HTTPS (for example GitHub Pages or `npm run preview`), not `file://`. Links use `#settings=<URI-encoded JSON>` and preserve the host's project base path. New full-room snapshots use format version 6, application catalog `gt7-2026-12-14`, section `shuffle-race-room`, a nested version 2 Shuffle snapshot, and the additional room groups. The nested Shuffle snapshot retains its method, allocation, and effective values. Hidden method drafts are excluded. No backend, storage, or URL shortener is involved. A plain `#settings` remains a section anchor.

The loader rejects malformed/oversized fragments (16 KiB ceiling), unsupported versions/catalogs/methods, missing/extra fields, wrong types, unknown enums, and out-of-domain PP. Rejected links disable the editor until Open Defaults is chosen; defaults are never presented as a successfully restored setup. Fragment navigation uses the same loader. URL values are assigned through control values/text content, not inserted as HTML. The catalog revision identifies this app's declared option set, not a game update. Existing version 1/2 Shuffle links keep their meaning and open with the other room sections at defaults, accompanied by an explicit message. They are read without rewriting the address; Copy Share Link now creates a version 6 full-room link. Loading a link resets inactive drafts to defaults. Version 3 full-room links used the superseded Off/On Driving Line Assistance domain. Their other values are restored, but the field displays Choose an option and both copy actions remain disabled until the user chooses No Limit or Prohibited. No Off/On mapping is inferred. Reset Room Settings also resolves this by restoring No Limit. Versions 4 through 6 use only the corrected domain; older unresolved links are omitted from readable export. Versions 3/4 custom-weather links must contain exactly six slots: those choices are preserved and the final choice is repeated into four added slots, with an explicit load message. Versions 5 and 6 require exactly ten slots. New defaults and room reset use Random in all ten custom slots; the final field label is Slot 10. Version 6 excludes Random from Preset Weather. Earlier Random-preset links preserve other settings but require a valid preset choice or a switch to Custom Weather before sharing.

Clipboard writes are asynchronous. If the user changes settings or navigates while a request is pending, the resulting old snapshot is not presented as the current configuration. Clipboard failure falls back to selected read-only text for manual copying. Version 2 Advanced multi-selections use fixed-width uppercase hexadecimal bitsets: Car Type 5 characters (20 options), Manufacturer 20 (78), Drivetrain 2 (6), and Aspiration 2 (6). All uses the complete bitset. The standalone version 2 test with 39-of-78 manufacturers is 582 characters; complete room links include the other room sections. The earlier six-slot Advanced + custom-weather browser example was 1,847 characters; ten-slot links include the four additional choices. Actual length depends on the hosting address and other settings. Version 1's All/include/exclude ID representation remains supported by the reader. Default tires omit the inactive compound from snapshots; recipients start with the default Hard draft.

The catalog revision freezes bit membership and order in `src/sharing/selection-catalog.ts`, separate from UI order. Each successive group of four IDs occupies a hex digit from left to right; the first ID in each group uses the least significant bit. For six options, first + third + sixth = `52`, and All = `F3`. Leading zero digits are retained. Decoding accepts either letter case, rejects wrong widths/non-hex values/nonzero unused high bits, and rejects empty shared selections. UI empty-selection recovery still restores All on OK.

Never change an existing revision's mapping. A membership change requires a new catalog revision and retention of the old mapping/reader (or an explicit unsupported-catalog message). A format change requires a new format version. A runtime membership check rejects accidental catalog drift; a pinned mapping digest and round-trip tests protect the current revision. Scalar settings and readable text retain the same meaning.

Track choices come from the saved official snapshot (132 layouts, original stable IDs), defaulting to Northern Isle Speedway. Time/Weather uses the metadata and conditions from `auto-lounge/apps/lounge-drive-web/src/components/CustomRaceEventSettingModal/`: 32 referenced weather choices plus the user-requested Random option (33 total), 11 time choices, time speed 0–30x, and ten fixed Random custom slots in one column, per the latest user request (the reference app originally used six). Initial time is Afternoon and 1x from the supplied screenshot. Preset mode disables custom slots; Custom mode disables Preset Weather and Equal Condition Mode. Preset with equal conditions On disables time speed. Disabled drafts are retained locally and omitted from links/text. Track-specific weather/time restrictions are not provided by that reference and are not invented.

All other new options/ranges/defaults follow the user's supplied room specification, including Championship damage, Off slipstream, and No Limit/Prohibited Driving Line Assistance (default No Limit). Room Mode/Privacy and other modes remain outside this page. The complete field specification and source/verification notes are in `../documents/06-room-settings-expansion.md`.

Manufacturer IDs and labels originate from `../tools/data/initial-snapshot/manufacturers.json`; provenance is in `src/domain/manufacturers.ts`. In-game roster equivalence remains pending. Gr.N/Gr.X are not game options. Car imagery and brand presentation are excluded; the Manufacturer filter is textual. The car-list replacement remains deferred.

On 2026-12-14 the user reconfirmed the upper-year domain as supplied: 1929–2034, a repeated 2034 position, then No Limit. Both positions store the numeric value 2034; shared links restore to the first matching position. The lower-year domain still ends at 2035. Other planning notes live in `../documents/`.

## Structure

- `src/domain/`: catalogs, types, and independent default drafts.
- `src/main.ts`, `src/styles.css`: page shell and styles.
- `tests/`: meaningful state-isolation and catalog/domain checks.

All generated assets use a relative base path for static hosting beneath a subdirectory. Publication and hosting configuration are deferred. No settings are transmitted to a service.

Random is selectable only in Custom Weather using the stable ID `random`, and is the default in all ten slots. Preset Weather has the 32 named source choices and defaults to S01. Links and readable export preserve explicit custom choices, including choices from older links. Slots remain in one column; only slot 1 has the Weather at Start suffix, while the final label is simply Slot 10. New links use version 6.

Track, Preset Weather, and each Custom Weather slot use searchable single-selection dialogs styled like the existing multi-select dialogs. Search matches names and weather codes, ignores case and accents, and keeps the draft selection while filtering. OK applies the choice; Cancel/Escape discard it. Search resets on reopening, focus returns to the trigger, and fragment navigation closes pending dialogs. Preset Weather still excludes Random; Custom Weather includes it. The URL format remains version 6.

The Track dialog starts with 43 circuits, grouped by official circuit IDs and layout membership from the saved `locations.json` snapshot. Clicking a circuit shows its layouts and a Back to circuits button. A circuit with one layout selects that layout as the pending choice. The Selected track hint always shows the full pending layout name, and the circuit containing that choice is highlighted. Search finds layouts directly across all circuits, including circuit aliases and accent-insensitive names. Browsing, searching, or cancelling preserves the current room setting until OK. The scrollable layout list keeps the actions visible on narrow screens. All 132 original layout IDs and existing shared links retain their meaning.

Car table sorting: each desktop column header cycles Default (-), Ascending (↑), Descending (↓), then Default. Only one column can be active; selecting another always starts it at Ascending. Default restores saved catalog order. PP and Year sort numerically; text columns use case/accent-insensitive natural ordering. Equal values retain catalog order, and unavailable values stay last in either direction. Sorting remains active while searching or switching manufacturers during the page session, and also determines compact-row order after resizing. Reload resets sorting. Header buttons support keyboard activation, keep focus after sorting, and expose direction through aria-sort. Build and all 62 tests passed; browser checks verified cycles, switching, default restoration, numeric PP/year ordering, search, focus, and unclipped headers at 1025px.
