/**
 * DCF Puzzle — Build a simplified Discounted Cash Flow model.
 * Player fills in free cash flow projections and discount rate,
 * then the system calculates NPV. Graded on accuracy and speed.
 */

const DCF_SCENARIOS = [
  {
    id: 'hartman',
    company: 'Hartman Industries',
    industry: 'Industrial Conglomerate',
    year0Revenue: 850,   // $M
    growthRate:   0.12,  // target: 12%
    ebitdaMargin: 0.22,  // target: 22%
    capexPct:     0.08,  // target: 8% of rev
    daPct:        0.05,  // target: 5% of rev
    taxRate:      0.25,
    wacc:         0.095, // target: 9.5%
    termGrowth:   0.025, // target: 2.5%
    years:        5,
    hint: 'Mature industrial company. Stable margins. Use 9-10% WACC.',
  },
  {
    id: 'nexus',
    company: 'Nexus Capital Group',
    industry: 'Financial Services',
    year0Revenue: 320,
    growthRate:   0.18,
    ebitdaMargin: 0.35,
    capexPct:     0.03,
    daPct:        0.02,
    taxRate:      0.28,
    wacc:         0.115,
    termGrowth:   0.03,
    years:        5,
    hint: 'High-growth fintech-adjacent. Higher WACC reflects risk.',
  },
  {
    id: 'sunbridge',
    company: 'SunBridge Infrastructure',
    industry: 'Infrastructure / Utilities',
    year0Revenue: 1200,
    growthRate:   0.06,
    ebitdaMargin: 0.40,
    capexPct:     0.15,
    daPct:        0.08,
    taxRate:      0.22,
    wacc:         0.075,
    termGrowth:   0.02,
    years:        5,
    hint: 'Regulated utility. Low risk, low growth. Use 7-8% WACC.',
  },
];

function calcDCF(scenario, inputs) {
  const { growthRate, ebitdaMargin, capexPct, daPct, taxRate, wacc, termGrowth, year0Revenue, years } = scenario;
  const { inputWACC, inputTermGrowth, revenueGrowths, ebitdaMargins } = inputs;

  const w  = inputWACC / 100;
  const tg = inputTermGrowth / 100;

  let fcfs = [];
  let rev  = year0Revenue;
  let npv  = 0;

  for (let y = 1; y <= years; y++) {
    const g  = (revenueGrowths[y-1] || growthRate * 100) / 100;
    const em = (ebitdaMargins[y-1]  || ebitdaMargin * 100) / 100;
    rev = rev * (1 + g);
    const ebitda = rev * em;
    const da     = rev * daPct;
    const capex  = rev * capexPct;
    const ebit   = ebitda - da;
    const nopat  = ebit * (1 - taxRate);
    const fcf    = nopat + da - capex;
    const pv     = fcf / Math.pow(1 + w, y);
    fcfs.push({ y, rev, ebitda, fcf, pv });
    npv += pv;
  }

  // Terminal value
  const lastFCF  = fcfs[fcfs.length - 1]?.fcf || 0;
  const tv       = lastFCF * (1 + tg) / (w - tg);
  const tvPV     = tv / Math.pow(1 + w, years);
  npv += tvPV;

  return { fcfs, npv, tv, tvPV };
}

function targetDCF(scenario) {
  return calcDCF(scenario, {
    inputWACC:      scenario.wacc * 100,
    inputTermGrowth: scenario.termGrowth * 100,
    revenueGrowths: Array(scenario.years).fill(scenario.growthRate * 100),
    ebitdaMargins:  Array(scenario.years).fill(scenario.ebitdaMargin * 100),
  });
}

function scoreResult(userNPV, targetNPV) {
  const diff = Math.abs(userNPV - targetNPV) / targetNPV;
  if (diff < 0.03) return 100;
  if (diff < 0.07) return 85;
  if (diff < 0.12) return 70;
  if (diff < 0.20) return 50;
  if (diff < 0.35) return 30;
  return 10;
}

export class DCFPuzzle {
  constructor(container, task, character, onComplete) {
    this.container  = container;
    this.task       = task;
    this.character  = character;
    this.onComplete = onComplete;

    const scenarioIdx = Math.floor(Math.random() * DCF_SCENARIOS.length);
    this.scenario = DCF_SCENARIOS[scenarioIdx];

    this.timeLeft   = Math.floor(task.timeLimit * character.taskTimeMultiplier('dcf'));
    this._timerRef  = null;
    this.inputs     = {
      inputWACC:      +(this.scenario.wacc * 100).toFixed(1),
      inputTermGrowth: +(this.scenario.termGrowth * 100).toFixed(1),
      revenueGrowths: Array(this.scenario.years).fill(+(this.scenario.growthRate * 100).toFixed(1)),
      ebitdaMargins:  Array(this.scenario.years).fill(+(this.scenario.ebitdaMargin * 100).toFixed(1)),
    };

    this.render();
    this.startTimer();
  }

  render() {
    const s = this.scenario;
    this.container.innerHTML = `
      <div class="puzzle-title">📊 DCF Model — ${s.company}</div>
      <div class="puzzle-subtitle">${s.industry} · Year 0 Revenue: $${s.year0Revenue}M · Hint: ${s.hint}</div>
      <div style="display:flex;gap:1rem;align-items:center;margin-bottom:.5rem">
        <div class="puzzle-timer" id="dcf-timer">${this._fmtTime()}</div>
        <div style="font-size:.75rem;color:var(--muted)">Fill in the projections, then calculate NPV</div>
      </div>

      <table class="dcf-table" id="dcf-main-table">
        <thead>
          <tr>
            <th style="text-align:left">Metric ($M)</th>
            ${Array.from({length:s.years},(_,i)=>`<th>Year ${i+1}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Revenue Growth %</td>
            ${Array.from({length:s.years},(_,i)=>`
              <td><input type="number" id="g${i}" value="${this.inputs.revenueGrowths[i]}" step="0.1" min="0" max="50"></td>
            `).join('')}
          </tr>
          <tr>
            <td>EBITDA Margin %</td>
            ${Array.from({length:s.years},(_,i)=>`
              <td><input type="number" id="m${i}" value="${this.inputs.ebitdaMargins[i]}" step="0.1" min="0" max="80"></td>
            `).join('')}
          </tr>
          <tr class="output"><td colspan="${s.years+1}" style="padding:.3rem .6rem;font-size:.7rem;color:var(--muted)">── Calculated automatically ──</td></tr>
          <tr class="output"><td>Revenue</td>${Array.from({length:s.years},()=>`<td id="rev${Array.from({length:s.years}).indexOf(_)}">—</td>`).join('')}</tr>
          <tr class="output"><td>EBITDA</td>${Array.from({length:s.years},(_,i)=>`<td id="ebitda${i}">—</td>`).join('')}</tr>
          <tr class="output"><td>Free Cash Flow</td>${Array.from({length:s.years},(_,i)=>`<td id="fcf${i}">—</td>`).join('')}</tr>
          <tr class="output"><td>PV of FCF</td>${Array.from({length:s.years},(_,i)=>`<td id="pv${i}">—</td>`).join('')}</tr>
        </tbody>
      </table>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1rem;margin-top:.75rem">
        <div>
          <label style="font-size:.75rem;color:var(--muted)">WACC (%)</label>
          <input type="number" id="wacc-input" value="${this.inputs.inputWACC}" step="0.1" min="1" max="30"
            style="width:100%;background:var(--surface);border:1px solid var(--border);color:var(--accent);
                   font-family:var(--font-mono);font-size:.9rem;padding:.4rem;margin-top:.25rem">
        </div>
        <div>
          <label style="font-size:.75rem;color:var(--muted)">Terminal Growth Rate (%)</label>
          <input type="number" id="tg-input" value="${this.inputs.inputTermGrowth}" step="0.1" min="0" max="10"
            style="width:100%;background:var(--surface);border:1px solid var(--border);color:var(--accent);
                   font-family:var(--font-mono);font-size:.9rem;padding:.4rem;margin-top:.25rem">
        </div>
      </div>

      <div style="margin-top:.75rem;background:var(--surface);border:1px solid var(--border);padding:.75rem;
                  display:flex;align-items:center;gap:1.5rem">
        <div>
          <div style="font-size:.65rem;color:var(--muted)">ENTERPRISE VALUE (NPV)</div>
          <div id="npv-result" style="font-size:2rem;color:var(--gold);font-family:var(--font-ui);font-weight:700">—</div>
        </div>
        <div>
          <div style="font-size:.65rem;color:var(--muted)">TERMINAL VALUE</div>
          <div id="tv-result" style="font-size:1.1rem;color:var(--accent)">—</div>
        </div>
        <div style="flex:1"></div>
        <button class="menu-btn" id="dcf-calc-btn">CALCULATE</button>
        <button class="menu-btn primary" id="dcf-submit-btn" disabled>SUBMIT TO MD</button>
      </div>
    `;

    // Fix the "revenue" row (id was broken in template)
    const revRow = this.container.querySelectorAll('tr.output')[1];
    if (revRow) {
      const cells = revRow.querySelectorAll('td');
      cells[0].textContent = 'Revenue';
      for (let i = 0; i < s.years; i++) {
        if (cells[i+1]) cells[i+1].id = `rev${i}`;
      }
    }

    document.getElementById('dcf-calc-btn').addEventListener('click', () => this.calculate());
    document.getElementById('dcf-submit-btn').addEventListener('click', () => this.submit());
  }

  calculate() {
    const s = this.scenario;
    for (let i = 0; i < s.years; i++) {
      this.inputs.revenueGrowths[i] = parseFloat(document.getElementById(`g${i}`)?.value) || s.growthRate * 100;
      this.inputs.ebitdaMargins[i]  = parseFloat(document.getElementById(`m${i}`)?.value) || s.ebitdaMargin * 100;
    }
    this.inputs.inputWACC       = parseFloat(document.getElementById('wacc-input')?.value) || s.wacc * 100;
    this.inputs.inputTermGrowth = parseFloat(document.getElementById('tg-input')?.value) || s.termGrowth * 100;

    const result = calcDCF(s, this.inputs);
    const fmt = v => '$' + (v/1).toFixed(1) + 'M';

    for (let i = 0; i < result.fcfs.length; i++) {
      const f = result.fcfs[i];
      const revEl = document.getElementById(`rev${i}`);
      if (revEl) revEl.textContent = fmt(f.rev);
      const ebitdaEl = document.getElementById(`ebitda${i}`);
      if (ebitdaEl) ebitdaEl.textContent = fmt(f.ebitda);
      const fcfEl = document.getElementById(`fcf${i}`);
      if (fcfEl) fcfEl.textContent = fmt(f.fcf);
      const pvEl = document.getElementById(`pv${i}`);
      if (pvEl) pvEl.textContent = fmt(f.pv);
    }

    const npvEl = document.getElementById('npv-result');
    if (npvEl) npvEl.textContent = fmt(result.npv);
    const tvEl = document.getElementById('tv-result');
    if (tvEl) tvEl.textContent = fmt(result.tv);

    const submitBtn = document.getElementById('dcf-submit-btn');
    if (submitBtn) submitBtn.disabled = false;

    this._lastResult = result;
  }

  submit() {
    if (!this._lastResult) { this.calculate(); }
    clearInterval(this._timerRef);

    const target = targetDCF(this.scenario);
    const score  = scoreResult(this._lastResult.npv, target.npv);
    const timeBonus = Math.floor((this.timeLeft / (this.task.timeLimit * this.character.taskTimeMultiplier('dcf'))) * 20);
    const finalScore = Math.min(100, score + timeBonus);

    const grade  = score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 50 ? 'C' : 'D';
    const gradeClass = score >= 70 ? 'pass' : 'fail';
    const feedbacks = {
      A: 'Textbook execution. The MD actually nodded.',
      B: 'Solid work. A few assumptions could be tightened.',
      C: 'The NPV is in the ballpark. Chen raised an eyebrow.',
      D: 'Harrington threw the printout in the bin. Fix the WACC.',
    };

    this.container.innerHTML = `
      <div class="puzzle-title">📊 DCF Model — ${this.scenario.company}</div>
      <div class="puzzle-result">
        <div class="result-grade ${gradeClass}">${grade}</div>
        <div style="font-size:1.2rem;color:var(--white)">Your NPV: $${(this._lastResult.npv/1).toFixed(1)}M
          &nbsp;|&nbsp; Target: ~$${(target.npv/1).toFixed(0)}M</div>
        <div class="result-feedback">${feedbacks[grade]}</div>
        <div style="font-size:.85rem;color:var(--accent)">Score: ${finalScore}/100 · XP earned: ${Math.floor(this.task.xpReward * finalScore / 100)}</div>
        <button class="menu-btn primary" id="dcf-done-btn">CLOSE</button>
      </div>
    `;

    document.getElementById('dcf-done-btn').addEventListener('click', () => {
      this.onComplete(finalScore);
    });
  }

  startTimer() {
    this._timerRef = setInterval(() => {
      this.timeLeft--;
      const el = document.getElementById('dcf-timer');
      if (el) {
        el.textContent = this._fmtTime();
        el.className = 'puzzle-timer' + (this.timeLeft < 30 ? ' urgent' : '');
      }
      if (this.timeLeft <= 0) {
        clearInterval(this._timerRef);
        this.submit();
      }
    }, 1000);
  }

  _fmtTime() {
    const m = Math.floor(this.timeLeft / 60);
    const s = this.timeLeft % 60;
    return `${m}:${String(s).padStart(2,'0')}`;
  }

  destroy() { clearInterval(this._timerRef); }
}
