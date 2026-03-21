/**
 * Random events system — the chaos engine.
 * Events fire based on time, burnout level, and player stats.
 */

export const EVENT_POOL = [
  // ── ABUSIVE WORK EVENTS ─────────────────────────────────────────
  {
    id: 'md-3am-call',
    trigger: { minHour: 0, maxHour: 4, chance: 0.15 },
    burnoutDelta: +18,
    type: 'bad',
    speaker: 'md-harrington',
    title: 'Richard Harrington — 3:12 AM',
    lines: [
      'Pick up.',
      'I just read the CIM draft. It\'s wrong. All of it.',
      'The revenue projections assume 18% growth. That\'s fantasy. Change it to 12%. Re-run everything.',
      'I need it by 6am. Before the team call.',
      'And fix the fonts — they look unprofessional.',
    ],
    choices: [
      { text: '"Of course. I\'ll fix it right now."',       burnout: 0,   xp: 0 },
      { text: '"I\'ll need until 7am, realistically."',     burnout: +5,  xp: 5 },
    ],
  },
  {
    id: 'typo-in-deck',
    trigger: { anyHour: true, minBurnout: 30, chance: 0.10 },
    burnoutDelta: +12,
    type: 'bad',
    speaker: 'vp-chen',
    title: 'Jessica Chen — Urgent',
    lines: [
      'There\'s a typo on slide 14. "Acquistion" not "Acquisition".',
      'This went to the client.',
      'Harrington is going to ask how this happened.',
      'What do I tell him?',
    ],
    choices: [
      { text: '"I\'m sorry. Sending correction now."',                burnout: +5,  xp: 0 },
      { text: '"I\'ll call the client directly to apologise."',       burnout: +3,  xp: 8 },
      { text: '"It was late. I was running on 2 hours of sleep."',   burnout: +12, xp: 0 },
    ],
  },
  {
    id: 'credit-stolen',
    trigger: { anyHour: true, minDay: 5, chance: 0.08 },
    burnoutDelta: +10,
    type: 'bad',
    speaker: 'associate-kim',
    title: 'Kim Park — Associate',
    lines: [
      'Hey, just so you know — I mentioned your valuation work to Harrington.',
      'He seemed impressed.',
      '... I may have phrased it as "we" did the work.',
      'I\'m sure you understand.',
    ],
    choices: [
      { text: '"Absolutely. We\'re a team."',                       burnout: +5,  xp: 0 },
      { text: '"I\'d appreciate credit where it\'s due."',          burnout: +3,  xp: 5 },
      { text: '"Do not do that again."',                            burnout: -2,  xp: 3 },
    ],
  },
  {
    id: 'weekend-ask',
    trigger: { minHour: 17, maxHour: 20, dayOfWeek: [5,6], chance: 0.25 },
    burnoutDelta: +14,
    type: 'bad',
    speaker: 'vp-chen',
    title: 'Jessica Chen — Friday Evening',
    lines: [
      'Sorry to do this, but we have a new client that came in this afternoon.',
      'Harrington wants a full pitch book by Monday morning.',
      'I know it\'s the weekend. This is just how it is right now.',
      'Can you be online by 9am tomorrow?',
    ],
    choices: [
      { text: '"Of course. I\'ll be ready."',                       burnout: 0,   xp: 5 },
      { text: '"I\'ll need Sunday off at minimum."',                burnout: +8,  xp: 0 },
    ],
  },
  {
    id: 'performance-review',
    trigger: { dayExact: 10, chance: 1.0 },
    burnoutDelta: 0,
    type: 'neutral',
    speaker: 'md-harrington',
    title: 'Richard Harrington — Mid-Year Review',
    lines: [
      'Sit down.',
      'You\'ve been here three months now.',
      'Your work is... adequate. The models are mostly clean.',
      'You need to be faster. Associates don\'t wait.',
      'Push harder and we\'ll talk about your trajectory here.',
      'That\'s all.',
    ],
    choices: [
      { text: '"Thank you. I\'ll push harder."',                    burnout: +5,  xp: 10 },
      { text: '"I\'d like to discuss the promotion criteria."',     burnout: +3,  xp: 15 },
    ],
  },
  {
    id: 'yelling',
    trigger: { anyHour: true, minBurnout: 50, chance: 0.12 },
    burnoutDelta: +16,
    type: 'bad',
    speaker: 'md-harrington',
    title: 'Richard Harrington — Conference Room B',
    lines: [
      '"This is wrong!"',
      'He slams the pitch book on the table.',
      '"The enterprise value is off by 20%. How did nobody catch this?"',
      'The whole team is looking at you.',
      '"Get it right. You have one hour."',
    ],
    choices: [
      { text: '[Say nothing. Return to your desk and fix it.]',     burnout: 0,   xp: 0 },
      { text: '"I understand. I\'ll fix it immediately."',          burnout: +3,  xp: 3 },
    ],
  },
  // ── POSITIVE EVENTS ────────────────────────────────────────────
  {
    id: 'good-feedback-event',
    trigger: { anyHour: true, maxBurnout: 60, minTasksDone: 3, chance: 0.08 },
    burnoutDelta: -8,
    type: 'good',
    speaker: 'vp-chen',
    title: 'Jessica Chen',
    lines: [
      'Hey.',
      'Harrington was looking at the Hartman model you built.',
      'He said it was clean. For him, that\'s basically a standing ovation.',
      'Good work.',
    ],
    choices: [
      { text: '"Thank you. That means a lot."',                     burnout: -3,  xp: 5 },
    ],
  },
  {
    id: 'deal-closed',
    trigger: { dayExact: 15, chance: 1.0 },
    burnoutDelta: -15,
    type: 'good',
    speaker: 'md-harrington',
    title: 'Richard Harrington — Main Floor',
    lines: [
      'The Hartman deal closed.',
      '$4.2 billion. Our biggest deal of the year.',
      'Champagne is in the conference room.',
      'You helped make this happen.',
      'Come have a drink. You\'ve earned it.',
    ],
    choices: [
      { text: '[Join the celebration]',                             burnout: -10, xp: 30 },
      { text: '[Stay and keep working on the next deal]',          burnout: +5,  xp: 15 },
    ],
  },
  {
    id: 'analyst-camaraderie',
    trigger: { minHour: 22, chance: 0.08 },
    burnoutDelta: -5,
    type: 'good',
    speaker: 'analyst-tom',
    title: 'Tom Briggs — 10:45 PM',
    lines: [
      'Still here?',
      'I ordered Thai food. There\'s extra. Pad see ew?',
      'This job is insane. I know that. But sometimes...',
      '...at 11pm, with someone else who understands,',
      '...it\'s almost okay.',
    ],
    choices: [
      { text: '[Share the meal]',                                  burnout: -8,  xp: 5 },
      { text: '"Thanks, man. I needed this."',                     burnout: -5,  xp: 3 },
    ],
  },
  // ── PSYCHOLOGICAL EVENTS ─────────────────────────────────────
  {
    id: 'existential-moment',
    trigger: { minHour: 2, maxHour: 5, minBurnout: 60, chance: 0.15 },
    burnoutDelta: +5,
    type: 'neutral',
    speaker: null,
    title: '2:43 AM — Your Desk',
    lines: [
      'The floor is empty.',
      'The city below has stopped moving.',
      'You look at the spreadsheet.',
      'Thousands of cells. Numbers that represent companies. Companies that represent people.',
      'You can\'t remember why you wanted this.',
      'You finish the row. You move on.',
    ],
    choices: [
      { text: '[Keep working]',   burnout: 0,   xp: 0 },
      { text: '[Call a friend]',  burnout: -5,  xp: 0 },
    ],
  },
  {
    id: 'promotion-hint',
    trigger: { dayExact: 20, chance: 1.0 },
    burnoutDelta: -5,
    type: 'good',
    speaker: 'vp-chen',
    title: 'Jessica Chen — Her Office',
    lines: [
      'I wasn\'t supposed to tell you this yet.',
      'But Harrington put your name forward for Associate.',
      'It\'s not guaranteed. You need to close the next deal cleanly.',
      'Keep performing like you have been.',
      'You might actually make it.',
    ],
    choices: [
      { text: '"I won\'t let you down."',                           burnout: -8,  xp: 20 },
    ],
  },
];

export class EventManager {
  constructor(character, burnout, tasks) {
    this.character    = character;
    this.burnout      = burnout;
    this.tasks        = tasks;
    this._queue       = [];
    this._firedToday  = new Set();
    this._callbacks   = {};
    this.dayNumber    = 1;
  }

  on(event, fn) {
    if (!this._callbacks[event]) this._callbacks[event] = [];
    this._callbacks[event].push(fn);
  }

  emit(event, data) {
    (this._callbacks[event] || []).forEach(fn => fn(data));
  }

  /** Called each in-game minute to evaluate event triggers */
  evaluate(gameHour, dayOfWeek) {
    for (const ev of EVENT_POOL) {
      if (this._firedToday.has(ev.id) && !ev.trigger.dayExact) continue;

      const t = ev.trigger;
      if (t.dayExact !== undefined && t.dayExact !== this.dayNumber) continue;
      if (t.minDay !== undefined && this.dayNumber < t.minDay) continue;
      if (t.minHour !== undefined && gameHour < t.minHour) continue;
      if (t.maxHour !== undefined && gameHour > t.maxHour) continue;
      if (t.dayOfWeek && !t.dayOfWeek.includes(dayOfWeek)) continue;
      if (t.minBurnout !== undefined && this.burnout.pct < t.minBurnout) continue;
      if (t.maxBurnout !== undefined && this.burnout.pct > t.maxBurnout) continue;
      if (t.minTasksDone !== undefined && this.character.totalTasksCompleted < t.minTasksDone) continue;

      if (Math.random() < (t.chance || 0)) {
        this._queue.push(ev);
        this._firedToday.add(ev.id);
        if (t.dayExact) break; // only one exact-day event at a time
      }
    }
  }

  onNewDay(dayNumber) {
    this.dayNumber = dayNumber;
    this._firedToday.clear();
    // Add some passive burnout for a new workday
    this.burnout.applyRaw(2, 'Another day, another 80 emails');
  }

  hasPending() { return this._queue.length > 0; }

  dequeue() { return this._queue.shift() || null; }
}
