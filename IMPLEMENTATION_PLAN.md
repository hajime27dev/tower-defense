# Tower Defense PWA: Implementation Plan

**Status:** Proposed, awaiting approval. No application code will be written until this plan is reviewed.

---

## 1. Summary

A multi-level Tower Defense game built as an installable Progressive Web App (PWA). It runs in desktop and mobile browsers, installs to the home screen without any app store, saves progress locally and in the cloud, and is hosted on free tiers.

**Recommended stack at a glance**

| Concern | Choice | Required? |
|---|---|---|
| Language | TypeScript | Required |
| Game framework | Phaser 3 | Required |
| Build tool | Vite | Required |
| PWA | `vite-plugin-pwa` (Workbox) + Web App Manifest | Required |
| Hosting | Cloudflare Pages (GitHub integration) | Required |
| Backend / DB | Supabase Postgres + RLS | Optional for v1 (needed for cross-device saves) |
| Auth | Supabase Auth (anonymous sign-in, upgradeable to email / OAuth) | Optional |
| Asset storage | Bundled with the app, served by Cloudflare | Required (no extra service) |
| Custom domain | Cloudflare DNS | Optional |
| Server-side validation | Supabase Edge Function | Optional, later |

---

## 2. Requirements Analysis

### 2.1 Gameplay
- Multiple levels, each with its own map, path(s), waves and starting resources.
- Enemy types with distinct health, speed, and abilities (e.g., fast, armored, flying, healer, boss).
- Tower types with distinct attack styles, damage, range, fire rate, and upgrade paths.
- Tower placement, selling, and upgrading.
- Wave system with escalating difficulty.
- Lives, coins, kill rewards, wave bonuses.
- Win and lose conditions.
- Pause, resume, and speed controls (1x, 2x, 3x).

### 2.2 Progression
- Level select screen with locked/unlocked states.
- 1-3 star ratings per level.
- Persistent progress, unlocks, achievements, and settings.
- Rewards on level completion.

### 2.3 UI
- Main menu, level select, gameplay HUD, tower build/upgrade panel, victory/defeat screens, settings.
- Touch controls (tap, drag, pinch-zoom optional) and mouse + keyboard on desktop.

### 2.4 Non-functional
- Responsive across phones, tablets, and desktop.
- Installable and playable offline.
- Free-tier friendly, secure, and easy to extend through configuration rather than engine changes.

---

## 3. Technology Recommendations and Rationale

### 3.1 Phaser 3 + TypeScript + Vite
- **Phaser** gives rendering (WebGL with Canvas fallback), input (touch and mouse), scenes, tweens, particles, audio, and asset loading out of the box. A tower defense game needs all of these.
- **TypeScript** keeps tower, enemy, and level configs type-safe, which matters for a data-driven design.
- **Vite** provides fast dev server and optimized production builds.

*Alternatives considered:* PixiJS (lighter, but you would build scenes/input/audio yourself) and Godot web export (large bundles, weaker PWA fit). Phaser is the best balance.

### 3.2 Supabase (optional for v1)
- Free Postgres with Row Level Security and built-in Auth.
- **Anonymous sign-in** lets players start instantly with no signup friction, then link an email or OAuth account later so progress is not lost.
- Recommendation: build the game fully **local-first** (localStorage/IndexedDB), then add Supabase as a sync layer. The game never depends on the network to play.

### 3.3 Cloudflare Pages
- Free static hosting, global CDN, automatic HTTPS, GitHub-triggered deploys, preview deployments per branch.
- Because the game is fully static, no Workers or server runtime are needed for v1.
- Note: Cloudflare has been steering new projects toward Workers with static assets. Check the current dashboard flow when you set it up; both serve a static Vite build equally well.

### 3.4 Asset storage
- Bundle sprites, audio, and level JSON with the app so the service worker can precache them. This is the simplest and cheapest option.
- Only consider Cloudflare R2 or Supabase Storage if assets grow very large or user-generated content is added later.

### 3.5 What is NOT needed
- No custom backend server.
- No Cloudflare Workers for v1.
- No paid services.

---

## 4. Architecture

### 4.1 Principles
1. **Engine/data separation.** Levels, towers, enemies, and waves are JSON/TS config. Adding content never touches engine code.
2. **Local-first persistence.** A `SaveRepository` interface with a local implementation and a Supabase implementation. A sync service reconciles them.
3. **Scenes as thin shells.** Game logic lives in systems and entities, not in scene files.
4. **Event bus** for decoupling UI from gameplay (`enemyKilled`, `waveStarted`, `towerBuilt`, etc.).
5. **Object pooling** for projectiles, enemies, and particles to keep mobile performance smooth.

### 4.2 Layers

```
Presentation   Phaser scenes, HUD, menus, touch/mouse input
Gameplay       Systems: waves, targeting, combat, economy, pathing
Content        JSON configs: levels, towers, enemies, achievements
Persistence    SaveRepository -> LocalStorage/IndexedDB + Supabase sync
Platform       PWA (service worker, manifest), install prompt, offline
```

### 4.3 Key systems
- **PathSystem:** waypoint-based paths defined per level.
- **WaveSystem:** reads wave definitions, spawns on timers, supports multiple spawn points.
- **TargetingSystem:** strategies (first, last, strongest, closest).
- **CombatSystem:** damage types (physical, magic, slow, splash), armor and resistances, status effects.
- **EconomySystem:** coins, rewards, sell refunds.
- **ProgressionSystem:** stars, unlocks, achievements.
- **AudioSystem / SettingsSystem:** volume, quality, controls.

---

## 5. Proposed Project Structure

```
tower-defense/
├── public/
│   ├── icons/                  # PWA icons (192, 512, maskable, apple-touch)
│   └── manifest.webmanifest
├── src/
│   ├── main.ts                 # Entry point, Phaser config
│   ├── core/
│   │   ├── EventBus.ts
│   │   ├── GameState.ts
│   │   └── Constants.ts
│   ├── scenes/
│   │   ├── BootScene.ts
│   │   ├── PreloadScene.ts
│   │   ├── MainMenuScene.ts
│   │   ├── LevelSelectScene.ts
│   │   ├── GameScene.ts
│   │   ├── UIScene.ts          # HUD overlay
│   │   ├── VictoryScene.ts
│   │   ├── DefeatScene.ts
│   │   └── SettingsScene.ts
│   ├── systems/
│   │   ├── WaveSystem.ts
│   │   ├── PathSystem.ts
│   │   ├── TargetingSystem.ts
│   │   ├── CombatSystem.ts
│   │   ├── EconomySystem.ts
│   │   └── ProgressionSystem.ts
│   ├── entities/
│   │   ├── Enemy.ts
│   │   ├── Tower.ts
│   │   └── Projectile.ts
│   ├── ui/
│   │   ├── components/         # Buttons, panels, tooltips
│   │   ├── BuildMenu.ts
│   │   └── UpgradePanel.ts
│   ├── data/
│   │   ├── levels/             # level-01.json, level-02.json ...
│   │   ├── towers.json
│   │   ├── enemies.json
│   │   └── achievements.json
│   ├── services/
│   │   ├── SaveRepository.ts   # interface
│   │   ├── LocalSaveRepo.ts
│   │   ├── SupabaseSaveRepo.ts
│   │   ├── SyncService.ts
│   │   ├── AuthService.ts
│   │   └── supabaseClient.ts
│   ├── pwa/
│   │   ├── registerSW.ts
│   │   └── installPrompt.ts
│   ├── types/                  # Shared TypeScript types
│   └── utils/
├── supabase/
│   └── migrations/             # SQL migrations (versioned)
├── tests/
│   ├── unit/
│   └── e2e/
├── docs/
├── .env.example                # VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY only
├── vite.config.ts
├── tsconfig.json
└── package.json
```

### 5.1 Example level config (data-driven)

```json
{
  "id": "level-03",
  "name": "Mountain Pass",
  "map": "maps/mountain-pass.json",
  "startingCoins": 250,
  "startingLives": 20,
  "allowedTowers": ["archer", "cannon", "frost"],
  "paths": [
    [[0, 5], [4, 5], [4, 2], [9, 2], [9, 8], [14, 8]]
  ],
  "waves": [
    { "delay": 3, "groups": [{ "enemy": "grunt", "count": 10, "interval": 1.0 }] },
    { "delay": 6, "groups": [
      { "enemy": "grunt", "count": 8, "interval": 0.8 },
      { "enemy": "runner", "count": 5, "interval": 0.6 }
    ] }
  ],
  "starThresholds": { "two": 0.5, "three": 0.9 },
  "reward": { "coins": 100 }
}
```

Star thresholds are expressed as a fraction of lives remaining, so rating logic is identical for every level.

---

## 6. Database Design (Supabase)

### 6.1 Auth approach
- Enable **anonymous sign-ins** so every player gets a real `auth.uid()` immediately.
- Offer "Save your progress" to link an email (magic link) or OAuth provider later. Linking converts the anonymous user without losing data.
- Consider enabling CAPTCHA/rate limits on anonymous sign-in to prevent abuse.

### 6.2 Tables

```sql
-- Player profile and settings
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  settings jsonb not null default '{}'::jsonb,
  total_stars int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Best result per level
create table public.level_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  level_id text not null,
  unlocked boolean not null default false,
  completed boolean not null default false,
  best_stars smallint not null default 0 check (best_stars between 0 and 3),
  best_score int not null default 0,
  attempts int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, level_id)
);

-- Achievements
create table public.player_achievements (
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_id text not null,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);
```

Level, tower, and enemy definitions stay in the app's JSON files, not in the database. This avoids extra queries and keeps the game working offline.

### 6.3 Row Level Security

```sql
alter table public.profiles enable row level security;
alter table public.level_progress enable row level security;
alter table public.player_achievements enable row level security;

create policy "own profile" on public.profiles
  for all to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "own progress" on public.level_progress
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "own achievements" on public.player_achievements
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
```

Anonymous users also use the `authenticated` role in Supabase, so these policies cover them. Index `user_id` columns (the primary keys already do for the composite tables).

### 6.4 Auto-create profile on signup

```sql
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
```

### 6.5 Security rules
- Frontend uses only the **anon (publishable) key**. It is safe in the browser *because* RLS is enabled on every table.
- The **service role key must never** be in frontend code, the repo, or `VITE_` env vars.
- Keep all schema changes as migration files in `supabase/migrations/`.
- Leaderboards are out of scope for v1. If added later, expose them through a view or function, since scores are client-reported and can be spoofed.

---

## 7. Supabase Setup Steps

1. Sign in at supabase.com and create a new **Project** (choose the region closest to your players, set a strong database password and save it in a password manager).
2. Open **SQL Editor** and run the schema, RLS, and trigger SQL from section 6. Better: install the Supabase CLI and keep these as migrations.
3. Go to **Authentication > Providers** and enable **Anonymous sign-ins**. Optionally enable Email (magic link) and a social provider.
4. Go to **Authentication > URL Configuration** and set the Site URL and redirect URLs (local dev URL plus your Cloudflare Pages URL and later your custom domain).
5. Go to **Project Settings > API** and copy the **Project URL** and **anon/publishable key**.
6. Create `.env.local` (git-ignored) with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Commit only `.env.example`.
7. Install `@supabase/supabase-js` and create a single client in `src/services/supabaseClient.ts`.
8. Test RLS: sign in as two different users and confirm neither can read the other's rows.

**Free-tier caution:** free projects can be **paused after a period of inactivity**. Because the game is local-first, players are unaffected, but sync will fail until you un-pause. Check current limits on Supabase's pricing page before launch.

---

## 8. Cloudflare Setup Steps

1. Create or sign in to your Cloudflare account and verify your email.
2. Push the project to a **GitHub repository**.
3. In the dashboard open **Workers & Pages > Create > Pages > Connect to Git**, authorize GitHub, and select the repo.
4. Build settings: framework preset **Vite** (or manual), build command `npm run build`, output directory `dist`.
5. Add environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) under **Settings > Environment variables** for Production and Preview.
6. Deploy. Every push to `main` deploys to production; every other branch gets a preview URL.
7. **Custom domain (optional):** Pages project > Custom domains > Set up a domain. If the domain's DNS is on Cloudflare this is automatic. HTTPS certificates are issued automatically.
8. Add a `public/_headers` file for caching:

```
/assets/*
  Cache-Control: public, max-age=31536000, immutable

/sw.js
  Cache-Control: no-cache

/manifest.webmanifest
  Cache-Control: no-cache
```

9. Add `public/_redirects` only if you add client-side routing (a single-scene Phaser game usually does not need it).
10. Add your Cloudflare URL to Supabase's allowed redirect URLs (step 4 of section 7).

**Performance:** Cloudflare serves Brotli/gzip automatically. Use hashed asset filenames (Vite does this), compress images (WebP/AVIF), use sprite atlases, and compress audio (Ogg/MP3 or AAC).

---

## 9. PWA and Mobile Installation

### 9.1 Components
- **Web App Manifest:** `name`, `short_name`, `start_url`, `display: "fullscreen"` (fallback `standalone`), `orientation: "landscape"`, `theme_color`, `background_color`, icons (192x192, 512x512, a maskable 512x512).
- **Service Worker:** generated by `vite-plugin-pwa` with Workbox. Precache the app shell, JS, CSS, sprites, audio, and level JSON. Use `registerType: 'prompt'` so players choose when to apply updates (avoids reloading mid-level).
- **Offline:** because the game is local-first and assets are precached, gameplay works with no connection. Sync runs when the network returns.
- **Installability requirements:** HTTPS, valid manifest with required icons, registered service worker.
- **Fullscreen experience:** hide browser chrome via display mode, disable pull-to-refresh and double-tap zoom (`touch-action: none`, `overscroll-behavior: none`), use `viewport-fit=cover` and safe-area insets, handle orientation changes, and use Phaser's `Scale.FIT` or `RESIZE` mode.

### 9.2 Installing on Android vs iPhone

| | Android (Chrome, Edge, Samsung Internet) | iPhone / iPad (Safari) |
|---|---|---|
| How | Browser shows an install prompt or menu option "Install app" / "Add to Home screen" | Tap **Share** then **Add to Home Screen** |
| Custom in-app install button | Yes, via the `beforeinstallprompt` event | No equivalent event; show a short instructions banner instead |
| Offline / service worker | Full support | Supported; installed PWAs behave better than Safari tabs |
| Orientation lock | Supported in installed/fullscreen mode | Not reliably supported; design a "please rotate" overlay |
| Storage | Generous | Stricter limits; Safari may evict data for sites not installed, so syncing to Supabase is valuable |
| Notes | Installed app appears in app drawer | Requires Safari-specific meta tags and an `apple-touch-icon` |

Include in `index.html`: `apple-touch-icon`, `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, and a theme-color meta tag.

---

## 10. Development Roadmap

Each phase ends with a summary of completed work, modified files, tests performed, and remaining tasks, and **I will wait for your approval before starting the next phase**.

### Phase 1: Project Initialization and Architecture
- **Objective:** A running, typed, linted skeleton.
- **Features:** Vite + TypeScript + Phaser setup, folder structure, ESLint/Prettier, Vitest, scene stubs (Boot, Preload, Menu), event bus, config loader.
- **Files:** `package.json`, `vite.config.ts`, `tsconfig.json`, `src/main.ts`, `src/core/*`, `src/scenes/*` (stubs), `.env.example`, `README.md`.
- **Dependencies:** `phaser`, `typescript`, `vite`, `vitest`, `eslint`, `prettier`.
- **Implementation notes:** Strict TypeScript, path aliases, a typed `EventBus`, a loader that validates JSON configs against types.
- **Testing:** Dev server runs, build succeeds, a sample unit test passes.
- **Done when:** `npm run dev` shows the menu scene and `npm run build` produces a clean bundle.

### Phase 2: Core Engine and Basic Gameplay
- **Objective:** One playable level with one tower and one enemy.
- **Features:** Tile map rendering, path following, one tower type, one enemy type, projectiles, coins, lives, win/lose.
- **Files:** `GameScene`, `PathSystem`, `Enemy`, `Tower`, `Projectile`, `EconomySystem`, basic `UIScene` HUD.
- **Dependencies:** Phase 1.
- **Implementation notes:** Fixed-timestep logic separated from rendering; object pools; grid-based placement validation.
- **Testing:** Unit tests for pathing, damage, and economy; manual play on desktop and a phone.
- **Done when:** A full round can be won or lost reliably at stable frame rate.

### Phase 3: Towers, Enemies, and Waves
- **Objective:** Content variety and a real wave system.
- **Features:** 4-5 tower types, 5-6 enemy types with abilities, upgrade paths, targeting modes, status effects, wave scheduler, speed controls and pause.
- **Files:** `towers.json`, `enemies.json`, `WaveSystem`, `TargetingSystem`, `CombatSystem`, `UpgradePanel`.
- **Dependencies:** Phase 2.
- **Implementation notes:** All stats come from JSON; effects (slow, splash, poison) as composable status objects.
- **Testing:** Unit tests for targeting, damage formulas, wave timing; balance playtests.
- **Done when:** New towers or enemies can be added by editing JSON only.

### Phase 4: Level Management and Progression
- **Objective:** A multi-level game with progression.
- **Features:** Level loader, 5+ levels, level select, locking/unlocking, star calculation, rewards, `LocalSaveRepo`.
- **Files:** `data/levels/*`, `LevelSelectScene`, `ProgressionSystem`, `SaveRepository`, `LocalSaveRepo`, `VictoryScene`, `DefeatScene`.
- **Dependencies:** Phase 3.
- **Implementation notes:** Versioned save format with migrations; saves validated on load.
- **Testing:** Save/load round trips, unlock logic, corrupted-save handling.
- **Done when:** Closing and reopening the browser preserves progress.

### Phase 5: UI and Visual Improvements
- **Objective:** Polished look and feel.
- **Features:** Final menus, settings, tooltips, particles, screen shake, damage numbers, audio, animations, responsive layouts, touch and keyboard controls.
- **Files:** `ui/*`, `SettingsScene`, `AudioSystem`, theme assets.
- **Dependencies:** Phase 4.
- **Implementation notes:** Scale manager configuration, safe-area handling, large touch targets (44px minimum), quality setting to reduce effects on low-end devices.
- **Testing:** Multiple viewport sizes, touch vs. mouse, low-end device check.
- **Done when:** UI is usable on a 360px-wide phone and a 4K monitor.

### Phase 6: Supabase Integration
- **Objective:** Cloud saves and optional accounts.
- **Features:** Supabase project and migrations, anonymous auth, `SupabaseSaveRepo`, `SyncService`, account linking, conflict resolution.
- **Files:** `supabase/migrations/*`, `supabaseClient.ts`, `AuthService`, `SupabaseSaveRepo`, `SyncService`.
- **Dependencies:** Phase 4, a configured Supabase project.
- **Implementation notes:** Sync on level completion and app start, not continuously; merge by taking the best stars/score per level; queue writes while offline.
- **Testing:** RLS verification with two users, offline-then-online sync, account linking.
- **Done when:** Progress follows the player across two devices and the game still works fully offline.

### Phase 7: PWA and Mobile Optimization
- **Objective:** Installable, offline-capable game.
- **Features:** Manifest, icons, service worker, update prompt, install button (Android), install instructions (iOS), fullscreen and orientation handling.
- **Files:** `manifest.webmanifest`, `registerSW.ts`, `installPrompt.ts`, icons, `vite.config.ts` updates.
- **Dependencies:** Phases 5 and 6.
- **Implementation notes:** Precache strategy, update flow that never interrupts a level, iOS meta tags.
- **Testing:** Lighthouse PWA audit, install on real Android and iPhone, airplane-mode playthrough.
- **Done when:** The app installs on both platforms and a level is playable offline.

### Phase 8: Cloudflare Deployment
- **Objective:** Automated production hosting.
- **Features:** GitHub repo, Pages project, env vars, `_headers`, preview deploys, optional custom domain.
- **Files:** `public/_headers`, CI notes in `DEPLOYMENT_GUIDE.md`, optional GitHub Action for lint/test.
- **Dependencies:** Phase 7.
- **Testing:** Push-to-deploy works, HTTPS active, headers correct, service worker updates after a new deploy.
- **Done when:** `main` pushes deploy automatically and the production URL passes the PWA audit.

### Phase 9: Testing, Performance, and Launch
- **Objective:** Release-ready quality.
- **Features:** Balance pass, bug fixes, bundle analysis, error logging, analytics-free privacy check, final docs.
- **Dependencies:** All prior phases.
- **Testing:** Cross-browser matrix (Chrome, Safari, Firefox, Edge; Android and iOS), performance profiling, accessibility pass, e2e smoke tests (Playwright).
- **Done when:** The launch checklist (section 14) is fully ticked.

---

## 11. Technical Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| iOS PWA quirks (no install event, orientation, storage eviction) | Poor iPhone experience | Test on real devices early; instructions banner; cloud sync |
| Mobile performance with many entities | Frame drops | Object pools, sprite atlases, capped particles, quality setting |
| Touch precision for tower placement | Frustration | Large hit areas, tap-to-select then confirm, snap-to-grid |
| Service worker caching old versions | Players stuck on stale builds | Prompt-based update flow, `no-cache` on `sw.js` |
| Save data corruption or version drift | Lost progress | Versioned saves, validation, backup of last good save |
| Client-reported scores can be spoofed | Cheating if leaderboards added | No leaderboards in v1; later use Edge Function validation |
| Supabase free project pausing | Sync downtime | Local-first design; monitor project; keep-alive only if needed |
| Game balance across levels | Too easy or too hard | Data-driven configs, playtest each level, tune in JSON |
| Scope creep | Delays | Strict phase gating; backlog for extras |

---

## 12. Security, Performance, and Cost

### Security
- RLS on every table, policies scoped to `auth.uid()`.
- Only the anon key in the client; service role key never in the repo or frontend.
- Validate and sanitize loaded saves; ignore unknown fields.
- Set security headers via `_headers` (e.g., `X-Content-Type-Options`, a restrictive `Content-Security-Policy` allowing your Supabase domain).
- Collect minimal personal data; if email linking is used, mention it in a short privacy note.

### Performance
- Code-split non-essential scenes, lazy-load later-level assets.
- Compress textures and audio; use atlases.
- Minimize DB calls: sync at level completion and app launch, batch writes, cache reads locally.
- Debounce settings writes.

### Offline
- Play from precached assets and local saves; queue sync operations and replay when online; show a small "offline" indicator, never a blocking error.

### Free-tier monitoring and future cost triggers
- Check Supabase usage (database size, monthly active users, egress) and Cloudflare Pages build counts periodically.
- Features that could introduce costs: global leaderboards with heavy reads, large user-generated content in storage, many Edge Function invocations, realtime/multiplayer, exceeding free MAU limits, a Supabase plan upgrade to avoid project pausing, and Cloudflare Workers beyond free request limits.
- Always confirm current free-tier limits on the official pricing pages before launch, as they change.

---

## 13. Initial Deliverables (After Your Approval)

Per your instructions, these documents will be created in the project root:

1. `PROJECT_REQUIREMENTS.md`
2. `TECHNICAL_ARCHITECTURE.md`
3. `IMPLEMENTATION_ROADMAP.md`
4. `DATABASE_SCHEMA.md`
5. `DEPLOYMENT_GUIDE.md`
6. `PROJECT_STRUCTURE.md`

This plan is the source material for those documents.

---

## 14. Launch Checklist

- [ ] All levels completable, balance reviewed
- [ ] Lighthouse PWA and performance checks pass
- [ ] Installs and runs offline on Android and iPhone
- [ ] RLS verified with multiple users
- [ ] No secrets in the repo or client bundle
- [ ] Production env vars set in Cloudflare
- [ ] HTTPS and headers verified
- [ ] Error handling for failed sync and corrupted saves
- [ ] README and docs complete

---

## 15. Decisions Needed From You

Please confirm or adjust before I begin Phase 1:

1. **Local-first with Supabase sync** (recommended), or Supabase-required from day one?
2. **Anonymous sign-in first**, with optional email/OAuth linking later (recommended)?
3. **Art direction:** placeholder shapes first, free asset packs, or custom art later?
4. **Orientation:** landscape-only (recommended) or support both?
5. **Custom domain** now or later?
6. **Initial scope:** is 5 levels, 4-5 towers, and 5-6 enemy types right for v1?

**Next step:** reply with approval or changes, and I will begin Phase 1.
