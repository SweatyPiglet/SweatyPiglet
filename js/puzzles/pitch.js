/**
 * Pitch Deck Puzzle — arrange slides in the correct order,
 * then spot the deliberate errors.
 */

const SLIDE_SETS = [
  {
    id: 'ib-pitch',
    title: 'M&A Pitch Book — Hartman Industries',
    description: 'Arrange the pitch deck slides in the correct order. Drag to reorder.',
    slides: [
      { id: 's1', title: 'Executive Summary',            icon: '📌', correctPos: 1, desc: 'Key deal highlights and recommendation.' },
      { id: 's2', title: 'Company Overview',             icon: '🏢', correctPos: 2, desc: 'Business description, history, products.' },
      { id: 's3', title: 'Industry Landscape',           icon: '🌍', correctPos: 3, desc: 'Market size, growth drivers, competition.' },
      { id: 's4', title: 'Financial Performance',        icon: '📈', correctPos: 4, desc: 'Historical revenue, EBITDA, margin trends.' },
      { id: 's5', title: 'Financial Projections',        icon: '🔭', correctPos: 5, desc: 'Forward-looking model, assumptions.' },
      { id: 's6', title: 'Comparable Companies',         icon: '⚖️', correctPos: 6, desc: 'Trading multiples of similar public companies.' },
      { id: 's7', title: 'Precedent Transactions',       icon: '🤝', correctPos: 7, desc: 'M&A deal comps and acquisition premiums.' },
      { id: 's8', title: 'Discounted Cash Flow Analysis',icon: '💰', correctPos: 8, desc: 'DCF valuation and sensitivity analysis.' },
      { id: 's9', title: 'Valuation Summary (Football Field)', icon: '🏈', correctPos: 9, desc: 'Consolidated valuation range.' },
      { id: 's10',title: 'Appendix',                    icon: '📎', correctPos: 10, desc: 'Supporting schedules and data.' },
    ],
  },
  {
    id: 'roadshow',
    title: 'IPO Roadshow — NexusTech',
    description: 'Reorder these slides for the IPO roadshow presentation.',
    slides: [
      { id: 'r1', title: 'Investment Highlights',        icon: '⭐', correctPos: 1, desc: 'Why investors should care.' },
      { id: 'r2', title: 'Company Mission & Vision',     icon: '🎯', correctPos: 2, desc: 'What we do and why.' },
      { id: 'r3', title: 'Market Opportunity',           icon: '🌐', correctPos: 3, desc: 'TAM, SAM, SOM.' },
      { id: 'r4', title: 'Product / Technology',         icon: '⚙️', correctPos: 4, desc: 'Core technology, differentiation.' },
      { id: 'r5', title: 'Business Model',               icon: '💼', correctPos: 5, desc: 'How we make money.' },
      { id: 'r6', title: 'Go-to-Market Strategy',        icon: '🚀', correctPos: 6, desc: 'Customer acquisition, channels.' },
      { id: 'r7', title: 'Financial Summary',            icon: '📊', correctPos: 7, desc: 'Revenue, growth, unit economics.' },
      { id: 'r8', title: 'Use of Proceeds',              icon: '🏦', correctPos: 8, desc: 'What the IPO money funds.' },
      { id: 'r9', title: 'Management Team',              icon: '👥', correctPos: 9, desc: 'Key leadership bios.' },
      { id: 'r10',title: 'Risk Factors',                 icon: '⚠️', correctPos: 10, desc: 'Required disclosures.' },
    ],
  },
];

function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export class PitchPuzzle {
  constructor(container, task, character, onComplete) {
    this.container  = container;
    this.task       = task;
    this.character  = character;
    this.onComplete = onComplete;

    const setIdx    = Math.floor(Math.random() * SLIDE_SETS.length);
    this.set        = SLIDE_SETS[setIdx];
    this.slides     = shuffleArray(this.set.slides.map(s => ({ ...s })));
    this.dragSrc    = null;
    this.timeLeft   = Math.floor(task.timeLimit * character.taskTimeMultiplier('pitch'));
    this._timerRef  = null;

    this.render();
    this.startTimer();
  }

  render() {
    this.container.innerHTML = `
      <div class="puzzle-title">📋 ${this.set.title}</div>
      <div class="puzzle-subtitle">${this.set.description}</div>
      <div style="display:flex;gap:1rem;align-items:center;margin-bottom:.75rem">
        <div class="puzzle-timer" id="pitch-timer">${this._fmtTime()}</div>
        <div style="font-size:.75rem;color:var(--muted)">Drag and drop slides into the correct order</div>
        <div style="flex:1"></div>
        <button class="menu-btn" id="pitch-check-btn">CHECK ORDER</button>
        <button class="menu-btn primary" id="pitch-submit-btn">SUBMIT TO MD</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem">
        <div>
          <div style="font-size:.65rem;color:var(--muted);margin-bottom:.4rem;letter-spacing:.1em">SLIDES (DRAG TO REORDER)</div>
          <div class="slide-list" id="slide-list"></div>
        </div>
        <div>
          <div style="font-size:.65rem;color:var(--muted);margin-bottom:.4rem;letter-spacing:.1em">SLIDE DETAILS</div>
          <div id="slide-detail" style="background:var(--surface);border:1px solid var(--border);
               padding:1rem;min-height:200px;font-size:.8rem;color:var(--muted)">
            Click a slide to see details
          </div>
          <div id="order-feedback" style="margin-top:.75rem;font-size:.8rem;min-height:80px"></div>
        </div>
      </div>
    `;

    this._renderSlides();
    document.getElementById('pitch-check-btn').addEventListener('click', () => this._checkOrder());
    document.getElementById('pitch-submit-btn').addEventListener('click', () => this.submit());
  }

  _renderSlides() {
    const list = document.getElementById('slide-list');
    list.innerHTML = this.slides.map((s, i) => `
      <div class="slide-item" draggable="true" data-idx="${i}" id="slide-${s.id}">
        <div class="slide-num">${i + 1}</div>
        <div class="slide-icon">${s.icon}</div>
        <div>
          <div style="color:var(--white);font-size:.85rem">${s.title}</div>
        </div>
      </div>
    `).join('');

    list.querySelectorAll('.slide-item').forEach(el => {
      el.addEventListener('dragstart', e => {
        this.dragSrc = parseInt(el.dataset.idx);
        e.dataTransfer.effectAllowed = 'move';
      });
      el.addEventListener('dragover', e => {
        e.preventDefault();
        el.classList.add('drag-over');
      });
      el.addEventListener('dragleave', () => el.classList.remove('drag-over'));
      el.addEventListener('drop', e => {
        e.preventDefault();
        el.classList.remove('drag-over');
        const target = parseInt(el.dataset.idx);
        if (this.dragSrc !== null && this.dragSrc !== target) {
          const tmp = this.slides[this.dragSrc];
          this.slides[this.dragSrc] = this.slides[target];
          this.slides[target] = tmp;
          this._renderSlides();
        }
        this.dragSrc = null;
      });
      el.addEventListener('click', () => {
        const idx = parseInt(el.dataset.idx);
        const s = this.slides[idx];
        const detail = document.getElementById('slide-detail');
        detail.innerHTML = `
          <div style="font-size:2rem;margin-bottom:.5rem">${s.icon}</div>
          <div style="font-size:1rem;color:var(--white);margin-bottom:.3rem">${s.title}</div>
          <div style="color:var(--muted)">${s.desc}</div>
          <div style="margin-top:.75rem;font-size:.7rem;color:var(--accent)">
            Correct position: #${s.correctPos}
          </div>
        `;
      });
    });
  }

  _checkOrder() {
    let correct = 0;
    const feedback = [];
    for (let i = 0; i < this.slides.length; i++) {
      if (this.slides[i].correctPos === i + 1) {
        correct++;
      } else {
        feedback.push(`Slide "${this.slides[i].title}" should be at position ${this.slides[i].correctPos}, not ${i+1}.`);
      }
    }

    const el = document.getElementById('order-feedback');
    if (correct === this.slides.length) {
      el.innerHTML = `<div style="color:var(--green)">✓ Perfect order! Ready to submit.</div>`;
    } else {
      el.innerHTML = `
        <div style="color:var(--gold)">⚠ ${correct}/${this.slides.length} slides in correct position</div>
        <div style="color:var(--muted);font-size:.7rem;margin-top:.3rem">${feedback.slice(0,3).join('<br>')}</div>
      `;
    }
  }

  submit() {
    clearInterval(this._timerRef);

    let correct = 0;
    for (let i = 0; i < this.slides.length; i++) {
      if (this.slides[i].correctPos === i + 1) correct++;
    }

    const rawScore  = Math.round((correct / this.slides.length) * 100);
    const timeBonus = Math.floor((this.timeLeft / (this.task.timeLimit * this.character.taskTimeMultiplier('pitch'))) * 20);
    const finalScore = Math.min(100, rawScore + timeBonus);
    const grade = finalScore >= 90 ? 'A' : finalScore >= 75 ? 'B' : finalScore >= 55 ? 'C' : 'D';
    const gradeClass = finalScore >= 75 ? 'pass' : 'fail';

    const feedbacks = {
      A: 'Flawless deck. The narrative flows perfectly. Even Harrington was quiet.',
      B: 'Good structure. A couple of slides slightly out of sequence.',
      C: '"Why is the valuation before the comps?" — Chen, visibly frustrated.',
      D: 'The MD literally reshuffled the deck in front of the client. Embarrassing.',
    };

    this.container.innerHTML = `
      <div class="puzzle-title">📋 Pitch Deck — Results</div>
      <div class="puzzle-result">
        <div class="result-grade ${gradeClass}">${grade}</div>
        <div style="font-size:1.1rem;color:var(--white)">${correct}/${this.slides.length} slides in correct order</div>
        <div class="result-feedback">${feedbacks[grade]}</div>
        <div style="font-size:.85rem;color:var(--accent)">Score: ${finalScore}/100 · XP earned: ${Math.floor(this.task.xpReward * finalScore / 100)}</div>
        <button class="menu-btn primary" id="pitch-done">CLOSE</button>
      </div>
    `;

    document.getElementById('pitch-done').addEventListener('click', () => this.onComplete(finalScore));
  }

  startTimer() {
    this._timerRef = setInterval(() => {
      this.timeLeft--;
      const el = document.getElementById('pitch-timer');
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
