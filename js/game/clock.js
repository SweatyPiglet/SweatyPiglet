/**
 * In-game clock — maps real time to game time.
 * 1 real second = 2 game minutes (so a full game day ~= 12 real minutes)
 */

const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const DAYS_SHORT = ['SUN','MON','TUE','WED','THU','FRI','SAT'];

export class GameClock {
  constructor() {
    this.totalMinutes = 0;   // in-game minutes since start
    this.startHour    = 9;   // 9am Monday morning
    this.realSecondsPerGameMinute = 0.5; // 0.5s real = 1 game minute
    this._acc = 0;           // accumulator in real seconds
  }

  get minute()    { return ((this.startHour * 60 + this.totalMinutes) % 60); }
  get hour()      { return Math.floor((this.startHour * 60 + this.totalMinutes) / 60) % 24; }
  get day()       { return Math.floor((this.startHour * 60 + this.totalMinutes) / (24 * 60)) + 1; }
  get dayOfWeek() { return (1 + Math.floor((this.startHour * 60 + this.totalMinutes) / (24 * 60))) % 7; } // 0=Sun, 1=Mon...
  get week()      { return Math.floor((this.day - 1) / 5) + 1; }

  get timeString() {
    const h = String(this.hour).padStart(2,'0');
    const m = String(this.minute).padStart(2,'0');
    return `${h}:${m}`;
  }

  get dayName() { return DAYS[this.dayOfWeek]; }
  get dayShort() { return DAYS_SHORT[this.dayOfWeek]; }

  /** Returns true if a new in-game day just started */
  tick(dtSeconds) {
    this._acc += dtSeconds;
    const newMinutes = Math.floor(this._acc / this.realSecondsPerGameMinute);
    if (newMinutes === 0) return { newDay: false, newHour: false };

    this._acc -= newMinutes * this.realSecondsPerGameMinute;
    const prevDay  = this.day;
    const prevHour = this.hour;
    this.totalMinutes += newMinutes;

    return {
      newDay:  this.day  !== prevDay,
      newHour: this.hour !== prevHour,
      hour:    this.hour,
      day:     this.day,
    };
  }

  /** Advance to next 9am (used for "skip to morning") */
  skipToMorning() {
    const minutesToMidnight = (24 - this.hour) * 60 - this.minute;
    this.totalMinutes += minutesToMidnight + 9 * 60;
  }
}
