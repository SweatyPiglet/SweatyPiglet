/**
 * Email Triage Puzzle — prioritise, then respond to emails correctly.
 */

const EMAIL_SETS = [
  [
    {
      id: 'e1', from: 'richard.harrington@gb-bank.com', name: 'Richard Harrington',
      role: 'Managing Director',
      subject: 'RE: Hartman deck — URGENT CHANGES',
      preview: 'The valuation bridge on slide 22 is wrong...',
      body: 'The valuation bridge on slide 22 is wrong. The equity value doesn\'t foot to your DCF output. Fix it. I need the corrected version for the 8am board call.',
      priority: 'urgent',
      correctPriority: 1,
      responses: [
        { text: 'Reply: "Fixing now. Will send corrected version within 30 minutes."', correct: true,  burnout: -2, feedback: 'Correct. Acknowledge, fix, give a time.' },
        { text: 'Reply: "I don\'t see the error. Can you be more specific?"',          correct: false, burnout: +8, feedback: 'Wrong. Never ask an MD to explain themselves.' },
        { text: 'Forward to VP Chen with no comment.',                                 correct: false, burnout: +12,feedback: 'Do NOT forward an MD email without context. Career limiting.' },
        { text: 'Mark as read. Fix silently.',                                         correct: false, burnout: +5, feedback: 'Always acknowledge. Radio silence looks bad.' },
      ],
    },
    {
      id: 'e2', from: 'jessica.chen@gb-bank.com', name: 'Jessica Chen',
      role: 'Vice President',
      subject: 'Status check — where are we on Nexus CIM?',
      preview: 'Just want to make sure the draft is on track...',
      body: 'Just want to make sure the draft CIM is on track for Thursday. Can you send me what you have by end of day so I can review before it goes to Harrington?',
      priority: 'high',
      correctPriority: 2,
      responses: [
        { text: 'Reply: "On track. Will send draft by 5pm today."',                   correct: true,  burnout: -1, feedback: 'Good. Clear, committed, professional.' },
        { text: 'Reply: "Almost done, just need a bit more time."',                   correct: false, burnout: +3, feedback: 'Vague. Give a specific time.' },
        { text: 'No reply — send the draft when it\'s ready.',                        correct: false, burnout: +5, feedback: 'Always acknowledge a VP. They track responses.' },
      ],
    },
    {
      id: 'e3', from: 'tom.briggs@gb-bank.com', name: 'Tom Briggs',
      role: 'Second-Year Analyst',
      subject: 'Lunch today?',
      preview: 'Hey — are you free at 1pm?',
      body: 'Are you free at 1pm for a quick lunch? New Thai place opened on 46th.',
      priority: 'normal',
      correctPriority: 4,
      responses: [
        { text: 'Reply: "Can\'t today — slammed. Another time!"', correct: true,  burnout: 0,  feedback: 'Fine. Honest and friendly.' },
        { text: 'Say yes. You need to eat.',                      correct: true,  burnout: -3, feedback: 'Correct. Lunch is a genuine recovery moment.' },
        { text: 'No reply.',                                      correct: false, burnout: +1, feedback: 'Rude to a colleague. Costs you goodwill.' },
      ],
    },
    {
      id: 'e4', from: 'client.cfo@hartmanindustries.com', name: 'Mark Hartman',
      role: 'Client CFO',
      subject: 'Question on the bridge analysis',
      preview: 'I was reviewing the materials and had a quick question...',
      body: 'I was reviewing the materials and had a quick question about the enterprise value bridge. The goodwill add-back seems higher than I expected. Can you walk me through the logic?',
      priority: 'high',
      correctPriority: 2,
      responses: [
        { text: 'Reply: "Happy to walk you through it — let me set up a call."',      correct: true,  burnout: -1, feedback: 'Correct. Always offer to speak with clients.' },
        { text: 'Reply: "The goodwill reflects the purchase price premium. See slide 7."', correct: false, burnout: +4, feedback: 'Too terse for a client. Offer to explain verbally.' },
        { text: 'Forward to Chen. This is above your pay grade.',                     correct: true,  burnout: 0,  feedback: 'Acceptable. Make sure to CC yourself and loop in the MD.' },
      ],
    },
    {
      id: 'e5', from: 'it.helpdesk@gb-bank.com', name: 'IT Help Desk',
      role: 'IT Department',
      subject: 'Password expiry reminder',
      preview: 'Your password will expire in 14 days...',
      body: 'Your network password will expire in 14 days. Please update it at your earliest convenience.',
      priority: 'normal',
      correctPriority: 5,
      responses: [
        { text: 'Archive. Deal with it later.', correct: true,  burnout: 0, feedback: 'Right call. Low priority. Don\'t let it expire though.' },
        { text: 'Change password now.',         correct: true,  burnout: 0, feedback: 'Fine. Proactive.' },
      ],
    },
  ],
];

export class EmailPuzzle {
  constructor(container, task, character, onComplete) {
    this.container  = container;
    this.task       = task;
    this.character  = character;
    this.onComplete = onComplete;

    const setIdx    = Math.floor(Math.random() * EMAIL_SETS.length);
    this.emails     = EMAIL_SETS[setIdx].map(e => ({ ...e }));
    this.selected   = null;
    this.answered   = {};       // id → response index
    this.score      = 0;
    this.timeLeft   = Math.floor(task.timeLimit * character.taskTimeMultiplier('email'));
    this._timerRef  = null;

    this.render();
    this.startTimer();
  }

  render() {
    this.container.innerHTML = `
      <div class="puzzle-title">📧 Email Triage</div>
      <div class="puzzle-subtitle">Prioritise and respond to the most important emails first.</div>
      <div style="display:flex;gap:1rem;align-items:center;margin-bottom:.75rem">
        <div class="puzzle-timer" id="email-timer">${this._fmtTime()}</div>
        <div id="email-score-display" style="font-size:.75rem;color:var(--muted)">0 / ${this.emails.length} answered</div>
        <div style="flex:1"></div>
        <button class="menu-btn primary" id="email-done-btn" disabled>SUBMIT</button>
      </div>
      <div style="display:grid;grid-template-columns:320px 1fr;gap:1rem;min-height:350px">
        <div>
          <div style="font-size:.65rem;color:var(--muted);margin-bottom:.4rem;letter-spacing:.1em">INBOX — ${this.emails.length} unread</div>
          <div class="email-inbox" id="email-list"></div>
        </div>
        <div id="email-content-panel" style="background:var(--surface);border:1px solid var(--border);padding:1rem;
             display:flex;flex-direction:column;gap:.75rem">
          <div style="font-size:.8rem;color:var(--muted);font-style:italic">← Select an email to read and respond</div>
        </div>
      </div>
    `;

    this._renderList();
    document.getElementById('email-done-btn').addEventListener('click', () => this.submit());
  }

  _renderList() {
    const list = document.getElementById('email-list');
    list.innerHTML = this.emails.map(e => `
      <div class="email-item ${this.selected?.id === e.id ? 'selected' : ''} ${this.answered[e.id] !== undefined ? 'completed' : ''}"
           data-id="${e.id}" style="${this.answered[e.id] !== undefined ? 'opacity:.5' : ''}">
        <div>
          <div style="display:flex;align-items:center;gap:.5rem;margin-bottom:.25rem">
            <span class="email-priority-badge priority-${e.priority}">${e.priority.toUpperCase()}</span>
            ${this.answered[e.id] !== undefined ? '<span style="color:var(--green);font-size:.7rem">✓</span>' : ''}
          </div>
          <div class="email-subject">${e.subject}</div>
          <div class="email-meta">${e.name} · ${e.role}</div>
          <div class="email-preview">${e.preview}</div>
        </div>
      </div>
    `).join('');

    list.querySelectorAll('.email-item').forEach(el => {
      el.addEventListener('click', () => {
        this.selected = this.emails.find(e => e.id === el.dataset.id);
        this._renderList();
        this._renderContent();
      });
    });
  }

  _renderContent() {
    const panel = document.getElementById('email-content-panel');
    if (!this.selected) return;
    const e = this.selected;
    const alreadyAnswered = this.answered[e.id] !== undefined;

    panel.innerHTML = `
      <div>
        <div style="font-size:.65rem;color:var(--muted);letter-spacing:.1em">FROM</div>
        <div style="font-size:.9rem;color:var(--white)">${e.name} <span style="color:var(--muted);font-size:.75rem">&lt;${e.from}&gt;</span></div>
        <div style="font-size:.7rem;color:var(--muted)">${e.role}</div>
      </div>
      <div>
        <div style="font-size:.65rem;color:var(--muted);letter-spacing:.1em">SUBJECT</div>
        <div style="font-size:1rem;color:var(--gold)">${e.subject}</div>
      </div>
      <div style="font-size:.85rem;color:var(--white);line-height:1.7;padding:.75rem;
           background:rgba(0,0,0,.2);border:1px solid var(--border)">
        ${e.body}
      </div>
      ${alreadyAnswered ? `
        <div style="background:rgba(39,174,96,.1);border:1px solid var(--green);padding:.6rem .9rem;font-size:.8rem;color:var(--green)">
          ✓ Responded: "${e.responses[this.answered[e.id]].text}"
        </div>
        <div style="font-size:.75rem;color:var(--muted)">${e.responses[this.answered[e.id]].feedback}</div>
      ` : `
        <div>
          <div style="font-size:.65rem;color:var(--muted);letter-spacing:.1em;margin-bottom:.4rem">CHOOSE YOUR RESPONSE</div>
          <div style="display:flex;flex-direction:column;gap:.4rem" id="response-options">
            ${e.responses.map((r, i) => `
              <button class="interview-choice" data-idx="${i}">
                <span class="choice-key">${String.fromCharCode(65+i)}</span>
                <span>${r.text}</span>
              </button>
            `).join('')}
          </div>
        </div>
      `}
    `;

    if (!alreadyAnswered) {
      panel.querySelectorAll('[data-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.idx);
          this.answered[e.id] = idx;
          const resp = e.responses[idx];
          if (resp.correct) this.score += 20;
          this._renderList();
          this._renderContent();

          const doneBtn = document.getElementById('email-done-btn');
          const count = Object.keys(this.answered).length;
          document.getElementById('email-score-display').textContent = `${count} / ${this.emails.length} answered`;
          if (count >= this.emails.length && doneBtn) doneBtn.disabled = false;
        });
      });
    }
  }

  submit() {
    clearInterval(this._timerRef);

    // Score unanswered emails
    for (const e of this.emails) {
      if (this.answered[e.id] === undefined) {
        // Unanswered high/urgent = bad
        if (e.priority === 'urgent') this.score -= 15;
        else if (e.priority === 'high') this.score -= 8;
      }
    }

    const timeBonus = Math.floor((this.timeLeft / (this.task.timeLimit * this.character.taskTimeMultiplier('email'))) * 15);
    const finalScore = Math.max(0, Math.min(100, this.score + timeBonus));
    const grade = finalScore >= 80 ? 'A' : finalScore >= 65 ? 'B' : finalScore >= 45 ? 'C' : 'D';
    const gradeClass = finalScore >= 65 ? 'pass' : 'fail';

    const feedbacks = {
      A: 'Inbox zero. Every email handled correctly. You are a machine.',
      B: 'Mostly good. One or two responses could have been sharper.',
      C: 'You responded, but not always correctly. Chen noticed.',
      D: 'The client is confused. Harrington is unhappy. Fix your communication.',
    };

    this.container.innerHTML = `
      <div class="puzzle-title">📧 Email Triage — Results</div>
      <div class="puzzle-result">
        <div class="result-grade ${gradeClass}">${grade}</div>
        <div class="result-feedback">${feedbacks[grade]}</div>
        <div style="font-size:.85rem;color:var(--accent)">Score: ${finalScore}/100 · XP earned: ${Math.floor(this.task.xpReward * finalScore / 100)}</div>
        <button class="menu-btn primary" id="email-done-final">CLOSE</button>
      </div>
    `;

    document.getElementById('email-done-final').addEventListener('click', () => this.onComplete(finalScore));
  }

  startTimer() {
    this._timerRef = setInterval(() => {
      this.timeLeft--;
      const el = document.getElementById('email-timer');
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
