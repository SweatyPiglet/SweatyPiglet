/**
 * MD Meeting / Interrogation Puzzle — answer rapid-fire questions correctly.
 */

const QUESTION_POOLS = [
  // Finance fundamentals
  {
    q: 'Harrington stares at you. "Walk me through a DCF."',
    answers: [
      { text: 'Project free cash flows, discount at WACC, add terminal value using Gordon Growth.', correct: true },
      { text: 'Take EBITDA, apply an EV/EBITDA multiple, subtract net debt.', correct: false },
      { text: 'Sum up historical earnings and apply a growth rate.', correct: false },
    ],
    feedback: {
      right: '"Fine." He looks back at his notes. You passed.',
      wrong: '"That\'s a comparable company analysis. Do you know the difference?" +12 burnout.',
    },
    burnoutOnFail: 12,
  },
  {
    q: '"What\'s the difference between enterprise value and equity value?"',
    answers: [
      { text: 'Enterprise value includes debt and cash; equity value is just what equity holders own.', correct: true },
      { text: 'They\'re the same thing — market cap.', correct: false },
      { text: 'Equity value is market cap minus book value.', correct: false },
    ],
    feedback: {
      right: 'He nods, barely. Good.',
      wrong: '"Go back to basics. This is day one stuff." He moves on, disappointed.',
    },
    burnoutOnFail: 10,
  },
  {
    q: '"How do you calculate WACC?"',
    answers: [
      { text: 'Weighted average of cost of equity (CAPM) and after-tax cost of debt, weighted by capital structure.', correct: true },
      { text: 'Take the risk-free rate and add a market risk premium.', correct: false },
      { text: 'Divide EBIT by total capital invested.', correct: false },
    ],
    feedback: {
      right: '"Correct." A rare moment of non-disapproval.',
      wrong: '"That\'s CAPM, not WACC. Different concept." He writes something down.',
    },
    burnoutOnFail: 11,
  },
  {
    q: '"If depreciation goes up by $10M, what happens to the cash flow statement?"',
    answers: [
      { text: 'Net income falls $7M (after tax at 30%), then added back fully in operating CF — net effect: +$3M.', correct: true },
      { text: 'Cash flows decrease by $10M.', correct: false },
      { text: 'No change — depreciation is non-cash.', correct: false },
    ],
    feedback: {
      right: '"Good. You understand the linkage." First sentence of praise in weeks.',
      wrong: '"Follow the linkage. Income statement to balance sheet to cash flow." He pinches his nose.',
    },
    burnoutOnFail: 14,
  },
  {
    q: '"What multiple would you use to value a company with negative EBITDA?"',
    answers: [
      { text: 'EV/Revenue, price-to-sales, or a DCF with longer-horizon projections.', correct: true },
      { text: 'EV/EBITDA — just use trailing twelve months.', correct: false },
      { text: 'P/E ratio.', correct: false },
    ],
    feedback: {
      right: '"Exactly right." He almost looks impressed.',
      wrong: '"You can\'t apply EV/EBITDA to a negative number. Think." He taps the table.',
    },
    burnoutOnFail: 10,
  },
  {
    q: '"What\'s an LBO, and why do private equity firms use leverage?"',
    answers: [
      { text: 'Leveraged buyout — uses debt to amplify equity returns by reducing the equity check and benefiting from tax-deductibility of interest.', correct: true },
      { text: 'Long-term buyout — an acquisition paid over time.', correct: false },
      { text: 'A merger financed by the acquired company\'s assets.', correct: false },
    ],
    feedback: {
      right: '"Good. The tax shield matters too — don\'t forget it."',
      wrong: '"LBO means leveraged buyout. The whole point is the leverage."',
    },
    burnoutOnFail: 13,
  },
  {
    q: 'Client CFO: "Your EV/EBITDA of 14x seems high. How do you defend it?"',
    answers: [
      { text: 'Comparable transactions averaged 13-15x. Our target is at the high end given strong growth and defensible margins.', correct: true },
      { text: 'That\'s just what the market pays.', correct: false },
      { text: '"I can adjust it lower if you prefer."', correct: false },
    ],
    feedback: {
      right: 'The client nods. Harrington exhales. You held the line.',
      wrong: 'Harrington cuts in and takes over. You are dismissed from the meeting.',
    },
    burnoutOnFail: 18,
  },
  {
    q: '"Terminal value is $900M, NPV of cash flows is $300M. What\'s the share of terminal value in total EV?"',
    answers: [
      { text: '75% — $900M / ($900M + $300M) = $1.2B total, TV is 75%.', correct: true },
      { text: '300% — TV is 3x the cash flows.', correct: false },
      { text: '66.7% — the DCF period is worth 33%.', correct: false },
    ],
    feedback: {
      right: '"Good maths under pressure."',
      wrong: '"That\'s not right. Basic division." He writes a number on his notepad and shows you.',
    },
    burnoutOnFail: 9,
  },
  {
    q: '"Name three reasons why a strategic acquirer might pay a higher price than a PE fund."',
    answers: [
      { text: 'Synergies (cost and revenue), lower cost of capital, and strategic fit create more value than financial return alone.', correct: true },
      { text: 'They have more money.', correct: false },
      { text: 'PE firms only do LBOs, so they\'re constrained.', correct: false },
    ],
    feedback: {
      right: '"Yes. Synergies, cost of capital, strategic value. Good."',
      wrong: '"That is not an answer. Think structurally."',
    },
    burnoutOnFail: 11,
  },
  {
    q: '"You\'ve been awake 28 hours. I don\'t care. Which valuation method gives the highest value — DCF, Comps, or Precedent Transactions?"',
    answers: [
      { text: 'Typically: Precedent Transactions > DCF > Comps. M&A premia inflate transaction multiples.', correct: true },
      { text: 'DCF always gives the highest value.', correct: false },
      { text: 'Comps — public markets price in growth expectations.', correct: false },
    ],
    feedback: {
      right: '"Correct. Now go fix the model." He leaves. Meeting over.',
      wrong: '"No. Precedents > DCF > Comps typically. Learn the hierarchy."',
    },
    burnoutOnFail: 12,
  },
];

export class MeetingPuzzle {
  constructor(container, task, character, onComplete) {
    this.container  = container;
    this.task       = task;
    this.character  = character;
    this.onComplete = onComplete;

    // Pick 5 questions
    const shuffled  = [...QUESTION_POOLS].sort(() => Math.random() - 0.5);
    this.questions  = shuffled.slice(0, 5);
    this.qIndex     = 0;
    this.correctCount = 0;
    this.totalBurnout = 0;
    this.timeLeft   = Math.floor(task.timeLimit * character.taskTimeMultiplier('meeting'));
    this._timerRef  = null;
    this.answered   = false;

    this.render();
    this.startTimer();
  }

  render() {
    this.container.innerHTML = `
      <div class="puzzle-title">🤝 MD Interrogation</div>
      <div class="puzzle-subtitle">Answer correctly. You are standing at the whiteboard. The MD is watching.</div>
      <div style="display:flex;gap:1rem;align-items:center;margin-bottom:.75rem">
        <div class="puzzle-timer" id="meet-timer">${this._fmtTime()}</div>
        <div style="font-size:.75rem;color:var(--muted)" id="meet-progress">Question 1 of ${this.questions.length}</div>
        <div style="flex:1"></div>
        <div style="font-size:.75rem;color:var(--gold)" id="meet-score">Correct: 0/${this.questions.length}</div>
      </div>
      <div id="meet-question-area"></div>
    `;
    this._renderQuestion();
  }

  _renderQuestion() {
    const q   = this.questions[this.qIndex];
    const el  = document.getElementById('meet-question-area');
    const progress = document.getElementById('meet-progress');
    const scoreEl  = document.getElementById('meet-score');
    if (progress) progress.textContent = `Question ${this.qIndex+1} of ${this.questions.length}`;
    if (scoreEl)  scoreEl.textContent  = `Correct: ${this.correctCount}/${this.questions.length}`;

    // Shuffle answers
    const shuffled = [...q.answers].map((a,i) => ({...a, origIdx: i})).sort(() => Math.random()-0.5);

    el.innerHTML = `
      <div class="meeting-question">${q.q}</div>
      <div class="meeting-choices" id="meeting-choices">
        ${shuffled.map((a,i) => `
          <button class="meeting-choice" data-correct="${a.correct}">
            <span style="color:var(--gold);margin-right:.5rem">${String.fromCharCode(65+i)}.</span>
            ${a.text}
          </button>
        `).join('')}
      </div>
      <div id="meet-feedback" style="margin-top:.75rem;min-height:50px;font-size:.85rem;
           padding:.75rem;background:var(--surface);border:1px solid var(--border);display:none"></div>
    `;

    document.querySelectorAll('.meeting-choice').forEach(btn => {
      btn.addEventListener('click', () => {
        if (this.answered) return;
        this.answered = true;

        const correct = btn.dataset.correct === 'true';
        btn.classList.add(correct ? 'correct' : 'wrong');

        // Mark the correct one if they got it wrong
        if (!correct) {
          document.querySelectorAll('.meeting-choice').forEach(b => {
            if (b.dataset.correct === 'true') b.classList.add('correct');
          });
          this.totalBurnout += q.burnoutOnFail;
        } else {
          this.correctCount++;
        }

        const fb = document.getElementById('meet-feedback');
        fb.style.display = 'block';
        fb.style.color   = correct ? 'var(--green)' : 'var(--red-bright)';
        fb.textContent   = correct ? q.feedback.right : q.feedback.wrong;

        // Advance after delay
        setTimeout(() => this._advance(), 2200);
      });
    });

    this.answered = false;
  }

  _advance() {
    this.qIndex++;
    if (this.qIndex >= this.questions.length) {
      this.submit();
    } else {
      this._renderQuestion();
    }
  }

  submit() {
    clearInterval(this._timerRef);

    const rawScore   = Math.round((this.correctCount / this.questions.length) * 100);
    const timeBonus  = Math.floor((this.timeLeft / (this.task.timeLimit * this.character.taskTimeMultiplier('meeting'))) * 20);
    const finalScore = Math.min(100, rawScore + timeBonus);
    const grade      = finalScore >= 90 ? 'A' : finalScore >= 70 ? 'B' : finalScore >= 50 ? 'C' : 'D';
    const gradeClass = finalScore >= 70 ? 'pass' : 'fail';

    const feedbacks = {
      A: '"Good." The highest praise Harrington gives.',
      B: 'You answered most correctly. A few gaps to study.',
      C: 'The meeting went long. Chen kept jumping in to save you.',
      D: 'The client looked confused. Harrington is fuming. You are on thin ice.',
    };

    this.container.innerHTML = `
      <div class="puzzle-title">🤝 MD Interrogation — Complete</div>
      <div class="puzzle-result">
        <div class="result-grade ${gradeClass}">${grade}</div>
        <div style="font-size:1.1rem;color:var(--white)">${this.correctCount}/${this.questions.length} correct answers</div>
        <div class="result-feedback">${feedbacks[grade]}</div>
        ${this.totalBurnout > 0 ? `<div style="font-size:.8rem;color:var(--red-bright)">Burnout from wrong answers: +${this.totalBurnout}</div>` : ''}
        <div style="font-size:.85rem;color:var(--accent)">Score: ${finalScore}/100 · XP: ${Math.floor(this.task.xpReward * finalScore / 100)}</div>
        <button class="menu-btn primary" id="meet-done">LEAVE THE ROOM</button>
      </div>
    `;

    document.getElementById('meet-done').addEventListener('click', () => {
      this.onComplete(finalScore, this.totalBurnout);
    });
  }

  startTimer() {
    this._timerRef = setInterval(() => {
      this.timeLeft--;
      const el = document.getElementById('meet-timer');
      if (el) {
        el.textContent = this._fmtTime();
        el.className = 'puzzle-timer' + (this.timeLeft < 30 ? ' urgent' : '');
      }
      if (this.timeLeft <= 0) { clearInterval(this._timerRef); this.submit(); }
    }, 1000);
  }

  _fmtTime() {
    const m = Math.floor(this.timeLeft / 60), s = this.timeLeft % 60;
    return `${m}:${String(s).padStart(2,'0')}`;
  }

  destroy() { clearInterval(this._timerRef); }
}
