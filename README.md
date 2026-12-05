# Tower Defense

A browser-based tower defense game built with Phaser 3, TypeScript, and Vite.

## Getting started

```sh
npm install
npm run dev
```

Vite prints the local URL when the development server starts. The current Phase 1
build opens a landscape game canvas with a placeholder main menu.

## Project commands

| Command                | Purpose                                           |
| ---------------------- | ------------------------------------------------- |
| `npm run dev`          | Start the local development server                |
| `npm run build`        | Type-check the app and create a production bundle |
| `npm run lint`         | Check source files with ESLint                    |
| `npm test`             | Run the unit tests once                           |
| `npm run format:check` | Check formatting with Prettier                    |

## Architecture

- `src/core` contains shared game state, constants, events, and config validation.
- `src/scenes` contains the Boot, Preload, and Main Menu scene shells.
- `src/data` contains typed sample game configuration.
- `src/main.ts` creates the Phaser game in landscape orientation.

The project is local-first. Supabase sync, gameplay systems, progression, and PWA
support are planned for later phases.
