/**
 * Central game state — the source of truth that all systems read from.
 */

import { Character }      from './game/character.js';
import { BurnoutSystem }  from './game/burnout.js';
import { TaskManager }    from './game/tasks.js';
import { EventManager }   from './game/events.js';
import { GameClock }      from './game/clock.js';
import { InputHandler }   from './engine/input.js';

export class GameState {
  constructor() {
    this.character = new Character();
    this.burnout   = new BurnoutSystem(this.character);
    this.tasks     = new TaskManager(this.character);
    this.clock     = new GameClock();
    this.events    = new EventManager(this.character, this.burnout, this.tasks);
    this.input     = new InputHandler();

    this.phase     = 'intro';  // 'intro' | 'interview' | 'playing' | 'paused' | 'gameover'
    this.paused    = false;
    this.dialogOpen = false;
    this.puzzleOpen = false;

    this.activePuzzle   = null;
    this.currentTask    = null;

    // Flags
    this.firstDay       = true;
    this.promotionReady = false;
    this._dayNumber     = 0;

    // Callbacks
    this._callbacks = {};
  }

  on(event, fn) {
    if (!this._callbacks[event]) this._callbacks[event] = [];
    this._callbacks[event].push(fn);
    return () => this._callbacks[event] = this._callbacks[event].filter(f => f !== fn);
  }

  emit(event, data) {
    (this._callbacks[event] || []).forEach(fn => fn(data));
  }

  /** Apply character creation results from interview */
  applyCharacterCreation(result) {
    this.character.name       = result.name;
    this.character.background = result.background;
    for (const [stat, val] of Object.entries(result.stats)) {
      this.character.stats[stat] = val;
    }
  }

  /** Main update tick — called each animation frame */
  tick(dtSeconds) {
    if (this.paused || this.phase !== 'playing') return;

    // Clock
    const clockResult = this.clock.tick(dtSeconds);

    // Task timers
    this.tasks.tick(dtSeconds);

    // Burnout passive tick
    this.burnout.tick(this.clock.hour, this.character);

    // New day handling
    if (clockResult.newDay) {
      this._onNewDay(clockResult.day);
    }

    // Event evaluation (every in-game hour)
    if (clockResult.newHour) {
      this.events.evaluate(this.clock.hour, this.clock.dayOfWeek);
    }

    // Check burnout death
    if (this.burnout.isDead) {
      this.emit('game-over', { type: 'burnout' });
    }

    // Check promotion condition
    if (!this.promotionReady && this._checkPromotionCondition()) {
      this.promotionReady = true;
      this.emit('promotion-ready', {});
    }

    // Drain burnout events and emit them
    const burnoutEvents = this.burnout.drainPending();
    for (const ev of burnoutEvents) {
      this.emit('burnout-event', ev);
    }
  }

  _onNewDay(dayNumber) {
    this._dayNumber = dayNumber;
    this.character.daysSurvived = dayNumber;
    this.tasks.onNewDay(dayNumber);
    this.events.onNewDay(dayNumber);
    this.emit('new-day', { day: dayNumber });
  }

  _checkPromotionCondition() {
    return (
      this.character.level >= 6 &&
      this.character.totalTasksCompleted >= 12 &&
      this.character.stats.valuation >= 6 &&
      this.character.stats.modeling  >= 6
    );
  }

  /** Complete a task and award XP */
  completeTask(taskId, score, extraBurnout = 0) {
    const result = this.tasks.completeTask(taskId, score);
    if (!result) return;

    const { task, xp } = result;
    const xpEvents = this.character.gainXP(xp);

    // Burnout recovery for good scores
    if (score >= 85) this.burnout.applyEvent('task-done');
    else if (score < 40) this.burnout.applyRaw(8, 'Poor task performance');

    if (extraBurnout > 0) this.burnout.applyRaw(extraBurnout);

    for (const ev of xpEvents) {
      if (ev.type === 'level-up') this.emit('level-up', ev);
    }

    this.emit('task-complete', { task, xp, score });
    return result;
  }

  /** Apply a named burnout event */
  applyBurnoutEvent(eventId) {
    const result = this.burnout.applyEvent(eventId);
    this.emit('burnout-event', result);
    return result;
  }
}
