---
name: mafia-game
description: >
  Deep knowledge of the Mafia Party Game project located at "D:\AI Test\Mafia Party Game".
  Activate this skill when the user asks to modify, extend, debug, or add features to this game.
  Covers architecture, file responsibilities, data flow, role system, multiplayer networking,
  game state machine, UI screen flow, and how to safely add new roles or features.
---

# Mafia Party Game — Agent Knowledge Base

## Project Location
```
D:\AI Test\Mafia Party Game\
```

## Technology Stack
- **React 18 + TypeScript + Vite 6** (`npm run dev`, `npm run build` -> `tsc -b && vite build`)
- **PeerJS (`peerjs`)** — WebRTC peer-to-peer multiplayer (bundled npm dependency)
- **QRCode (`qrcode.react`)** — QR code generation in lobby (`QRCodeCanvas`)
- **Modular Custom CSS** (`src/styles/*`) — Dark-luxury theme preserving exact class structure (no Tailwind)
- **Google Fonts** — Cinzel (display), Inter (body), Playfair Display (accent)
- **PWA** — `public/manifest.json` enables "Add to Home Screen" on mobile

---

## File Map & Responsibilities

### Root & Entry Points
- `index.html` — Vite entry HTML, loads Google Fonts and restores `light-theme` from `localStorage` before paint
- `package.json` — Scripts (`dev`, `build`, `preview`) and dependencies (`react`, `react-dom`, `peerjs`, `qrcode.react`, `typescript`, `vite`)
- `tsconfig.json` — Strict TypeScript with `@/*` alias pointing to `src/*`
- `src/main.tsx` — Imports modular CSS (`variables.css`, `base.css`, `components.css`, `screens.css`, `animations.css`) and mounts `<App />`
- `src/App.tsx` — Wraps app in `<UIProvider>` and `<GameProvider>`, routes `#/admin` to `<AdminPanel />` or renders `<Particles />`, `<ThemeToggle />`, all 15 screens, `<ToastContainer />`, and `<Modal />`

---

### `src/types/game.ts`
Strict domain and protocol types:
- `Team`, `RoleId` (22 roles), `NightActionType`, `GamePhase`, `ScreenId` (15 screens), `WinType`, `EliminationCause`
- `RoleDefinition`, `RoleConfig`, `LobbyPlayer`, `Player`, `GameSettings`
- `NightAction`, `NightActorEntry`, `InvestigationResult`, `NightResults`, `LogEntry`, `GameState`
- `NetworkMessage` — discriminated union covering all 16 P2P message types (`player_join`, `player_left`, `lobby_update`, `game_start`, `your_role`, `night_start`, `night_action_submitted`, `day_start`, `nomination`, `nomination_update`, `vote_start`, `vote_cast`, `vote_update`, `elimination`, `no_verdict`, `win`)

---

### `src/engine/roles.ts`
**Single source of truth for all 22 game roles, presets, and settings.**
- `ROLES: Record<RoleId, RoleDefinition>`
- `ROLE_ORDER: RoleId[]`
- `ROLE_PRESETS: Record<number, RoleConfig>` (5 to 16 players)
- `SETTINGS_CONFIG` & `DEFAULT_GAME_SETTINGS`
- Helpers: `getRoleById()`, `getRolesByTeam()`, `buildRoleDeck()`, `shuffleDeck()`, `getPresetForCount()`, `balanceVillagers()`

---

### `src/engine/game.ts`
**Pure game engine — zero DOM or React dependencies.**
Exports both named functions and a `Game` compatibility object (used by `AdminPanel.tsx`).
- `setLogListener(listener)` — injectable log callback for React contexts / AdminPanel
- `initGame(players, settings, roleConfig)` — builds/shuffles deck, initializes `vests`/`usesLeft`/`selfHealUsed`, assigns `executionerTarget` to a random Town player
- `startNight()` — groups Mafia into one `mafia_kill` team action and queues `roleActionOrder`:
  `['escort', 'consort', 'framer', 'consigliere', 'serialKiller', 'arsonist', 'doctor', 'bodyguard', 'vigilante', 'rambo', 'detective', 'spy', 'survivor']`
- `resolveNightActions()` — exact resolution order:
  1. Roleblocks (`escort`, `consort`) respecting `immuneToRoleblock`
  2. Survivor vest activation
  3. Mafia kill + death note
  4. Serial Killer kill + death note
  5. Vigilante kill (`usesLeft--`, sets `vigilanteGuilt` if target is Town)
  6. Rambo kill (`usesLeft--`)
  7. Arsonist douse or ignite
  8. Framer target marking
  9. Doctor heal (1-time self-heal guard)
  10. Bodyguard interception (Bodyguard dies instead of target)
  11. Apply casualties + Vigilante guilt death
  12. Detective investigation (`godfather` -> `town`, `serialKiller` -> `mafia`, framed -> `mafia`)
  13. Consigliere exact role check
- `startDay()`, `nominatePlayer()`, `castVote()` (Mayor = 2x vote weight), `abstainVote()`, `resolveVote()`
- `eliminatePlayer(id, cause)` — handles Lover heartbreak chain, Saint voter retribution, Jester `voted_out` win, Executioner target `voted_out` win
- `sheriffShoot(shooterId, targetId)` — kills Mafia/SK/Arsonist cleanly; kills both target and Sheriff if innocent (when `sheriffBadge` is enabled)
- `checkWinCondition()` — checks pre-set winner, Serial Killer, Arsonist, Mafia >= non-Mafia, Town, Survivor

---

### `src/engine/network.ts`
**P2P multiplayer layer — typed wrapper around `peerjs`.**
- `Network.init(onMessage)`
- `Network.createRoom(callback)` — host creates peer `mafia-room-{CODE}` (6-char non-ambiguous code, auto-regenerates on `unavailable-id`)
- `Network.joinRoom(code, playerName, callback)` — client connects to host peer
- `Network.send(peerId, data)`, `Network.broadcast(data, excludeId)`, `Network.sendToHost(data)`, `Network.disconnect()`

---

### `src/hooks/` & `src/context/`
- `src/hooks/useCountdownTimer.ts` — Reusable countdown hook supporting `0` = No Limit (`formatTimer`)
- `src/context/UIContext.tsx` — Theme (`dark` / `light`), toast queue (`default | success | error | warning`), declarative `ModalConfig`
- `src/context/GameContext.tsx` — Central state machine managing:
  - `currentScreen` (auto-advances `screen-loading` -> `screen-home` after 2.2s)
  - Online host/client PeerJS message handling
  - Local Pass & Play (`localRoster` in `localStorage`, Role Cover State A/B, Night Narrator `pre`/`action`/`post`/`done`, hand-raise vote counter)
  - Day/Night countdown timers and `beforeunload` reload guard

---

### `src/components/` & `src/screens/`
- **Shared Components**: `Confetti`, `Modal`, `Particles`, `RoleCard`, `RoleToggleGrid`, `SettingsGrid`, `ThemeToggle`, `ToastContainer`
- **15 Screens** (each renders `<section id="screen-..." className="screen active?">`):
  1. `LoadingScreen.tsx` (`.loader-wrap`, `.loader-moon`, `.loader-text`, `.loader-bar`, `.loader-fill`)
  2. `HomeScreen.tsx` (`.bg-overlay`, `.home-content`, `.logo-area`, `.moon-icon`, `.game-title`, `.home-buttons`, `.btn-local.glow-local`)
  3. `SetupScreen.tsx` (Online host setup)
  4. `LocalSetupScreen.tsx` (2-step: Step 1 Players min 5 max 20 -> Step 2 Organizer name, Roles, Settings)
  5. `JoinScreen.tsx`
  6. `LobbyScreen.tsx` (Room code + `QRCodeCanvas` + player slots)
  7. `RoleCoverScreen.tsx` (Local Organizer State A/B/Done)
  8. `RoleRevealScreen.tsx` (3D flip card + Mafia/Lover/Executioner hints)
  9. `NightScreen.tsx` (Local narrator steps + ActionPanel; Online client action or wait)
  10. `DawnScreen.tsx` (Overnight news, death notes, private investigations)
  11. `DayScreen.tsx` (Day timer, alive grid, nominations, Roles in Play modal, Sheriff shoot, game log)
  12. `VoteScreen.tsx` (Local +/- hand-raise counters; Online candidate select + auto-resolve + host Force End)
  13. `EliminationScreen.tsx`
  14. `WinScreen.tsx` (Confetti + winners + all roles revealed)
  15. `RulesScreen.tsx` (4 tabs + team role filter)

---

### `src/styles/` & `src/admin/AdminPanel.tsx`
- `variables.css`, `base.css`, `components.css`, `screens.css`, `animations.css` — All screens must use the exact CSS classes defined here (e.g., `.back-btn`, `.setup-section`, `.home-buttons`, `.loader-wrap`).
- `admin.css` — **All admin styles MUST remain scoped inside `.admin-root`** with no global `:root` or `*` resets, so opening `#/admin` never leaks styles into the main game.
- `src/admin/AdminPanel.tsx` — 6-tab developer panel (`setup`, `players`, `night`, `vote`, `roles`, `log`) accessible at `#/admin`.

---

## Important Patterns & Gotchas
1. **CSS Class Parity**: `screens.css` and `base.css` style specific class names (`.loader-wrap`, `.home-content`, `.back-btn`, `.setup-section`, `.recommended-roles`, `.vote-actions`, etc.). Always verify class names exist in `src/styles/` when editing screens.
2. **Mobile-First Viewport**: `.home-content` uses `min-height: 100dvh` with `100vh` fallback, safe-area padding, and fluid `clamp()` typography.
3. **Adding a New Role**:
   - Add to `RoleId` in `src/types/game.ts`
   - Add definition to `ROLES`, `ROLE_ORDER`, `ROLE_PRESETS` in `src/engine/roles.ts`
   - Handle any night action in `src/engine/game.ts` (`startNight()` & `resolveNightActions()`)
4. **Adding a New Win Condition**:
   - Update `WinType` in `src/types/game.ts`
   - Update `checkWinCondition()` in `src/engine/game.ts`
   - Add display entry to `WIN_DATA` in `src/context/GameContext.tsx`
