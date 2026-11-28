# 🎭 MAFIA — The Party Game

> A dark, mobile-first, feature-rich social deduction party game built with **React + TypeScript + Vite**.  
> Play with friends online, over hotspot, or pass one device around the room.

![Game Banner](https://img.shields.io/badge/Platform-Web%20%7C%20Android%20%7C%20iOS%20%7C%20Windows%20%7C%20Linux-blueviolet?style=for-the-badge)
![Stack](https://img.shields.io/badge/Stack-React%20%2B%20TypeScript%20%2B%20Vite-61dafb?style=for-the-badge)
![Multiplayer](https://img.shields.io/badge/Multiplayer-P2P%20WebRTC-orange?style=for-the-badge)
![Roles](https://img.shields.io/badge/Roles-22%20Unique-red?style=for-the-badge)

---

## 📖 What Is Mafia?

Mafia is a classic social deduction party game. Players are secretly assigned roles — some are innocent **Townspeople**, and some are **Mafia**. The game alternates between:

- 🌙 **Night** — the Mafia secretly eliminates a Townsperson (and other special roles act)
- ☀️ **Day** — everyone discusses, accuses, and votes to eliminate a suspect

The Town wins by eliminating all Mafia and Neutral killers. The Mafia wins by gaining majority control. Neutral roles have their own secret win conditions.

---

## ✨ Features

- 🎭 **22 unique roles** across Town, Mafia, and Neutral factions
- 🌐 **Real-time multiplayer** — play online OR over a local WiFi/hotspot via PeerJS WebRTC
- 📱 **Mobile-first UI** — responsive across phones, tablets, and desktops (`100dvh` safe-area support)
- 🃏 **Private role reveal** — 3D flip-card animation & Organizer cover flow for Local Pass & Play
- ⏱️ **Day timer & night timer** — configurable per game (including *No limit*)
- 🗳️ **Voting system** — nominations, live tallies, Mayor double-vote, hand-raise counter for local play
- 💀 **Role reveal on elimination** — configurable role reveal & Last Will
- 🏆 **7 win conditions** — Town, Mafia, Jester, Serial Killer, Arsonist, Executioner, Survivor
- 🎆 **Confetti win screen** — full role reveal for all players at end
- 📜 **Rules & Roles** screen — in-game reference with team filters
- 📋 **QR Code** in lobby — generated locally via `qrcode.react`
- 📲 **PWA ready** — `public/manifest.json` enables "Add to Home Screen" on mobile
- 🛠️ **Admin / Dev Panel** (`#/admin`) — dummy player generator, live game inspector, night/vote tester, role browser, exportable event log

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** 18+ (tested with Node v24)

### Run Locally
```bash
npm install
npm run dev
```

### Production Build & Preview
```bash
npm run build
npm run preview
```

---

## 🎮 How to Play

### Option 1 — One Device (Local Pass & Play)
> Best for: a group sitting together in a circle, with one person acting as the Organizer

1. Open the app and tap **Local / Pass & Play**
2. Add players (minimum 5, maximum 20 — saved to `localStorage`)
3. Enter the Organizer/Narrator name and configure roles & settings
4. The Organizer calls each player privately using the **Role Cover** screen to view their card
5. During the Night, the Organizer follows the narrator prompts (*"open your eyes"* / *"close your eyes"*); during the Day, tallies hand-raise votes on-screen

---

### Option 2 — Hotspot / Local WiFi
> Best for: everyone in the same room, each with their own device

1. **Host:** Turn on Mobile Hotspot (or use your home WiFi)
2. **All players:** Connect to the same WiFi/hotspot and open the hosted app URL
3. **Host:** Tap **Host Online Game** → configure → **Create Game Room** → share the **6-character Room Code** or QR code
4. **Other players:** Tap **Join Online Game** → enter the code
5. Once at least 5 players join, host taps **Start Game**

---

### Option 3 — Online (Internet)
> Best for: playing with people in different locations

Same as Option 2 — uses **WebRTC peer-to-peer** connections via `peerjs` with no custom backend or account required.

---

## 🎭 All 22 Roles

### 🏘️ Town
| Role | Icon | Ability |
|------|------|---------|
| **Villager** | 🏘️ | No special power — but your vote matters! |
| **Detective** | 🔍 | Investigate one player each night — learn if they're Town or Mafia |
| **Doctor** | 🏥 | Protect one player each night from being killed (1 self-heal allowed) |
| **Sheriff** | ⭐ | Once per game: shoot a player during the day. If Mafia/SK → they die. If innocent → you both die (when Sheriff's Badge is enabled) |
| **Mayor** | 🎖️ | Your vote counts as 2 during day voting |
| **Bodyguard** | 🛡️ | Guard someone at night — if they're attacked, you die instead |
| **Vigilante** | 🏹 | Shoot one player at night. If innocent, you die from guilt next night |
| **Escort** | 💃 | Roleblock a player — they cannot use their night ability |
| **Spy** | 🕵️ | Bug/watch a player at night |
| **Rambo** | 💥 | Once per game: shoot a player at night (1 bullet) |
| **Lover** | 💕 | Share a soulbound connection. If one Lover dies, the other dies instantly |
| **Saint** | 🕊️ | If the Town votes you out, everyone who voted for you dies instantly |

### 🔪 Mafia
| Role | Icon | Ability |
|------|------|---------|
| **Mafioso** | 🔪 | Votes with the team to kill a Town player each night |
| **Godfather** | 🎩 | Mafia leader — **appears innocent** to the Detective |
| **Consort** | 🌹 | Roleblocks a player at night |
| **Consigliere** | 📋 | Investigates a player and learns their **exact role** |
| **Framer** | 🖼️ | Frame a player so they appear guilty to the Detective that night |

### ⚖️ Neutral
| Role | Icon | Win Condition |
|------|------|--------------|
| **Jester** | 🃏 | **Win by getting voted out** by the Town |
| **Serial Killer** | 🗡️ | Kill one player each night — win by being the **last one standing** |
| **Executioner** | ⚔️ | Get your **assigned target lynched** |
| **Survivor** | 🧲 | Survive to the end using 4 bulletproof vests |
| **Arsonist** | 🔥 | Douse players in gasoline, or ignite all doused players to be the **last standing** |

---

## 📁 Project Structure

```
Mafia Party Game/
├── index.html                    ← Vite entry HTML
├── package.json                  ← Dependencies (react, peerjs, qrcode.react, vite, typescript)
├── tsconfig.json                 ← TypeScript configuration (strict mode, @/* path alias)
├── vite.config.ts                ← Vite configuration
├── public/
│   └── manifest.json             ← PWA manifest
├── src/
│   ├── main.tsx                  ← React entry point & global CSS imports
│   ├── App.tsx                   ← Root router (#/admin vs 15 game screens)
│   ├── types/
│   │   └── game.ts               ← Strict TypeScript types & NetworkMessage union
│   ├── engine/
│   │   ├── roles.ts              ← All 22 role definitions, presets, settings config, deck helpers
│   │   ├── game.ts               ← Pure game engine (zero DOM dependencies)
│   │   └── network.ts            ← PeerJS WebRTC P2P wrapper
│   ├── hooks/
│   │   └── useCountdownTimer.ts  ← Reusable phase timer hook (0 = No limit)
│   ├── context/
│   │   ├── UIContext.tsx         ← Theme toggle, toast queue, declarative modals
│   │   └── GameContext.tsx       ← Screen routing, local/online flows, PeerJS handlers
│   ├── components/               ← Shared UI (Confetti, Modal, Particles, RoleCard, RoleToggleGrid, SettingsGrid, ThemeToggle, ToastContainer)
│   ├── screens/                  ← All 15 game screens (Loading → Home → Setup/Local/Join → Lobby → RoleCover/Reveal → Night → Dawn → Day → Vote → Elimination → Win → Rules)
│   ├── admin/
│   │   └── AdminPanel.tsx        ← 6-tab Developer / Admin Panel (#/admin)
│   └── styles/                   ← Modular CSS (variables, base, components, screens, animations, admin)
├── README.md                     ← This file
└── .agents/skills/mafia-game/
    └── SKILL.md                  ← AI agent knowledge base for this project
```

---

## 🧩 Extending the Game

### Adding a New Role
1. Add the role key to `RoleId` (and `NightActionType` if needed) in `src/types/game.ts`.
2. Add the role definition to `ROLES`, `ROLE_ORDER`, and `ROLE_PRESETS` in `src/engine/roles.ts`.
3. If it has a night action, add it to `roleActionOrder` in `startNight()` and handle it in `resolveNightActions()` in `src/engine/game.ts`.
4. The setup grids and Rules screen auto-populate from `ROLES` and `ROLE_ORDER`.

### Adding a New Screen
1. Add the screen ID to `ScreenId` in `src/types/game.ts`.
2. Create `src/screens/MyScreen.tsx` using `.screen` / `.active`.
3. Mount it inside `src/App.tsx` and route to it via `showScreen()` in `src/context/GameContext.tsx`.

### Changing Colors
Edit the CSS custom properties in `src/styles/variables.css` (`--primary`, `--secondary`, etc.).

---

## 🛠️ Admin / Developer Panel

Navigate to `#/admin` (or click **🛠️ Admin / Dev** on the Home screen) to open `AdminPanel.tsx` with 6 tabs:
- **Player Setup** — generate dummy players (Classic / Medieval / Mystery / Random), configure roles, quick-start games
- **Live Players** — inspect state, kill/revive, swap roles, shuffle roles
- **Night Tester** — submit any actor → target night action and inspect resolved results
- **Vote Tester** — cast votes, view tallies, resolve or eliminate directly
- **Role Browser** — browse and filter all 22 roles
- **Event Log** — color-coded log exportable to `.txt`

---

## 🛠️ Tech Stack

| Technology | Purpose |
|-----------|---------|
| **React 18 + TypeScript** | Component UI & strict type safety |
| **Vite 6** | Fast dev server & production bundler |
| **PeerJS** | Real-time P2P WebRTC multiplayer |
| **qrcode.react** | Instant QR code generation in lobby |
| **Modular CSS** | Dark-luxury themeable design system & animations |
| **PWA Manifest** | Installable on mobile like a native app |
