/**
 * HUD — heads-up display management.
 */

import { BURNOUT_THRESHOLDS } from '../game/burnout.js';

const PAUSE_QUOTES = [
  '"I never sleep less than 4 hours. That\'s not true. I sleep less." — Anonymous Analyst',
  '"The bravest thing I ever did was continue." — Brené Brown',
  '"Show me the money." — Jerry Maguire (not applicable here)',
  '"We work hard so our families can have a better life. (We never see our families.)"',
  '"Coffee is a lifestyle. Sleep is a rumour."',
  '"Your exit opp is staring at this pause screen."',
  '"At Goldman, they don\'t say good morning. They say \'revised deck.\'"',
  '"The markets never sleep. Unfortunately, neither do MDs."',
  '"Year 1: You want to learn. Year 2: You want to leave."',
];

export class HUD {
  constructor(gameState) {
    this.gs = gameState;
    this._el = {
      hud:         document.getElementById('hud'),
      day:         document.getElementById('hud-day'),
      time:        document.getElementById('hud-time'),
      week:        document.getElementById('hud-week'),
      burnFill:    document.getElementById('burnout-fill'),
      burnPct:     document.getElementById('burnout-pct'),
      xpFill:      document.getElementById('xp-fill'),
      levelLabel:  document.getElementById('level-label'),
      taskListHud: document.getElementById('task-list-hud'),
      taskEmpty:   document.getElementById('task-empty-msg'),
      crosshair:   document.getElementById('crosshair'),
      intPrompt:   document.getElementById('interaction-prompt'),
      promptText:  document.getElementById('prompt-text'),
      alert:       document.getElementById('hud-alert'),
    };
  }

  show()  { this._el.hud.style.display = ''; }
  hide()  { this._el.hud.style.display = 'none'; }

  update(dt) {
    const { character, burnout, clock } = this.gs;

    // Clock
    const days = ['SUN','MON','TUE','WED','THU','FRI','SAT'];
    this._el.day.textContent  = days[clock.dayOfWeek];
    this._el.time.textContent = clock.timeString;
    this._el.week.textContent = `WEEK ${clock.week}`;

    // Burnout bar
    const bPct = burnout.pct;
    this._el.burnFill.style.width = bPct + '%';
    this._el.burnPct.textContent  = Math.round(bPct) + '%';

    let burnClass = 'hud-bar-inner burnout';
    if (bPct >= 85) burnClass += ' danger';
    else if (bPct >= 50) burnClass += ' warn';
    this._el.burnFill.className = burnClass;

    // XP bar
    const xpFrac = character.xpFraction();
    this._el.xpFill.style.width = (xpFrac * 100) + '%';
    this._el.levelLabel.textContent = 'LVL ' + character.level;

    // Burnout critical alert
    if (bPct >= 85) {
      this._el.alert.style.display = '';
      this._el.alert.textContent   = `BURNOUT CRITICAL — ${burnout.threshold.msg}`;
    } else {
      this._el.alert.style.display = 'none';
    }

    // Task list
    this._updateTaskList();
  }

  _updateTaskList() {
    const tasks = this.gs.tasks.activeTasks;
    const el    = this._el.taskListHud;

    if (tasks.length === 0) {
      el.innerHTML = '';
      this._el.taskEmpty.style.display = '';
      return;
    }
    this._el.taskEmpty.style.display = 'none';

    el.innerHTML = tasks.map(t => {
      const urgent = t.timeLeft < 60;
      return `
        <div class="task-item">
          <div class="task-item-name" style="color:${t.urgencyColor}">${t.name}</div>
          <div class="task-item-timer ${urgent ? 'urgent' : ''}">${t.timeLabel} remaining</div>
        </div>
      `;
    }).join('');
  }

  showInteractionPrompt(text) {
    this._el.intPrompt.style.display = 'flex';
    this._el.promptText.textContent  = text;
  }

  hideInteractionPrompt() {
    this._el.intPrompt.style.display = 'none';
  }

  // ── Notifications ────────────────────────────────────────────────
  static notify(text, type = 'info') {
    const area  = document.getElementById('notification-area');
    const toast = document.createElement('div');
    toast.className  = `notification ${type}`;
    toast.textContent = text;
    area.prepend(toast);
    setTimeout(() => toast.remove(), 4500);
  }

  // ── Skill Tree Overlay ───────────────────────────────────────────
  static openSkillTree(character) {
    const overlay = document.getElementById('skill-tree-overlay');
    overlay.style.display = 'flex';
    document.getElementById('sp-count').textContent = character.skillPoints;
    SkillTreeUI.render(character);
  }

  static closeSkillTree() {
    document.getElementById('skill-tree-overlay').style.display = 'none';
  }

  // ── Task List Overlay ────────────────────────────────────────────
  static openTaskList(taskManager) {
    const overlay = document.getElementById('tasklist-overlay');
    overlay.style.display = 'flex';
    const el = document.getElementById('tasklist-full');
    const all = [...taskManager.activeTasks, ...taskManager.completedTasks, ...taskManager.failedTasks];

    el.innerHTML = all.length === 0 ? '<div style="color:var(--muted);font-size:.85rem;padding:.5rem">No tasks assigned yet.</div>' :
      all.map(t => {
        const icon = t.status === 'done' ? '✓' : t.status === 'failed' ? '✗' : '◆';
        const col  = t.status === 'done' ? 'var(--green)' : t.status === 'failed' ? 'var(--red)' : t.urgencyColor;
        const deadlineClass = t.timeLeft < 30 ? 'urgent' : t.timeLeft < 120 ? 'soon' : 'ok';

        return `
          <div class="task-full-item">
            <div class="task-status-icon" style="color:${col}">${icon}</div>
            <div style="flex:1">
              <div class="task-full-name">${t.name}</div>
              <div class="task-full-desc">${t.desc}</div>
              ${t.status === 'pending' ? `<div class="task-deadline ${deadlineClass}">${t.timeLabel} left</div>` : ''}
              ${t.status === 'done' ? `<div style="font-size:.7rem;color:var(--green)">Score: ${t.score}/100</div>` : ''}
            </div>
            <div class="task-xp">+${t.xpReward} XP</div>
          </div>
        `;
      }).join('');
  }

  static closeTaskList() {
    document.getElementById('tasklist-overlay').style.display = 'none';
  }

  // ── Pause Screen ─────────────────────────────────────────────────
  static showPause(character, clock) {
    const screen = document.getElementById('pause-screen');
    screen.style.display = 'flex';
    document.getElementById('pause-quote').textContent =
      PAUSE_QUOTES[Math.floor(Math.random() * PAUSE_QUOTES.length)];
    document.getElementById('pause-stats').innerHTML = `
      <div>Level <span>${character.level}</span></div>
      <div>Day <span>${clock.day}</span></div>
      <div>Rank <span>${character.rankTitle}</span></div>
      <div>Tasks done <span>${character.totalTasksCompleted}</span></div>
    `;
  }

  static hidePause() {
    document.getElementById('pause-screen').style.display = 'none';
  }

  // ── End Game ─────────────────────────────────────────────────────
  static showEndGame(type, character, clock) {
    const screen = document.getElementById('endgame-screen');
    screen.style.display = 'flex';
    const titleEl = document.getElementById('endgame-title');
    const subtitleEl = document.getElementById('endgame-subtitle');

    if (type === 'burnout') {
      titleEl.textContent = 'BURNED OUT';
      titleEl.className = '';
      subtitleEl.textContent = 'You submitted your resignation at 3:47am via email. It was the most coherent thing you\'d written in months. The city lights blurred as you left the building for the last time.';
      document.getElementById('btn-endgame-action').textContent = 'TRY AGAIN';
    } else if (type === 'promoted') {
      titleEl.textContent = 'ASSOCIATE';
      titleEl.className = 'promoted';
      subtitleEl.textContent = `Harrington shook your hand. That's it — no fanfare. Just a new title, a bigger salary, and the certain knowledge that the work is about to get harder. Congratulations. Sort of.`;
      document.getElementById('btn-endgame-action').textContent = 'PLAY AGAIN';
    }

    document.getElementById('endgame-stats').innerHTML = `
      <div class="eg-stat"><div class="eg-stat-val">${clock.day}</div><div class="eg-stat-label">DAYS SURVIVED</div></div>
      <div class="eg-stat"><div class="eg-stat-val">${character.totalTasksCompleted}</div><div class="eg-stat-label">TASKS COMPLETED</div></div>
      <div class="eg-stat"><div class="eg-stat-val">LVL ${character.level}</div><div class="eg-stat-label">FINAL LEVEL</div></div>
    `;
  }
}

// ── Skill Tree Canvas UI ─────────────────────────────────────────

import { SKILL_TREE, ALL_SKILLS } from '../game/character.js';

const BRANCH_COLORS = {
  technical: '#4a90d9',
  social:    '#c9a84c',
  survival:  '#27ae60',
};

export class SkillTreeUI {
  static render(character) {
    const canvas = document.getElementById('skill-tree-canvas');
    if (!canvas) return;
    const ctx   = canvas.getContext('2d');
    const branches = Object.entries(SKILL_TREE);
    const bCount   = branches.length;
    const bWidth   = 280;
    const bPad     = 20;
    const W        = bCount * bWidth + (bCount + 1) * bPad;
    const H        = 400;
    canvas.width   = W; canvas.height = H;
    canvas.style.width  = W + 'px';
    canvas.style.height = H + 'px';

    ctx.fillStyle = '#0b0c1a';
    ctx.fillRect(0, 0, W, H);

    // Store node positions for click detection
    SkillTreeUI._nodes = [];

    branches.forEach(([branchKey, branch], bi) => {
      const bx = bPad + bi * (bWidth + bPad);
      const color = BRANCH_COLORS[branchKey] || '#fff';

      // Branch header
      ctx.fillStyle = color + '33';
      ctx.fillRect(bx, 10, bWidth, H - 20);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, 10, bWidth, H - 20);

      ctx.fillStyle  = color;
      ctx.font       = 'bold 14px "Rajdhani", sans-serif';
      ctx.textAlign  = 'center';
      ctx.fillText(branch.label.toUpperCase(), bx + bWidth/2, 34);

      // Draw skills by tier
      const tiers = {};
      for (const sk of branch.skills) {
        if (!tiers[sk.tier]) tiers[sk.tier] = [];
        tiers[sk.tier].push(sk);
      }

      Object.entries(tiers).forEach(([tier, skills]) => {
        const ty = 60 + (parseInt(tier) - 1) * 100;
        skills.forEach((sk, si) => {
          const colCount = skills.length;
          const sx = bx + (si + 1) * bWidth / (colCount + 1);
          const sy = ty;

          const unlocked  = character.unlockedSkills.has(sk.id);
          const canUnlock = character.canUnlock(sk.id);
          const locked    = !unlocked && !canUnlock;

          // Draw connections to prerequisites
          for (const reqId of sk.requires) {
            const req = branch.skills.find(s => s.id === reqId);
            if (!req) continue;
            const reqTier = req.tier;
            const reqSiblings = tiers[reqTier] || [req];
            const reqSi = reqSiblings.indexOf(req);
            const rColCount = reqSiblings.length;
            const rx = bx + (reqSi + 1) * bWidth / (rColCount + 1);
            const ry = 60 + (reqTier - 1) * 100;
            ctx.strokeStyle = unlocked ? color : (canUnlock ? '#555' : '#333');
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(rx, ry + 18);
            ctx.lineTo(sx, sy - 18);
            ctx.stroke();
          }

          // Node background
          const nodeR = 18;
          ctx.fillStyle = unlocked ? color : (canUnlock ? color + '44' : '#1a1a2e');
          ctx.beginPath();
          ctx.arc(sx, sy, nodeR, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = unlocked ? '#fff' : (canUnlock ? color : '#333');
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Icon / tier number
          ctx.fillStyle = unlocked ? '#fff' : (canUnlock ? color : '#555');
          ctx.font      = 'bold 11px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(sk.tier.toString(), sx, sy + 4);

          // Name below
          ctx.fillStyle = locked ? '#333' : (unlocked ? '#fff' : color);
          ctx.font      = '10px "Share Tech Mono", monospace';
          ctx.fillText(sk.name.slice(0, 16), sx, sy + 32);

          // Cost
          if (!unlocked) {
            ctx.fillStyle = canUnlock ? '#c9a84c' : '#444';
            ctx.fillText(`${sk.xpCost}SP`, sx, sy + 44);
          } else {
            ctx.fillStyle = color;
            ctx.fillText('✓', sx, sy + 44);
          }

          SkillTreeUI._nodes.push({ sk, sx, sy, nodeR, branchKey, character });
        });
      });
    });

    // Bind click
    canvas.onclick = (e) => {
      const rect = canvas.getBoundingClientRect();
      const mx   = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my   = (e.clientY - rect.top)  * (canvas.height / rect.height);
      for (const node of SkillTreeUI._nodes) {
        const dx = mx - node.sx, dy = my - node.sy;
        if (dx*dx + dy*dy < node.nodeR * node.nodeR * 4) {
          if (node.character.canUnlock(node.sk.id)) {
            if (node.character.unlock(node.sk.id)) {
              document.getElementById('sp-count').textContent = node.character.skillPoints;
              SkillTreeUI.render(node.character);
              HUD.notify(`Unlocked: ${node.sk.name}`, 'good');
            }
          } else {
            const tooltip = document.getElementById('skill-tooltip');
            tooltip.style.display = 'block';
            tooltip.innerHTML = `<strong>${node.sk.name}</strong><br>${node.sk.desc}<br>
              <em style="color:var(--muted)">Requires: ${node.sk.requires.join(', ') || 'none'} · Cost: ${node.sk.xpCost}SP</em>`;
          }
          return;
        }
      }
    };
  }
}
