# GT7 Web Tools

Unofficial web tools for Gran Turismo 7. Prepare Shuffle Race rooms, share configurations, explore presets, and browse cars.

## Features

- **Shuffle Race Settings:** configure every room section and share a link or readable settings text.
- **Presets:** browse 22 ready-made configurations with sample cars, then duplicate one to make it your own.
- **Saved Room Configurations:** save, open, rename, duplicate, and delete configurations in your browser.
- **Car List:** search 587 cars across 78 manufacturers, sort their specifications, and copy car names.

The interface supports desktop, tablet, and mobile layouts. Saved configurations stay in the current browser and device; clearing site data removes them. Share links contain the settings and work independently of local saves.

## Run locally

Requires Node.js 22.12 or newer and npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite.

## Build and deploy

```sh
npm test
npm run build
npm run preview
```

Deploy the complete `dist/` directory to a static host such as GitHub Pages. The build supports hosting beneath a project subdirectory without routing rewrites. Use HTTP or HTTPS; opening the HTML directly with `file://` is unsupported.

## Contributing

Built with TypeScript and Vite, without a UI framework or backend. Run `npm run check` for type checking.

See [project context](docs/project-context.md) for architecture, data sources, preset maintenance, and compatibility requirements. Coding agents should start with [AGENTS.md](AGENTS.md).

## License

[MIT](LICENSE). This is an unofficial community project and is not affiliated with Sony Interactive Entertainment or Polyphony Digital.
