# INVESTMENT BANKER

> *"The deal never sleeps. Neither will you."*

A browser-based, first-person **survival RPG** set on the 47th floor of Goldman & Blackstone Investment Bank. You play as a newly hired analyst navigating the brutalist world of high finance — completing deals, managing your mental health, and clawing your way toward promotion before the burnout grinds you to dust.

---

## How to Run

> **Important:** The game uses ES Modules (`<script type="module">`), which require an HTTP server. Opening `index.html` directly as a `file://` URL will **not** work.

**Option 1 — Python (built-in, no install)**
```bash
cd /path/to/this-repo
python -m http.server 8000
# then open http://localhost:8000
```

**Option 2 — Node.js**
```bash
npx serve .
# then open the URL it prints
```

**Option 3 — VS Code**
Install the [Live Server](https://marketplace.visualstudio.com/items?itemName=ritwickdey.LiveServer) extension, right-click `index.html` → *Open with Live Server*.

**Option 4 — Any static file server**
The game is pure HTML/CSS/JS with zero dependencies or build steps. Drop the files anywhere that serves static content (GitHub Pages, Netlify, Vercel, etc.).

---

## Controls

| Key | Action |
|-----|--------|
| `W A S D` | Move through the office |
| `Mouse` | Look / aim (click to capture mouse) |
| `E` | Interact with objects and people |
| `Tab` | Open Skill Tree |
| `M` | Open Task List |
| `P` | Pause |
| `Space` | Advance dialogue |
| `Escape` | Release mouse / close overlays |

---

## The Game

### Story
It's Monday morning. You've just been hired as a first-year analyst at Goldman & Blackstone. You have 47 emails and you've been here 11 minutes. Somewhere on this floor, a Managing Director is already disappointed in you.

Navigate the 3D office. Complete deals. Survive.

### The Burnout Meter
Your primary resource is your **Burnout meter** (0–100%). It rises from:
- Missed deadlines
- 3am calls from the MD demanding revisions
- Screaming in conference rooms
- Errors sent to clients
- Colleagues stealing credit for your work

It falls from:
- Completing tasks on time
- Coffee (floor 18)
- Deal closings
- Rare moments of genuine feedback

Hit **100% and you quit** — resignation email sent at 3:47am. Game over.

### Goal: Get Promoted
Survive long enough to earn the title of **Associate**. The promotion triggers when you reach:
- **Level 6** with the required task completion count
- High enough modeling and valuation stats

When conditions are met, the elevator on floor 47 becomes your exit.

---

## Cognitive Puzzles

Tasks assigned by the bank are solved through four puzzle types:

### 📊 DCF Model
Build a Discounted Cash Flow model for a real target company (Hartman Industries, Nexus Capital, SunBridge Infrastructure). Fill in revenue growth rates, EBITDA margins, WACC, and terminal growth rate. The system calculates NPV and grades you against the correct answer.

### 📧 Email Triage
Sort and respond to a full inbox. Choose the correct response to MD, VP, and client emails — wrong responses damage relationships and raise burnout. Unanswered urgent emails cost you more.

### 📋 Pitch Deck Assembly
Arrange scrambled pitch deck slides into the correct order using drag-and-drop. Full M&A pitchbooks and IPO roadshows with 10 slides each.

### 🤝 MD Interrogation
Rapid-fire finance Q&A standing at the whiteboard. Walk me through a DCF. What's the difference between enterprise value and equity value? How do you value a company with negative EBITDA? Answer correctly under a countdown timer.

---

## Skill Tree

Spend skill points (earned on level-up) across three branches. Skills have prerequisites and unlock chain upgrades.

```
TECHNICAL            SOCIAL               SURVIVAL
───────────────      ────────────────     ──────────────────
Spreadsheet          Business Card        Double Espresso
Monkey               ↓                    ↓
↓                    Drinks Circuit       Intravenous Drip
Excel Wizard         ↓                    ↓
↓                    Deal Maker           Caffeine Ascendant
Model Builder
                     Yes Man              Thick Skin
Comp Sets 101        ↓                    ↓
↓                    Status Update Pro    Dead Inside
DCF Fundamentals     ↓                    ↓
↓                    Trusted Advisor      Goldman Mindset
Fairness Opinion
                                          Fake It
Slide Drone                               ↓
↓                                         Make It
Pixel Pusher
↓
Pitchbook Pro
```

---

## Characters

| Name | Title | Notes |
|------|-------|-------|
| **Richard Harrington** | Managing Director | Will email you at 3am. Rarely says anything positive. Once said "fine" — analysts still talk about it. |
| **Jessica Chen** | Vice President | Your direct supervisor. Competent, occasionally human. |
| **Tom Briggs** | Second-Year Analyst | Ordered Thai food once. It was the best moment of the year. |
| **Kim Park** | Associate | Will take credit for your work. Will deny this. |

---

## Tech Stack

| Area | Technology |
|------|-----------|
| Rendering | HTML5 Canvas 2D — custom DDA raycasting engine |
| Game Logic | Vanilla ES2022 JavaScript (ES Modules) |
| Styling | Pure CSS3 with custom properties |
| Fonts | Google Fonts: Share Tech Mono, Rajdhani |
| Dependencies | **None** — zero npm packages, no build step |

The raycaster uses the same algorithm as classic first-person shooters (Wolfenstein 3D, Doom): for each screen column, a ray is cast using Digital Differential Analysis (DDA) to find the nearest wall, then a textured wall slice is drawn. All textures and NPC sprites are **procedurally generated** at runtime — no image files needed.

---

## File Structure

```
├── index.html              # Entry point and all UI screens
├── css/
│   └── style.css           # Dark corporate aesthetic, all UI
└── js/
    ├── main.js             # Game orchestrator, scene transitions
    ├── gameState.js        # Central state, event bus
    ├── engine/
    │   ├── renderer.js     # Raycasting engine + procedural textures
    │   ├── input.js        # Keyboard, mouse (pointer lock)
    │   └── map.js          # 24×20 office map + interactables
    ├── game/
    │   ├── character.js    # Stats, XP, skill tree data
    │   ├── burnout.js      # Burnout system + 16 named events
    │   ├── tasks.js        # Task queue + scheduling
    │   ├── clock.js        # Simulated game time
    │   └── events.js       # Random event engine
    ├── scenes/
    │   ├── interview.js    # Character creation interview
    │   └── office.js       # 3D office navigation + NPCs
    ├── puzzles/
    │   ├── dcf.js          # DCF model puzzle
    │   ├── email.js        # Email triage puzzle
    │   ├── pitch.js        # Pitch deck ordering puzzle
    │   └── meeting.js      # MD interrogation Q&A
    └── ui/
        ├── hud.js          # HUD, skill tree canvas, overlays
        └── dialog.js       # Portrait + text + choices system
```

---

## Browser Compatibility

Tested in modern Chromium and Firefox. Requires:
- ES2022 (modules, optional chaining)
- Pointer Lock API (for mouse look)
- HTML5 Canvas 2D

---

*Built with no frameworks, no dependencies, no mercy.*
