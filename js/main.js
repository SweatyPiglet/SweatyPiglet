/**
 * INVESTMENT BANKER — Main Entry Point
 * Orchestrates all game systems: intro, interview, 3D office, puzzles, events.
 */

import { GameState }      from './gameState.js';
import { Renderer }       from './engine/renderer.js';
import { InterviewScene } from './scenes/interview.js';
import { OfficeScene }    from './scenes/office.js';
import { DialogSystem, drawPortrait } from './ui/dialog.js';
import { HUD, SkillTreeUI } from './ui/hud.js';
import { DCFPuzzle }      from './puzzles/dcf.js';
import { EmailPuzzle }    from './puzzles/email.js';
import { PitchPuzzle }    from './puzzles/pitch.js';
import { MeetingPuzzle }  from './puzzles/meeting.js';

// ── NPC dialogue configs tied to event system ──────────────────────
const NPC_DIALOGS = {
  'md-harrington': {
    avatar: 'md',
    speaker: 'Richard Harrington',
    speakerTitle: 'Managing Director',
    defaultLines: [
      '"Is there something you need?"',
      'He doesn\'t look up from his Bloomberg terminal.',
      '"The Hartman comps need to be updated. Get it done."',
    ],
    choices: [],
  },
  'vp-chen': {
    avatar: 'vp',
    speaker: 'Jessica Chen',
    speakerTitle: 'Vice President',
    defaultLines: [
      '"How are things going? Keeping up with the workload?"',
      '"Good. Let me know if you need anything."',
      'She doesn\'t wait for an answer.',
    ],
    choices: [],
  },
  'analyst-tom': {
    avatar: 'analyst',
    speaker: 'Tom Briggs',
    speakerTitle: 'Second-Year Analyst',
    defaultLines: [
      '"Hey. How are you holding up?"',
      '"Year one is rough. It gets... different."',
      '"Not better necessarily. Just different."',
    ],
    choices: [],
  },
  'associate-kim': {
    avatar: 'associate',
    speaker: 'Kim Park',
    speakerTitle: 'Associate',
    defaultLines: [
      '"You settling in okay?"',
      '"If you have questions about how things work around here, ask me."',
      '"Well. Some questions."',
    ],
    choices: [],
  },
};

// Interactable type → dialog/action content
const INTERACTABLE_ACTIONS = {
  'desk': {
    label: 'Open Work Terminal',
    action: 'open-desk',
  },
  'coffee': {
    label: 'Drink Coffee',
    action: 'drink-coffee',
    lines: [
      'You pour a double espresso.',
      'The machine gurgles ominously.',
      'It tastes like burnt ambition.',
    ],
    burnoutEvent: 'coffee',
  },
  'printer': {
    label: 'Retrieve Printout',
    action: 'printer',
    lines: [
      'You retrieve 47 pages of the pitch deck.',
      'One page is blank. You don\'t know which one.',
      'You staple them anyway.',
    ],
  },
  'whiteboard': {
    label: 'Study the Whiteboard',
    action: 'whiteboard',
    lines: [
      'The whiteboard is covered in a DCF model.',
      'Someone has drawn a smiley face in the terminal value formula.',
      '"They\'re right, financially."',
    ],
  },
  'poster': {
    label: 'Read Poster',
    action: 'poster',
    lines: [
      '"SYNERGY."',
      'Below it: a stock photo of people in suits shaking hands.',
      'You feel nothing.',
    ],
  },
  'conference': {
    label: 'Enter Conference Room',
    action: 'conference',
    lines: [
      'The War Room. Glass walls, whiteboards, cold coffee.',
      'Three pitch decks are stacked on the table.',
      'Someone has left a half-eaten granola bar.',
      'The slide on the projector says "HIGHLY CONFIDENTIAL."',
    ],
  },
  'conference-md': {
    label: 'Enter MD Conference Room',
    action: 'conference-md',
    lines: [
      'The MD Conference Room.',
      'It is 23% better than the other conference room. You can tell.',
      'Harrington\'s reading glasses are on the table.',
      'You back out slowly.',
    ],
  },
  'office-md': {
    label: "Knock on Harrington's Door",
    action: 'npc-dialog',
    npcId: 'md-harrington',
  },
  'office-vp': {
    label: "Knock on Chen's Door",
    action: 'npc-dialog',
    npcId: 'vp-chen',
  },
  'elevator': {
    label: 'Take Elevator',
    action: 'elevator',
  },
};

class Game {
  constructor() {
    this.gs       = new GameState();
    this.dialog   = new DialogSystem();
    this.office   = null;
    this.interview = null;
    this._currentPuzzle = null;

    this._bindIntroButtons();
    this._bindHUDButtons();
    this._bindGameStateEvents();
    this._bindInputEvents();

    // Start the intro animation loop
    this._animateIntro();
  }

  // ── INTRO ──────────────────────────────────────────────────────
  _animateIntro() {
    const canvas = document.getElementById('intro-canvas');
    const tick   = (ts) => {
      if (document.getElementById('intro-screen')?.style.display !== 'none') {
        Renderer.drawIntroScene(canvas, ts);
        requestAnimationFrame(tick);
      }
    };
    requestAnimationFrame(tick);
  }

  _bindIntroButtons() {
    document.getElementById('btn-new-game').addEventListener('click', () => {
      this._startInterview();
    });

    document.getElementById('btn-how-to-play').addEventListener('click', () => {
      document.getElementById('intro-screen').style.display  = 'none';
      document.getElementById('howto-screen').style.display  = 'flex';
    });

    document.getElementById('btn-back-from-howto').addEventListener('click', () => {
      document.getElementById('howto-screen').style.display  = 'none';
      document.getElementById('intro-screen').style.display  = 'flex';
      this._animateIntro();
    });
  }

  // ── INTERVIEW ──────────────────────────────────────────────────
  _startInterview() {
    document.getElementById('intro-screen').style.display = 'none';
    document.getElementById('interview-screen').style.display = 'flex';

    this.interview = new InterviewScene((result) => {
      this.gs.applyCharacterCreation(result);
      this._startGame();
    });
  }

  // ── GAME START ─────────────────────────────────────────────────
  async _startGame() {
    document.getElementById('interview-screen').style.display = 'none';
    this.gs.phase = 'playing';

    // Create and start office scene
    this.office = new OfficeScene(this.gs);
    this.office.start();

    // First day intro dialog
    await this._firstDayIntro();

    // Initial tasks
    this.gs.tasks.onNewDay(1);

    // Start game loop
    this._gameLoop();
  }

  async _firstDayIntro() {
    this.gs.dialogOpen = true;
    await this.dialog.showDialog({
      avatar: 'analyst',
      speaker: 'Narrator',
      speakerTitle: 'Day 1, 9:00 AM',
      lines: [
        'Monday morning. Goldman & Blackstone, 47th floor.',
        'The trading floor hum of a thousand spreadsheets.',
        'You are a first-year analyst. This is your desk.',
        'Your inbox has 47 emails. You have been here 11 minutes.',
        'Somewhere, a managing director is already disappointed in you.',
        'Welcome to investment banking.',
      ],
    });

    await this.dialog.showDialog({
      avatar: 'vp',
      speaker: 'Jessica Chen',
      speakerTitle: 'VP — Investment Banking Division',
      lines: [
        `${this.gs.character.name}? Good. I\'m Jessica Chen, your supervising VP.`,
        'Harrington will want to meet you later. Don\'t mention your GPA. He doesn\'t care.',
        'Your tasks are in the system. Start with the Hartman CIM. It\'s due Wednesday.',
        'Coffee machine is on floor 18. Don\'t use the good pods — those are Harrington\'s.',
        'Any questions?',
        '...',
        'Good. There are no dumb questions here. Just slow ones.',
      ],
      choices: [
        { text: '"I\'m ready. Where do I start?"' },
        { text: '"What are the hours like, realistically?"' },
      ],
    });

    this.gs.dialogOpen = false;
    HUD.notify('Tasks assigned — check the panel on the right.', 'info');
  }

  // ── GAME LOOP ──────────────────────────────────────────────────
  _gameLoop() {
    let lastTs = performance.now();
    const loop = (ts) => {
      if (this.gs.phase !== 'playing') return;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      this.gs.tick(dt);

      // Check for pending events
      if (!this.gs.dialogOpen && !this.gs.puzzleOpen && this.gs.events.hasPending()) {
        const ev = this.gs.events.dequeue();
        this._fireEvent(ev);
      }

      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  // ── EVENTS ─────────────────────────────────────────────────────
  async _fireEvent(ev) {
    this.gs.dialogOpen = true;

    // Apply initial burnout
    if (ev.burnoutDelta !== 0) {
      this.gs.burnout.applyRaw(ev.burnoutDelta, ev.id);
    }

    // NPC avatar lookup
    const avatarMap = {
      'md-harrington':    'md',
      'vp-chen':          'vp',
      'analyst-tom':      'analyst',
      'associate-kim':    'associate',
    };

    const avatar = ev.speaker ? (avatarMap[ev.speaker] || 'analyst') : 'narrator';
    const npcDef = ev.speaker ? (NPC_DIALOGS[ev.speaker] || {}) : {};

    const choice = await this.dialog.showDialog({
      avatar:       avatar,
      speaker:      npcDef.speaker || ev.title || 'Event',
      speakerTitle: npcDef.speakerTitle || '',
      lines:        ev.lines,
      choices:      ev.choices?.map(c => ({ text: c.text })) || [],
    });

    if (choice && ev.choices) {
      const idx = ev.choices.findIndex(c => c.text === choice.text);
      if (idx >= 0) {
        const outcome = ev.choices[idx];
        if (outcome.burnout) this.gs.burnout.applyRaw(outcome.burnout);
        if (outcome.xp) {
          const xpEvs = this.gs.character.gainXP(outcome.xp);
          for (const e of xpEvs) if (e.type === 'level-up') this._onLevelUp(e);
        }
      }
    }

    this.gs.dialogOpen = false;
  }

  _bindGameStateEvents() {
    this.gs.on('burnout-event', (ev) => {
      if (!ev) return;
      const type = ev.delta > 0 ? 'bad' : 'good';
      HUD.notify(ev.label || 'Burnout changed', type);
    });

    this.gs.on('task-failed', (task) => {
      this.gs.burnout.applyRaw(task.burnoutIfMissed, 'Missed deadline');
      HUD.notify(`DEADLINE MISSED: ${task.name}`, 'bad');
    });

    this.gs.on('task-complete', ({ task, xp, score }) => {
      HUD.notify(`Task complete: ${task.name} (+${xp} XP)`, 'good');
    });

    this.gs.on('level-up', (ev) => this._onLevelUp(ev));

    this.gs.on('new-day', ({ day }) => {
      HUD.notify(`Day ${day} — morning. Another day, another deal.`, 'info');
    });

    this.gs.on('game-over', ({ type }) => {
      this._gameOver(type);
    });

    this.gs.on('promotion-ready', () => {
      this._triggerPromotion();
    });
  }

  _onLevelUp({ level }) {
    HUD.notify(`Level up! Now Level ${level} — +1 Skill Point`, 'good');
    this.gs.dialogOpen = true;
    setTimeout(async () => {
      await this.dialog.showDialog({
        avatar: 'narrator',
        speaker: 'You feel it',
        speakerTitle: 'Progression',
        lines: [
          `Level ${level}. You\'re getting better at this.`,
          'Or you\'re just getting numb. Hard to tell.',
          '+1 Skill Point available. Open the Skill Tree (Tab).',
        ],
      });
      this.gs.dialogOpen = false;
    }, 500);
  }

  // ── INPUT EVENTS ───────────────────────────────────────────────
  _bindInputEvents() {
    this.gs.input.on('interact', () => this._onInteract());
    this.gs.input.on('toggle-skills', () => this._toggleSkillTree());
    this.gs.input.on('toggle-tasks', () => this._toggleTaskList());
    this.gs.input.on('toggle-pause', () => this._togglePause());
    this.gs.input.on('space', () => {
      if (this.gs.dialogOpen && !this.gs.puzzleOpen) {
        // Dialog advance handled internally
      }
    });
    this.gs.input.on('escape', () => {
      if (this.gs.puzzleOpen) return;
      if (document.getElementById('skill-tree-overlay').style.display === 'flex') {
        HUD.closeSkillTree();
        return;
      }
      if (document.getElementById('tasklist-overlay').style.display === 'flex') {
        HUD.closeTaskList();
        return;
      }
    });
  }

  async _onInteract() {
    if (this.gs.phase !== 'playing' || this.gs.dialogOpen || this.gs.puzzleOpen) return;

    // Check nearby NPC first
    const npc = this.office?.getNearbyNPC();
    if (npc) {
      const def = NPC_DIALOGS[npc.id];
      if (def) {
        this.gs.dialogOpen = true;
        await this.dialog.showDialog({
          avatar:       def.avatar,
          speaker:      def.speaker,
          speakerTitle: def.speakerTitle,
          lines:        def.defaultLines,
          choices:      def.choices,
        });
        this.gs.dialogOpen = false;
      }
      return;
    }

    // Check interactables
    const obj = this.office?.getNearby();
    if (!obj) return;

    const action = INTERACTABLE_ACTIONS[obj.type];
    if (!action) return;

    if (action.action === 'open-desk') {
      this._openDeskMenu();
      return;
    }

    if (action.action === 'drink-coffee') {
      this.gs.dialogOpen = true;
      await this.dialog.showDialog({
        avatar: 'narrator',
        speaker: 'Coffee Machine',
        speakerTitle: 'Floor 18',
        lines: action.lines,
      });
      this.gs.applyBurnoutEvent('coffee');
      this.gs.dialogOpen = false;
      return;
    }

    if (action.action === 'npc-dialog') {
      const def = NPC_DIALOGS[action.npcId];
      if (def) {
        this.gs.dialogOpen = true;
        await this.dialog.showDialog(def);
        this.gs.dialogOpen = false;
      }
      return;
    }

    if (action.action === 'elevator') {
      if (this.gs.promotionReady) {
        this._triggerPromotion();
      } else {
        this.gs.dialogOpen = true;
        await this.dialog.showDialog({
          avatar: 'narrator',
          speaker: 'Elevator',
          speakerTitle: 'Goldman & Blackstone, 47F',
          lines: [
            'The elevator doors open.',
            'You could leave.',
            'But the deck isn\'t finished.',
            'The doors close.',
          ],
        });
        this.gs.dialogOpen = false;
      }
      return;
    }

    if (action.lines) {
      this.gs.dialogOpen = true;
      await this.dialog.showDialog({
        avatar: 'narrator',
        speaker: obj.label,
        speakerTitle: '',
        lines: action.lines,
      });
      this.gs.dialogOpen = false;
    }
  }

  // ── DESK MENU ──────────────────────────────────────────────────
  _openDeskMenu() {
    const activeTasks = this.gs.tasks.activeTasks;
    if (activeTasks.length === 0) {
      this.gs.dialogOpen = true;
      this.dialog.showDialog({
        avatar: 'narrator',
        speaker: 'Your Desk',
        speakerTitle: '',
        lines: ['No active tasks. Harrington will find you something soon.'],
      }).then(() => { this.gs.dialogOpen = false; });
      return;
    }

    // Inject desk UI into puzzle overlay (re-used as desk menu)
    const overlay    = document.getElementById('puzzle-overlay');
    const container  = document.getElementById('puzzle-container');
    this.gs.puzzleOpen = true;
    overlay.style.display = 'flex';

    container.innerHTML = `
      <div class="puzzle-title">💻 Your Desk — Work Terminal</div>
      <div class="puzzle-subtitle">Select a task to begin. You cannot undo this. The clock is ticking.</div>
      <div style="display:flex;flex-direction:column;gap:.75rem;margin-top:.5rem" id="desk-task-list">
        ${activeTasks.map(t => `
          <div style="background:var(--surface);border:1px solid var(--border);padding:.85rem 1rem;
               display:flex;align-items:center;gap:1rem;">
            <div style="flex:1">
              <div style="color:${t.urgencyColor};font-size:.7rem;letter-spacing:.15em;text-transform:uppercase">${t.urgency} priority</div>
              <div style="color:var(--white);font-size:.95rem;margin:.2rem 0">${t.name}</div>
              <div style="color:var(--muted);font-size:.75rem">${t.desc}</div>
            </div>
            <div style="text-align:right">
              <div style="color:${t.timeLeft < 60 ? 'var(--red-bright)' : 'var(--gold)'};font-size:.85rem">${t.timeLabel}</div>
              <div style="font-size:.65rem;color:var(--muted)">remaining</div>
              <div style="font-size:.7rem;color:var(--accent);margin-top:.25rem">+${t.xpReward} XP</div>
            </div>
            <button class="menu-btn primary start-task-btn" data-id="${t.id}" data-type="${t.puzzleType}"
                    style="min-width:100px">START</button>
          </div>
        `).join('')}
      </div>
      <div style="margin-top:.5rem;display:flex;justify-content:flex-end">
        <button class="menu-btn" id="desk-close-btn">CLOSE TERMINAL</button>
      </div>
    `;

    container.querySelectorAll('.start-task-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const taskId = btn.dataset.id;
        const puzzleType = btn.dataset.type;
        overlay.style.display = 'none';
        container.innerHTML = '';
        this.gs.currentTask = this.gs.tasks.activeTasks.find(t => t.id === taskId);
        this._launchPuzzle(puzzleType, this.gs.currentTask);
      });
    });

    document.getElementById('desk-close-btn').addEventListener('click', () => {
      overlay.style.display = 'none';
      container.innerHTML = '';
      this.gs.puzzleOpen = false;
    });
  }

  // ── PUZZLE LAUNCH ──────────────────────────────────────────────
  _launchPuzzle(type, task) {
    const overlay   = document.getElementById('puzzle-overlay');
    const container = document.getElementById('puzzle-container');
    overlay.style.display = 'flex';
    container.innerHTML   = '';
    this.gs.puzzleOpen    = true;

    const onComplete = (score, extraBurnout = 0) => {
      if (this._currentPuzzle?.destroy) this._currentPuzzle.destroy();
      this._currentPuzzle = null;
      overlay.style.display = 'none';
      container.innerHTML   = '';
      this.gs.puzzleOpen    = false;
      this.gs.completeTask(task.id, score, extraBurnout);
    };

    const PuzzleClass = {
      dcf:       DCFPuzzle,
      email:     EmailPuzzle,
      pitch:     PitchPuzzle,
      valuation: DCFPuzzle,  // reuse DCF for valuation
      meeting:   MeetingPuzzle,
      lbo:       DCFPuzzle,
    }[type] || DCFPuzzle;

    this._currentPuzzle = new PuzzleClass(container, task, this.gs.character, onComplete);
  }

  // ── OVERLAYS ───────────────────────────────────────────────────
  _toggleSkillTree() {
    if (this.gs.phase !== 'playing') return;
    const el = document.getElementById('skill-tree-overlay');
    if (el.style.display === 'flex') {
      HUD.closeSkillTree();
    } else {
      HUD.openSkillTree(this.gs.character);
    }
  }

  _toggleTaskList() {
    if (this.gs.phase !== 'playing') return;
    const el = document.getElementById('tasklist-overlay');
    if (el.style.display === 'flex') {
      HUD.closeTaskList();
    } else {
      HUD.openTaskList(this.gs.tasks);
    }
  }

  _togglePause() {
    if (this.gs.phase !== 'playing') return;
    this.gs.paused = !this.gs.paused;
    if (this.gs.paused) {
      HUD.showPause(this.gs.character, this.gs.clock);
    } else {
      HUD.hidePause();
    }
  }

  _bindHUDButtons() {
    // Skill tree close
    document.getElementById('btn-close-skills')?.addEventListener('click', () => HUD.closeSkillTree());
    document.getElementById('btn-close-tasks')?.addEventListener('click', () => HUD.closeTaskList());
    document.getElementById('btn-resume')?.addEventListener('click', () => {
      this.gs.paused = false;
      HUD.hidePause();
    });
    document.getElementById('btn-quit')?.addEventListener('click', () => {
      this.gs.paused = false;
      HUD.hidePause();
      this._quitToTitle();
    });
    document.getElementById('btn-endgame-action')?.addEventListener('click', () => {
      location.reload();
    });
  }

  // ── PROMOTION ─────────────────────────────────────────────────
  async _triggerPromotion() {
    this.gs.dialogOpen = true;
    await this.dialog.showDialog({
      avatar: 'md',
      speaker: 'Richard Harrington',
      speakerTitle: 'Managing Director',
      lines: [
        'Sit down.',
        'I\'m going to keep this brief.',
        `${this.gs.character.name} — you\'re being promoted to Associate, effective next Monday.`,
        'Your comp will be updated. HR will send the paperwork.',
        'Don\'t let it go to your head.',
        '...',
        'Good work.',
      ],
    });
    this.gs.dialogOpen = false;
    this.gs.character.promotionLevel = 1;
    this.office?.stop();
    this.gs.phase = 'gameover';
    HUD.showEndGame('promoted', this.gs.character, this.gs.clock);
  }

  // ── GAME OVER ─────────────────────────────────────────────────
  async _gameOver(type) {
    if (this.gs.phase === 'gameover') return;
    this.gs.phase = 'gameover';
    this.office?.stop();

    if (type === 'burnout') {
      await this.dialog.showDialog({
        avatar: 'narrator',
        speaker: 'The Office at 3:17 AM',
        speakerTitle: '',
        lines: [
          'You stop typing.',
          'Not because it\'s done. Because you can\'t anymore.',
          'You open a new email. Subject: Resignation.',
          'You stare at it for eleven minutes.',
          'You hit send.',
        ],
      });
    }

    HUD.showEndGame(type, this.gs.character, this.gs.clock);
  }

  _quitToTitle() {
    this.office?.stop();
    this.gs.phase = 'intro';
    document.getElementById('hud').style.display = 'none';
    document.getElementById('intro-screen').style.display = 'flex';
    this._animateIntro();
  }
}

// ── BOOT ───────────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  window._game = new Game();
  console.log(
    '%c INVESTMENT BANKER %c\n%c Goldman & Blackstone · A Survival RPG ',
    'background:#c9a84c;color:#000;font-weight:bold;padding:4px 8px',
    '',
    'color:#c9a84c;font-size:12px'
  );
});
