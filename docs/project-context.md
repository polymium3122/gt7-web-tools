# Project context

This document holds implementation context for maintainers and coding agents. README.md is the public introduction. Treat source catalogs and tests as the executable specification; keep these notes current when behavior changes.

## Architecture and navigation

The app is a static TypeScript/Vite application with no UI framework, backend, account system, or runtime catalog fetch. The UI uses Gran Turismo 7 Web Tools as the Home heading and GT7 / WEB TOOLS in every page header; the GitHub repository is gt7-web-tools. Home cards have titles and descriptions without eyebrow taglines, and Car List and Presets have no eyebrow taglines. Package and browser-storage names retain their original identifiers.

Five real HTML entry points support static hosts without routing rewrites:

| Page | Entry | Implementation |
| --- | --- | --- |
| Home | index.html | src/home.ts |
| Shuffle Race Settings | settings.html | src/main.ts |
| Car List | cars.html | src/car-list.ts |
| Presets | presets.html | src/presets.ts |
| Saved Room Configurations | saved.html | src/saved.ts |

Vite uses base `./`. Deploy the complete dist/ directory, served over HTTP/HTTPS, including project subdirectories. Direct file:// module loading is unsupported. Home/index.html links with #settings or #settings=... redirect to settings.html with their query and fragment preserved. A plain #settings is a section anchor. All child pages have Back to Home links.

Domain metadata lives in src/domain/. Dialogs and field helpers live in src/ui/. Snapshot codecs and text exports live in src/sharing/. Browser persistence lives in src/storage/. Tests use Node's built-in test runner with type stripping. Node 22.12+ is required. npm run build includes TypeScript checking; npm test runs the regression suite.

## Settings editor

Only Shuffle Race room mode is implemented. Room Mode, Room Privacy, and other modes are outside scope. Room sections appear in this order: unnamed general group, Shuffle Race Settings, Track Settings, Time/Weather Settings, Race Settings, Penalty Settings, Driving Options Limitations.

The page starts with configuration identity/actions, then Copy Share Link, Copy Settings, and Reset Room Settings, then the Room Settings heading and form. The former promotional intro is removed. Field titles are 1.3rem and values are generally 1.15rem. The settings grid uses two columns on desktop and one column at widths up to 1024px.

Car List Creation Method occupies one grid cell. The Current Car List / Placeholder card occupies the right column across three rows on desktop and one row on narrower screens. It is a placeholder: the app does not reproduce the game's car selection/allocation algorithm or generate its current car list. Preset sample cars are illustrative.

Basic, Advanced, and Select from Theme have independent drafts. Switching methods preserves those drafts, including invalid typed Basic PP. Allocation is shared. Basic PP number/range/buttons stay synchronized with 100–1000 in steps of 10; invalid drafts are not rounded or clamped. Every slider has plus/minus controls with the correct bounds and steps, including discrete No Limit positions.

Advanced multi-selects cover Car Type, Manufacturer, Drivetrain, and Aspiration. OK commits, Cancel/Escape discards, All applies to the complete catalog even during search, and committing an empty selection restores All. Manufacturer supports search. The `---` drivetrain/aspiration choices are selectable values. Subset triggers show a count plus item labels, with ellipsis applied only to the names; full names remain in the accessible label and hover title. Complete selections display All.

Finite lower PP/year bounds cannot exceed finite upper bounds. Invalid active settings block save, duplicate, and both exports. Tire Compound retains its draft while disabled and displays -- for Default tires. Readable export uses Not applicable (Default tires); snapshots omit the inactive compound and restore the default Hard draft.

Reset Shuffle Settings restores the active method and allocation while preserving other method drafts and clears the snapshot fragment. Reset Room Settings asks for confirmation and restores all sections and drafts; the saved record is not overwritten until Save Changes.

The lower-year domain is No Limit, 1930 through 2035. The upper-year domain is 1929 through 2034, a second 2034 position, then No Limit. The user explicitly confirmed that the duplicate and asymmetric endpoints match the game. Both upper 2034 positions store the same numeric value, and shared links restore the first matching position. Preserve this quirk.

Driving Line Assistance is No Limit / Prohibited, default No Limit. Other intentionally supplied choices include Championship mechanical damage and Off slipstream. Do not replace supplied game metadata with assumptions.

## Time, weather, and track selection

Track selection uses 132 saved layouts grouped into 43 official circuits, with stable IDs and Northern Isle Speedway as default. Circuit membership and aliases are in src/domain/track-circuits.ts. Clicking a circuit shows its layouts and a Back to circuits action; single-layout circuits select that layout as a pending choice. Search finds layouts directly across all circuits, including aliases, accents, and stable IDs. The Selected track hint displays the full pending layout name. OK commits; browsing, searching, Cancel, or Escape do not apply a choice.

Track, Preset Weather, and individual Custom Weather slots use searchable single-selection dialogs. Search ignores case and accents and matches weather codes. Draft selection survives filtering; search resets on reopening. Cancel/Escape return focus to the trigger, and settings navigation closes pending dialogs. Other single-choice fields use native selects.

Weather metadata and field conditions were initially referenced from auto-lounge's CustomRaceEventSettingModal. They are now checked into this repository; that other project is not a dependency. Track-specific weather/time restrictions were not supplied and must not be invented.

There are 32 named weather choices plus Random. Preset Weather excludes Random and defaults to S01. Custom Weather has ten fixed Random slots, one column, in a collapsible details section that starts open. Only slot 1 has the Weather at Start suffix; the final label is Slot 10. The former explanatory slot-count sentence is removed. There are 11 time choices, default Afternoon; speed is 0–30x, default 1x.

Preset Weather mode disables custom slots. Custom Weather mode disables Preset Weather and Equal Condition Mode. Preset mode with equal conditions On disables time speed. Disabled drafts remain in editor memory and are omitted from snapshots/text when inactive.

## Configuration identity and local saves

Preset fields and reset actions are disabled, with a clear read-only notice and brighter text. Multi-selection triggers remain enabled so users can inspect Car Type, Manufacturer, Drivetrain, and Aspiration in read-only dialogs. Their checkboxes (including All) are disabled; manufacturer search remains available, and Close replaces Cancel/OK. Dialog commits are also guarded against read-only state. Individual control locks are restored before loading another configuration so editable copies retain normal field conditions. Duplicate and sharing remain available. The header shows the configuration name and origin. Personal configurations show Your room configuration and Save Changes; new/shared configurations offer Save Configuration. Duplicate works in all modes, asks for a name, saves an independent record, and opens the editable copy.

Names are trimmed/NFC normalized, 1–80 characters, and unique ignoring case. Copy-name suggestions append a unique Copy suffix within the limit. Duplicate-name errors do not silently replace another record. Cancel/Escape do not save. Saved Room Configurations shows names, last save times, Open, Rename, Duplicate, and Delete. Open is a real link styled like its neighboring buttons. Delete requires confirmation with separated dialog actions.

Personal URLs use settings.html?configuration=<local-id>. Preset URLs use ?preset=<preset-id> and load the checked-in original; generated preset links also contain a full snapshot. Missing records/presets produce explicit errors with Open Defaults recovery. Portable share links remove local configuration and preset IDs; configuration names are not included. Shared recipients can save independent personal copies.

The localStorage schema is version 1, with records {id,name,snapshot,updatedAt}, under `gt7-lobby-companion:saved-setups:v1:<project-path>`. Origin and project path isolate sites and sibling projects. Earlier Saved Setups records are reused unchanged. There is no autosave or cloud synchronization. Clearing site data removes saves.

Save Changes replaces only the expected record and rejects stale records changed in another tab. Mutations read the latest library; storage events refresh library pages. This is not a cross-tab transactional database. Blocked/full storage and unsupported/corrupt library data report errors without clearing existing records. Individual snapshot validation occurs on load, so unsupported entries can still be renamed/deleted.

Unsaved-change detection compares the full editor state, raw Basic PP input, and review flags with the loaded/successfully saved baseline. New, shared, and personal edits request the browser-native leave-page warning for navigation, reload, Back, or closing the tab. Reverting changes or saving clears it; copying does not count as saving. Confirmed reset preserves the prior clean baseline. Presets and failed loads do not warn. Browsers control the wording and may suppress this dialog, especially without user interaction.

## Sharing and readable exports

New full-room links use #settings=v1.<unpadded Base64url>, containing UTF-8 JSON with the immutable abbreviated-key vocabulary in src/sharing/room-v1.ts, compressed as RFC 1950 zlib-wrapped DEFLATE using pinned pako. The decoded envelope has v:1, catalog gt7-2026-12-14, section shuffle-race-room, a nested v2 Shuffle snapshot, and effective room settings. Every active setting stays explicit even when it equals a default; only hidden Shuffle method drafts and disabled values are omitted as before. The compressed v1 reader expands aliases and validates with the unchanged v6 setting semantics. Prefix and payload versions must agree. Compressed format numbering starts at v1; it is distinct from the legacy URI-encoded JSON version numbering, so #settings=v1.… never collides with JSON whose v field is 1. The unpublished compressed v7 prototype was renumbered before release; it is not a supported public format. Keep this mapping/interpretation stable when adding later versions; a format version is independent of game updates. Standalone Shuffle v1/v2 encoders remain unchanged for compatibility helpers. There is no URL shortener or backend. Sharing uses stable IDs and preserves the host's project base path.

Copy Share Link opens a dialog containing the selectable snapshot and clipboard status. The address is updated without navigation for unnamed/shared drafts; local saved/preset identity URLs remain intact. Copy Settings opens a dialog with readable text in room/editor order, using active Shuffle fields and allocation last within that section. Multi-select subsets use full labels in catalog order and complete sets use All. It includes a portable URL only when it restores the current effective settings. Copy Settings does not update the URL. Neither copy dialog has an extra outlined panel around its text area. Close/Escape return focus to the trigger.

Clipboard operations are asynchronous. Stale results must not be shown as current after editing/navigation. Failed clipboard access falls back to selectable read-only text. Exported text clears when settings or its included link change. Invalid active fields or rejected links block both exports.

The loader atomically rejects malformed/oversized fragments (16 KiB ceiling, plus an independent 16 KiB expanded UTF-8 limit for compressed v1), unsupported versions/catalogs/methods, missing/extra fields, wrong types, unknown options, and out-of-domain values. Rejected links disable the editor until Open Defaults; defaults are never described as successfully restored input. Fragment navigation uses the same loader. User-controlled values are assigned through textContent/control values, not HTML. Loading a link resets inactive drafts to defaults. Compressed reads require canonical unpadded Base64url, exactly one complete zlib stream with a valid checksum and no trailing bytes, strict UTF-8, valid JSON, known aliases, and the existing full setting validation. Streaming output is bounded in 1 KiB chunks before parsing. v1–v6 URI-encoded JSON readers remain available. Loading a legacy link or saved record does not rewrite it; explicit sharing/saving writes compressed v1. The browser-storage schema stays v1. Captured legacy v6/compressed v1 fixtures test compatibility independently of the encoder.

Compatibility rules:

- v1/v2 standalone Shuffle links restore their original meaning with other room groups at defaults; the address is not rewritten on load. New exports are full-room compressed v1.
- v3 full-room links used the old Off/On Driving Line Assistance domain. Restore the other settings, require an explicit No Limit/Prohibited choice, and block export until reviewed. Do not infer a mapping. Reset restores No Limit. legacy JSON v4–v6 and compressed v1 use the corrected domain.
- v3/v4 custom-weather links have six slots. Preserve them and repeat the final choice into four added slots, with a load message. legacy JSON v5/v6 and compressed v1 require ten slots.
- Legacy JSON v6 and compressed v1 exclude Random from Preset Weather. Earlier Random-preset links restore other settings but require a valid named preset or a switch to Custom Weather before sharing.

## Multi-selection bitsets

Nested v2 Advanced snapshots encode fixed-width hexadecimal bitsets: Car Type 5 characters/20 options, Manufacturer 20/78, Drivetrain 2/6, Aspiration 2/6. All is the complete bitset. v1 All/include/exclude ID representations remain readable.

src/sharing/selection-catalog.ts freezes membership/order independently of UI order. Successive groups of four IDs occupy hex digits left to right; each group's first ID uses the least significant bit. For six options, first + third + sixth = 52; All = F3. Leading zeroes are significant. Readers accept either case and reject incorrect widths, non-hex values, unused high bits, and empty shared selections. UI empty-selection recovery still restores All on OK.

Never change an existing revision's mapping. Membership changes require a new catalog revision and the old mapping/reader or an explicit unsupported-catalog error. Format changes require a format revision. Runtime membership checks, a pinned mapping digest, and round-trip tests protect compatibility. Catalog revisions name the app's declared option set, not a game update. The standalone 39-of-78 manufacturer test produces a 582-character legacy Shuffle-only link. At compressed v1 introduction, measured full-room fragment lengths were 1490 → 565 characters for defaults, 1764 → 631 for Advanced with 39 of 78 manufacturers, and 1799–1923 → 653–692 across 29 presets. These are fragment lengths, excluding the host/path and preset query; later catalogs/settings can change sizes.

## Car catalog and browsing

The bundled text catalog contains 587 cars and 78 manufacturers from the official Gran Turismo 7 website snapshot saved on 14 December 2026. Track data contains 132 layouts/43 circuits from the official HK track list. Car names, PP, drivetrain, aspiration, and source group are retained. Images are not bundled. No live catalog fetch is needed.

Car List starts at manufacturers with counts. Selection uses a query parameter for direct links, reload, and Back/Forward. Name search is case/accent insensitive, global from the manufacturer view and scoped after selecting a manufacturer. Search and expanded rows are temporary state. Empty results are explicit.

Desktop tables show name, PP, Year, Drivetrain, Aspiration, and Group. At <=1024px only names/copy buttons show until a row expands; only one row can be open. Copy copies the full name, with status and a selectable fallback. Expand/copy controls remain separate and keyboard accessible.

PP shows two decimals. Year comes only from an explicit trailing apostrophe-year suffix: through '26 means 2000–2026; later suffixes mean 1927–1999 for this frozen catalog, including the 1929 Barker Tourer. Missing years display --; do not infer them from model numbers. Gr.N/Gr.X source groups display -- because the user confirmed they are not current GT7 game categories; active groups display Gr. 3 etc. Raw source values remain stored. In-game manufacturer roster equivalence has not been independently confirmed.

Desktop headers cycle Default (-), Ascending (up arrow), Descending (down arrow), then Default. Only one column sorts; selecting another starts ascending. Default restores catalog order. PP/year are numeric; text uses case/accent-insensitive natural ordering. Equal values remain stable, missing values stay last in both directions. Sorting persists during search/manufacturer changes and determines compact-row order after resizing, but reload resets it. Headers preserve focus and expose aria-sort. Compact views have no separate sorting controls.

## Preset maintenance

29 Markdown files are checked into src/data/presets/. Eager Vite globs discover files automatically for both the preset page and editor. Each preset has a stable ID derived from its filename, title, description, collapsible sample list (initially closed), and full room state. A stretched card link opens the preset; its sample details remain independently interactive.

Files use # Title, ## Description, ## Sample Cars (hyphen list), and ## Settings with field-label: value lines and optional recognized room headings. One sample is valid for one-make presets. The importer resolves labels against editor metadata, trims option-label whitespace (including the catalog's Tesla trailing space), preserves catalog order for multi-selections, and uses defaults for omitted fields. Custom Weather (Start → Finish) contains ten recognized labels separated by the arrow delimiter. Not applicable (Default tires) is accepted only for a Default tire type; its inactive compound retains the default Hard draft. Unknown/duplicate fields, unknown options, invalid bounds, and invalid slot counts fail explicitly through the normal snapshot validation.

To add/update a preset, edit the checked-in Markdown, preserve its stable filename where possible, update the expected catalog count and meaningful setting assertions in tests/presets.test.mjs, run npm test, and build. Do not infer settings from filenames: fictional-old-f1-900-950 explicitly specifies PP 990–1000, and those values are intentional imported data. The 90s JDM title was corrected to PP 530–560. The filename hybird-road-car-420-470 retains its supplied spelling. The British preset is uk-road-car-590-660 (minimum PP 590, including the F-Type R sample); findPresetById retains uk-road-car-600-660 as a legacy alias so earlier preset links still open. Add an explicit alias when a published preset ID is renamed.

The original workstation has sibling presets/, documents/, references/, and tools/data/ folders plus a separate auto-lounge reference app. These are optional research/source artifacts outside the GitHub repository, not build/runtime dependencies. Earlier README pointers to documents/06-room-settings-expansion.md, 07-home-and-car-list.md, 08-presets.md, 09-saved-setups.md, and 10-room-configurations.md referred to those local notes. This repository document carries the essential maintenance context for a standalone clone. Data provenance comments remain beside the checked-in catalogs.

## Presentation and remaining scope

A floating Back to top button appears after 400px scroll, focuses the header, and respects reduced-motion preferences. Export and search dialogs must remain usable on narrow screens with visible actions and contained scrolling. All field interactions and modal cancellation must remain accessible by keyboard.

Preset card backgrounds are local optimized WebP files in src/assets/presets/, matched to stable preset filenames by a Vite URL glob. Decorative, lazy-loaded images occupy a fixed 16rem area at the top, fading into the dark card; Sample cars expansion does not resize or reframe them. Missing images retain the original text-only card. Image URLs are bundled and relative-base compatible. Keep original high-resolution images outside the repository. The app does not generate a car list. GitHub Pages deployment is defined in .github/workflows/deploy-pages.yml. Pushes to main and manual workflow_dispatch runs use Node 22, npm ci, npm test, and npm run build, upload only dist/, then deploy through the github-pages environment. Build has read-only repository access; the deployment job receives Pages and OIDC write permissions. Official actions are pinned to commit SHAs. Concurrency serializes deployments without cancelling a deployment already in progress. Configure repository Settings → Pages → Source as GitHub Actions. The project site is https://polymium3122.github.io/gt7-web-tools/. Relative Vite base ./ and the five HTML entry points remain intentional; no generated deployment branch or committed dist/ is required.
