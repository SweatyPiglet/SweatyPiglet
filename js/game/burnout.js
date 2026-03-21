/**
 * Burnout system — the health metre of the game.
 * Burnout increases from work stress, abuse, missed deadlines.
 * Decreases from coffee, rest, completing tasks on time.
 */

export const BURNOUT_EVENTS = [
  // In-game events that trigger burnout spikes
  { id: 'md-rage',         label: 'MD explodes at you for a typo',         delta: +12, type: 'bad'  },
  { id: 'missed-deadline', label: 'You missed a deadline',                  delta: +15, type: 'bad'  },
  { id: 'all-nighter',     label: 'Pulled an all-nighter on a pitch',       delta: +20, type: 'bad'  },
  { id: 'revise-deck',     label: '"The deck needs to be redone. By 8am."', delta: +18, type: 'bad'  },
  { id: 'take-credit',     label: 'Senior took credit for your model',      delta: +10, type: 'bad'  },
  { id: 'weekend-call',    label: 'Called in on Sunday afternoon',           delta: +14, type: 'bad'  },
  { id: 'wrong-numbers',   label: 'Error found in numbers sent to client',  delta: +22, type: 'bad'  },
  { id: 'screamed-at',     label: '"This is the worst analysis I\'ve seen"', delta: +16, type: 'bad' },
  { id: 'no-sleep',        label: 'Worked 3 days straight',                 delta: +25, type: 'bad'  },
  { id: 'client-blow-up',  label: 'Client blew up during the call',        delta: +13, type: 'bad'  },

  // Positive events
  { id: 'good-feedback',   label: 'MD said "not bad" — for him, a hug',    delta: -8,  type: 'good' },
  { id: 'coffee',          label: 'Drank a double espresso',                delta: -5,  type: 'good' },
  { id: 'task-done',       label: 'Completed a task on time',               delta: -4,  type: 'good' },
  { id: 'lunch',           label: 'Ate a real lunch (rare)',                delta: -7,  type: 'good' },
  { id: 'weekend-rest',    label: 'Slept 6 hours (a record)',               delta: -10, type: 'good' },
  { id: 'bonus-hint',      label: 'Bonus mentioned in passing',             delta: -12, type: 'good' },
  { id: 'deal-closed',     label: 'Deal closed! Champagne in the office',   delta: -15, type: 'good' },
];

export const BURNOUT_THRESHOLDS = [
  { pct: 0,  label: 'Fresh',       color: '#27ae60', msg: 'You are a bright-eyed analyst. Enjoy it.' },
  { pct: 25, label: 'Tired',       color: '#f1c40f', msg: 'Your eyes are burning. More coffee.' },
  { pct: 50, label: 'Fraying',     color: '#e67e22', msg: 'You haven\'t seen sunlight in a week.' },
  { pct: 70, label: 'Breaking',    color: '#e74c3c', msg: '"Is this what I went to school for?"' },
  { pct: 85, label: 'On the Edge', color: '#c0392b', msg: 'You are holding it together. Barely.' },
  { pct: 95, label: 'CRITICAL',    color: '#ff0000', msg: 'Your hands are shaking. Everything is grey.' },
];

export class BurnoutSystem {
  constructor(character) {
    this.character = character;
    this.value = 0;           // 0–100
    this.MAX   = 100;
    this._pendingEvents = []; // queued events to animate
  }

  get pct()    { return this.value; }
  get isCritical() { return this.value >= 95; }
  get isDead()     { return this.value >= 100; }

  get threshold() {
    let t = BURNOUT_THRESHOLDS[0];
    for (const th of BURNOUT_THRESHOLDS) {
      if (this.value >= th.pct) t = th;
    }
    return t;
  }

  /** Apply a burnout event by ID, respecting character resilience */
  applyEvent(eventId, overrideDelta = null) {
    const ev = BURNOUT_EVENTS.find(e => e.id === eventId);
    if (!ev && overrideDelta === null) return null;
    let delta = overrideDelta !== null ? overrideDelta : ev.delta;

    // Resilience stat mitigates bad events
    if (delta > 0) {
      const mitigation = (this.character.stats.resilience - 3) * 0.06;
      delta = Math.round(delta * (1 - mitigation));
    }

    // Caffeine stat helps coffee recovery
    if (eventId === 'coffee') {
      const bonus = (this.character.stats.caffeine - 3) * 3;
      delta -= bonus;
    }

    // Skill unlocks
    if (this.character.unlockedSkills.has('resilience-2')) {
      if (delta > 0) delta = Math.round(delta * 0.8);
    }
    if (this.character.unlockedSkills.has('resilience-3')) {
      if (delta > 0) delta = Math.round(delta * 0.7);
    }
    if (this.character.unlockedSkills.has('managing-up-3') && delta > 0) {
      delta = Math.round(delta * 0.85);
    }

    this.value = Math.max(0, Math.min(this.MAX, this.value + delta));

    const result = {
      eventId: ev?.id || 'custom',
      label:   ev?.label || 'Something happened',
      delta,
      type:    delta > 0 ? 'bad' : 'good',
      current: this.value,
    };

    this._pendingEvents.push(result);
    return result;
  }

  applyRaw(delta, label = '') {
    return this.applyEvent(null, delta);
  }

  /** Passive time-based burnout (per game tick) */
  tick(gameHour, character) {
    // Burnout creeps up slowly during night hours (22:00 – 07:00)
    if (gameHour >= 22 || gameHour < 7) {
      if (!character.unlockedSkills.has('caffeine-3')) {
        this.value = Math.min(this.MAX, this.value + 0.02);
      }
    }
  }

  drainPending() {
    const events = [...this._pendingEvents];
    this._pendingEvents = [];
    return events;
  }

  recover(amount) {
    this.value = Math.max(0, this.value - amount);
  }

  serialize()  { return { value: this.value }; }
  deserialize(data) { this.value = data.value; }
}
