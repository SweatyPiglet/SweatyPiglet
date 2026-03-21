/**
 * Task system — the work queue of doom.
 */

export const TASK_TYPES = {
  dcf: {
    id: 'dcf', name: 'DCF Model',
    desc: 'Build a discounted cash flow model for the target company.',
    puzzleType: 'dcf',
    baseXP: 40, baseTime: 180,  // seconds of in-game time
    burnoutIfMissed: 15,
  },
  valuation: {
    id: 'valuation', name: 'Comparable Companies Analysis',
    desc: 'Run a comps set for the pitch. The MD needs it by EOD.',
    puzzleType: 'valuation',
    baseXP: 30, baseTime: 150,
    burnoutIfMissed: 12,
  },
  pitch: {
    id: 'pitch', name: 'Pitch Deck Assembly',
    desc: 'Assemble and order the pitch deck slides correctly. Client presentation is tomorrow.',
    puzzleType: 'pitch',
    baseXP: 35, baseTime: 160,
    burnoutIfMissed: 14,
  },
  email: {
    id: 'email', name: 'Email Triage',
    desc: 'You have 27 unread emails. Sort and respond to the important ones.',
    puzzleType: 'email',
    baseXP: 20, baseTime: 120,
    burnoutIfMissed: 8,
  },
  meeting: {
    id: 'meeting', name: 'MD Interrogation',
    desc: 'The MD wants to walk through the model. Answer every question correctly.',
    puzzleType: 'meeting',
    baseXP: 50, baseTime: 200,
    burnoutIfMissed: 20,
  },
  lbo: {
    id: 'lbo', name: 'LBO Analysis',
    desc: 'Build a leveraged buyout model. The PE client needs entry/exit returns.',
    puzzleType: 'lbo',
    baseXP: 60, baseTime: 220,
    burnoutIfMissed: 18,
    requires: ['modeling-3'],
  },
};

export const TASK_POOL = [
  // Week 1 — Analyst basics
  { type: 'email',    urgency: 'normal', label: 'Morning email backlog' },
  { type: 'pitch',    urgency: 'normal', label: 'Format the Hartman pitch deck' },
  { type: 'dcf',      urgency: 'normal', label: 'Build DCF for Hartman Industries' },
  { type: 'valuation',urgency: 'normal', label: 'Run comps for the Hartman deal' },
  { type: 'meeting',  urgency: 'high',   label: 'MD walk-through of Hartman model' },
  { type: 'email',    urgency: 'high',   label: 'Urgent: Client needs revised outputs' },
  // Week 2
  { type: 'dcf',      urgency: 'high',   label: 'Rebuild the Nexus Capital DCF (MD hated v1)' },
  { type: 'pitch',    urgency: 'urgent', label: 'URGENT: Pitch deck due in 2 hours' },
  { type: 'valuation',urgency: 'normal', label: 'SunBridge comps — 5 companies' },
  { type: 'meeting',  urgency: 'high',   label: 'Chen grills you on SunBridge valuation' },
  { type: 'email',    urgency: 'normal', label: 'Weekly update to client' },
  // Week 3+
  { type: 'lbo',      urgency: 'high',   label: 'LBO for BlackRock PE pitch' },
  { type: 'dcf',      urgency: 'urgent', label: 'Emergency: Fix the broken Nexus model' },
  { type: 'pitch',    urgency: 'urgent', label: 'All-nighter: 80-slide deck by morning' },
  { type: 'meeting',  urgency: 'urgent', label: 'Board presentation support — do not mess up' },
];

let taskIdCounter = 0;

export class Task {
  constructor(definition, urgency = 'normal') {
    this.id       = `task-${++taskIdCounter}`;
    this.type     = definition.type;
    this.name     = definition.label || TASK_TYPES[definition.type]?.name || 'Task';
    this.desc     = TASK_TYPES[definition.type]?.desc || '';
    this.urgency  = urgency; // 'normal' | 'high' | 'urgent'
    this.status   = 'pending'; // 'pending' | 'in-progress' | 'done' | 'failed'
    this.baseXP   = TASK_TYPES[definition.type]?.baseXP || 20;
    this.burnoutIfMissed = TASK_TYPES[definition.type]?.burnoutIfMissed || 10;
    this.puzzleType = TASK_TYPES[definition.type]?.puzzleType || definition.type;

    // Time limit in real seconds (urgency-adjusted)
    const baseTime = TASK_TYPES[definition.type]?.baseTime || 120;
    const urgencyMult = { normal: 1.0, high: 0.75, urgent: 0.5 }[urgency] || 1.0;
    this.timeLimit  = Math.floor(baseTime * urgencyMult);
    this.timeLeft   = this.timeLimit;

    this.score      = 0; // 0-100, set after puzzle completion
    this.assignedAt = Date.now();

    // XP bonus for urgency
    const urgencyBonus = { normal: 1.0, high: 1.3, urgent: 1.6 }[urgency] || 1.0;
    this.xpReward = Math.floor(this.baseXP * urgencyBonus);
  }

  get urgencyColor() {
    return { normal: '#5a6080', high: '#f39c12', urgent: '#e74c3c' }[this.urgency] || '#5a6080';
  }

  get timeLabel() {
    const m = Math.floor(this.timeLeft / 60);
    const s = this.timeLeft % 60;
    return `${m}:${String(s).padStart(2,'0')}`;
  }

  tick(dt) {
    if (this.status !== 'pending') return;
    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.status = 'failed';
      return 'failed';
    }
    return null;
  }
}

export class TaskManager {
  constructor(character) {
    this.character = character;
    this.tasks     = [];         // all active/completed tasks
    this.weekTasks = [];         // pool for current week
    this.week      = 1;
    this.taskIdx   = 0;          // index into TASK_POOL
    this._callbacks = {};
  }

  on(event, fn) {
    if (!this._callbacks[event]) this._callbacks[event] = [];
    this._callbacks[event].push(fn);
  }

  emit(event, data) {
    (this._callbacks[event] || []).forEach(fn => fn(data));
  }

  get activeTasks()    { return this.tasks.filter(t => t.status === 'pending'); }
  get completedTasks() { return this.tasks.filter(t => t.status === 'done'); }
  get failedTasks()    { return this.tasks.filter(t => t.status === 'failed'); }

  /** Add a new task from the pool (called on day start / random events) */
  addNextTask() {
    if (this.taskIdx >= TASK_POOL.length) this.taskIdx = 0;
    const def = TASK_POOL[this.taskIdx++];

    // Skip LBO tasks if player hasn't unlocked modeling-3
    if (def.type === 'lbo' && !this.character.unlockedSkills.has('modeling-3')) {
      return this.addNextTask();
    }

    const task = new Task(def, def.urgency);
    this.tasks.push(task);
    this.emit('task-added', task);
    return task;
  }

  /** Manually inject a specific task */
  addTask(typeName, urgency = 'normal', label = '') {
    const def = { type: typeName, label: label || TASK_TYPES[typeName]?.name || typeName };
    const task = new Task(def, urgency);
    this.tasks.push(task);
    this.emit('task-added', task);
    return task;
  }

  /** Complete a task with a given score (0-100) */
  completeTask(taskId, score) {
    const task = this.tasks.find(t => t.id === taskId);
    if (!task || task.status !== 'pending') return null;
    task.status = 'done';
    task.score  = score;

    // XP scales with score and any skill bonuses
    let xp = Math.floor(task.xpReward * score / 100);
    if (this.character.unlockedSkills.has('valuation-3') && task.type === 'valuation') xp += 30;
    this.character.totalTasksCompleted++;
    this.emit('task-completed', { task, xp });
    return { task, xp };
  }

  /** Tick all active tasks' timers */
  tick(dtSeconds) {
    for (const task of this.activeTasks) {
      const result = task.tick(dtSeconds);
      if (result === 'failed') {
        this.emit('task-failed', task);
      }
    }
  }

  /** Start of a new work day — assign tasks */
  onNewDay(dayNumber) {
    const tasksPerDay = Math.min(3, 1 + Math.floor(dayNumber / 3));
    for (let i = 0; i < tasksPerDay; i++) {
      this.addNextTask();
    }
    if (dayNumber % 5 === 0) {
      // End of week MD meeting
      this.addTask('meeting', 'high', 'End-of-week MD review');
    }
  }
}
