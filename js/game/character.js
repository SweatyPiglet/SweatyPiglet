/**
 * Character — player stats, XP, levelling, and skill tree data.
 */

export const SKILL_TREE = {
  // ── TECHNICAL BRANCH ───────────────────────────────────────────
  technical: {
    label: 'Technical',
    color: '#4a90d9',
    skills: [
      {
        id: 'modeling-1', name: 'Spreadsheet Monkey', tier: 1,
        desc: 'Build basic three-statement models. Reduces time on modeling tasks by 10%.',
        stat: 'modeling', delta: 1, requires: [],
        xpCost: 1,
      },
      {
        id: 'modeling-2', name: 'Excel Wizard', tier: 2,
        desc: 'Macros, VLOOKUP mastery, pivot tables. Modeling tasks 25% faster.',
        stat: 'modeling', delta: 2, requires: ['modeling-1'],
        xpCost: 2,
      },
      {
        id: 'modeling-3', name: 'Model Builder', tier: 3,
        desc: 'Full LBO and M&A model capability. Modeling tasks 40% faster. Unlock LBO puzzles.',
        stat: 'modeling', delta: 2, requires: ['modeling-2'],
        xpCost: 3,
      },
      {
        id: 'valuation-1', name: 'Comp Sets 101', tier: 1,
        desc: 'Run comparable company analysis. Valuation tasks 10% faster.',
        stat: 'valuation', delta: 1, requires: [],
        xpCost: 1,
      },
      {
        id: 'valuation-2', name: 'DCF Fundamentals', tier: 2,
        desc: 'Build discounted cash flow models. Valuation tasks 25% faster.',
        stat: 'valuation', delta: 2, requires: ['valuation-1'],
        xpCost: 2,
      },
      {
        id: 'valuation-3', name: 'Fairness Opinion', tier: 3,
        desc: 'Write full valuation memos. +30 XP per valuation task. Unlock VP promotion path.',
        stat: 'valuation', delta: 2, requires: ['valuation-2', 'modeling-2'],
        xpCost: 3,
      },
      {
        id: 'presentation-1', name: 'Slide Drone', tier: 1,
        desc: 'Format pitch decks correctly. Presentation tasks 10% faster.',
        stat: 'presentation', delta: 1, requires: [],
        xpCost: 1,
      },
      {
        id: 'presentation-2', name: 'Pixel Pusher', tier: 2,
        desc: 'Perfect alignment, colour consistency, font mastery. Impressiveness +1.',
        stat: 'presentation', delta: 2, requires: ['presentation-1'],
        xpCost: 2,
      },
      {
        id: 'presentation-3', name: 'Pitchbook Pro', tier: 3,
        desc: 'Narrative-driven presentations. Clients impressed. MD shouts 30% less.',
        stat: 'presentation', delta: 2, requires: ['presentation-2'],
        xpCost: 3,
      },
    ],
  },

  // ── SOCIAL BRANCH ──────────────────────────────────────────────
  social: {
    label: 'Social',
    color: '#c9a84c',
    skills: [
      {
        id: 'networking-1', name: 'Business Card',  tier: 1,
        desc: 'Know everyone\'s name. Occasional tip-offs about incoming work.',
        stat: 'networking', delta: 1, requires: [],
        xpCost: 1,
      },
      {
        id: 'networking-2', name: 'Drinks Circuit', tier: 2,
        desc: 'After-work relationships. Unlock bonus XP from social events.',
        stat: 'networking', delta: 2, requires: ['networking-1'],
        xpCost: 2,
      },
      {
        id: 'networking-3', name: 'Deal Maker', tier: 3,
        desc: 'Your network is your net worth. Occasional free task completions.',
        stat: 'networking', delta: 2, requires: ['networking-2'],
        xpCost: 3,
      },
      {
        id: 'managing-up-1', name: 'Yes Man', tier: 1,
        desc: 'Agree first, think later. MD burnout penalties reduced 15%.',
        stat: 'networking', delta: 1, requires: [],
        xpCost: 1,
      },
      {
        id: 'managing-up-2', name: 'Status Update Pro', tier: 2,
        desc: 'Proactive communication. MD is 20% less likely to blow up.',
        stat: 'networking', delta: 1, requires: ['managing-up-1'],
        xpCost: 2,
      },
      {
        id: 'managing-up-3', name: 'Trusted Advisor', tier: 3,
        desc: 'MD actually listens to you. Emergency task penalties halved.',
        stat: 'networking', delta: 2, requires: ['managing-up-2', 'networking-2'],
        xpCost: 3,
      },
    ],
  },

  // ── SURVIVAL BRANCH ────────────────────────────────────────────
  survival: {
    label: 'Survival',
    color: '#27ae60',
    skills: [
      {
        id: 'caffeine-1', name: 'Double Espresso', tier: 1,
        desc: 'Coffee restores 5 extra burnout points. You are permanently wired.',
        stat: 'caffeine', delta: 1, requires: [],
        xpCost: 1,
      },
      {
        id: 'caffeine-2', name: 'Intravenous Drip', tier: 2,
        desc: 'Coffee restores 15 extra burnout. Hands shake slightly.',
        stat: 'caffeine', delta: 2, requires: ['caffeine-1'],
        xpCost: 2,
      },
      {
        id: 'caffeine-3', name: 'Caffeine Ascendant', tier: 3,
        desc: 'Sleep is optional. Burnout accumulation at night reduced 50%.',
        stat: 'caffeine', delta: 2, requires: ['caffeine-2'],
        xpCost: 3,
      },
      {
        id: 'resilience-1', name: 'Thick Skin', tier: 1,
        desc: 'Insults bounce off. Verbal abuse events reduce burnout 10% less.',
        stat: 'resilience', delta: 1, requires: [],
        xpCost: 1,
      },
      {
        id: 'resilience-2', name: 'Dead Inside', tier: 2,
        desc: 'Emotional range narrows. Burnout cap effectively +10. Existential dread.',
        stat: 'resilience', delta: 2, requires: ['resilience-1'],
        xpCost: 2,
      },
      {
        id: 'resilience-3', name: 'Goldman Mindset', tier: 3,
        desc: 'You have transcended discomfort. Burnout events 30% weaker. Is it worth it?',
        stat: 'resilience', delta: 2, requires: ['resilience-2'],
        xpCost: 3,
      },
      {
        id: 'imposter-1', name: 'Fake It', tier: 1,
        desc: 'Appear confident. Reduces miss-penalty burnout by 10%.',
        stat: 'resilience', delta: 1, requires: [],
        xpCost: 1,
      },
      {
        id: 'imposter-2', name: 'Make It', tier: 2,
        desc: 'The confidence becomes real. Puzzle time limits +20%.',
        stat: 'resilience', delta: 1, requires: ['imposter-1'],
        xpCost: 2,
      },
    ],
  },
};

// Flatten all skills into a map
export const ALL_SKILLS = (() => {
  const map = {};
  for (const branch of Object.values(SKILL_TREE)) {
    for (const sk of branch.skills) map[sk.id] = sk;
  }
  return map;
})();

export class Character {
  constructor() {
    this.name       = 'You';
    this.background = 'finance';  // 'finance' | 'engineering' | 'liberal-arts'

    // Base stats (1-10)
    this.stats = {
      modeling:     3,
      valuation:    3,
      presentation: 3,
      networking:   3,
      resilience:   3,
      caffeine:     3,
    };

    this.level     = 1;
    this.xp        = 0;
    this.xpToNext  = 100;
    this.skillPoints = 0;        // unspent points

    this.unlockedSkills = new Set(); // set of skill IDs
    this.promotionLevel = 0;     // 0=Analyst, 1=Sr.Analyst, 2=Associate

    this.totalTasksCompleted = 0;
    this.totalBurnoutEpisodes = 0;
    this.daysSurvived        = 0;
  }

  get rankTitle() {
    return ['Analyst', 'Senior Analyst', 'Associate', 'Vice President'][this.promotionLevel] || 'Legend';
  }

  applyBackground(bg) {
    this.background = bg;
    const boosts = {
      'finance':      { modeling: 2, valuation: 2 },
      'engineering':  { modeling: 3, caffeine: 1 },
      'liberal-arts': { networking: 2, presentation: 2 },
      'mba':          { networking: 3, resilience: 1 },
    };
    const b = boosts[bg] || {};
    for (const [k, v] of Object.entries(b)) {
      this.stats[k] = Math.min(10, this.stats[k] + v);
    }
  }

  gainXP(amount) {
    this.xp += amount;
    const events = [];
    while (this.xp >= this.xpToNext) {
      this.xp        -= this.xpToNext;
      this.level     += 1;
      this.skillPoints += 1;
      this.xpToNext   = Math.floor(this.xpToNext * 1.4);
      events.push({ type: 'level-up', level: this.level });
    }
    return events;
  }

  xpFraction() { return this.xp / this.xpToNext; }

  canUnlock(skillId) {
    const sk = ALL_SKILLS[skillId];
    if (!sk) return false;
    if (this.unlockedSkills.has(skillId)) return false;
    if (this.skillPoints < sk.xpCost) return false;
    return sk.requires.every(r => this.unlockedSkills.has(r));
  }

  unlock(skillId) {
    if (!this.canUnlock(skillId)) return false;
    const sk = ALL_SKILLS[skillId];
    this.unlockedSkills.add(skillId);
    this.skillPoints -= sk.xpCost;
    this.stats[sk.stat] = Math.min(10, this.stats[sk.stat] + sk.delta);
    return true;
  }

  /** Effective time multiplier for a puzzle type based on stats */
  taskTimeMultiplier(type) {
    let base = 1.0;
    if (type === 'dcf' || type === 'model') {
      base -= (this.stats.modeling - 3) * 0.06;
    } else if (type === 'valuation') {
      base -= (this.stats.valuation - 3) * 0.06;
    } else if (type === 'pitch') {
      base -= (this.stats.presentation - 3) * 0.06;
    }
    if (this.unlockedSkills.has('imposter-2')) base *= 0.8;
    return Math.max(0.4, base);
  }

  serialize() {
    return {
      name: this.name, background: this.background,
      stats: { ...this.stats },
      level: this.level, xp: this.xp, xpToNext: this.xpToNext,
      skillPoints: this.skillPoints,
      unlockedSkills: [...this.unlockedSkills],
      promotionLevel: this.promotionLevel,
      totalTasksCompleted: this.totalTasksCompleted,
      totalBurnoutEpisodes: this.totalBurnoutEpisodes,
      daysSurvived: this.daysSurvived,
    };
  }

  static deserialize(data) {
    const c = new Character();
    Object.assign(c, data);
    c.stats = { ...data.stats };
    c.unlockedSkills = new Set(data.unlockedSkills);
    return c;
  }
}
