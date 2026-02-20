'use strict';
// ─────────────────────────────────────────────
//  ThreadVizOS — Simple App.js (Bugs Fixed)
// ─────────────────────────────────────────────

const COLORS = ['#4a90d9', '#e67e22', '#27ae60', '#8e44ad', '#c0392b', '#16a085'];

function ts() {
  return new Date().toLocaleTimeString('en-GB', { hour12: false });
}
function log(el, msg, cls) {
  const d = document.createElement('div');
  d.textContent = '[' + ts() + '] ' + msg;
  if (cls) d.className = cls;
  el.appendChild(d);
  el.scrollTop = el.scrollHeight;
}
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// ════════════════════════════════════════════
//  LIFECYCLE DEMO
// ════════════════════════════════════════════
(function lifecycleDemo() {
  const lcIds = ['lc-new', 'lc-runnable', 'lc-running', 'lc-blocked', 'lc-terminated'];
  const states = ['NEW', 'RUNNABLE', 'RUNNING', 'BLOCKED', 'TERMINATED'];
  const progs = { NEW: 5, RUNNABLE: 20, RUNNING: 55, BLOCKED: 30, TERMINATED: 100 };
  const msgs = {
    NEW: 'Thread created. TCB allocated, stack initialized.',
    RUNNABLE: 'Thread added to Ready Queue. Waiting for CPU.',
    RUNNING: 'CPU assigned. Thread is executing instructions.',
    BLOCKED: 'I/O request issued. Thread released CPU and is waiting.',
    TERMINATED: 'Thread finished. Resources released and TCB destroyed.'
  };
  const badgeClasses = { NEW: 'new', RUNNABLE: 'runnable', RUNNING: 'running', BLOCKED: 'blocked', TERMINATED: 'terminated' };

  let cur = -1, count = 0;
  const badge = document.getElementById('lc-badge');
  const progress = document.getElementById('lc-progress');
  const logEl = document.getElementById('lc-log');
  const tidEl = document.getElementById('lc-tid');

  const btns = {
    spawn: document.getElementById('btn-spawn'),
    schedule: document.getElementById('btn-schedule'),
    run: document.getElementById('btn-run'),
    block: document.getElementById('btn-block'),
    resume: document.getElementById('btn-resume'),
    terminate: document.getElementById('btn-terminate'),
    reset: document.getElementById('btn-lc-reset'),
  };

  // Which buttons are enabled at each stage
  const enables = {
    '-1': ['spawn'],
    '0': ['schedule', 'reset'],
    '1': ['run', 'reset'],
    '2': ['block', 'terminate', 'reset'],
    'blocked': ['resume', 'reset'],
    '5': ['spawn', 'reset'],
  };

  function setButtons(key) {
    const all = Object.keys(btns);
    all.forEach(k => btns[k].disabled = true);
    (enables[String(key)] || ['reset']).forEach(k => {
      if (btns[k]) btns[k].disabled = false;
    });
  }

  function setState(state) {
    badge.textContent = state;
    badge.className = 'badge ' + (badgeClasses[state] || '');
    progress.style.width = (progs[state] || 0) + '%';
    log(logEl, msgs[state]);
    // highlight diagram
    lcIds.forEach(id => document.getElementById(id).classList.remove('active'));
    const map = {
      NEW: 'lc-new', RUNNABLE: 'lc-runnable', RUNNING: 'lc-running',
      BLOCKED: 'lc-blocked', TERMINATED: 'lc-terminated'
    };
    if (map[state]) document.getElementById(map[state]).classList.add('active');
  }

  function reset() {
    cur = -1;
    badge.textContent = '—'; badge.className = 'badge';
    progress.style.width = '0%';
    logEl.innerHTML = '';
    tidEl.textContent = '—';
    lcIds.forEach(id => document.getElementById(id).classList.remove('active'));
    setButtons('-1');
  }

  btns.spawn.addEventListener('click', () => {
    count++; cur = 0;
    tidEl.textContent = 'T-' + String(count).padStart(3, '0');
    setState('NEW'); setButtons('0');
  });
  btns.schedule.addEventListener('click', () => { cur = 1; setState('RUNNABLE'); setButtons('1'); });
  btns.run.addEventListener('click', () => { cur = 2; setState('RUNNING'); setButtons('2'); });
  btns.block.addEventListener('click', () => { cur = 3; setState('BLOCKED'); setButtons('blocked'); });
  btns.resume.addEventListener('click', () => { cur = 2; setState('RUNNING'); setButtons('2'); });
  btns.terminate.addEventListener('click', () => { cur = 5; setState('TERMINATED'); setButtons('5'); });
  btns.reset.addEventListener('click', reset);

  reset();
})();

// ════════════════════════════════════════════
//  SCHEDULER SIMULATOR
// ════════════════════════════════════════════
(function scheduler() {
  let threads = [], interval = null, running = false, paused = false;
  let gantt = [], ctxSwitches = 0, totalWait = 0, doneCount = 0, tick = 0;

  const numT = document.getElementById('num-t');
  const numC = document.getElementById('num-c');
  const numTV = document.getElementById('num-t-val');
  const numCV = document.getElementById('num-c-val');
  const algo = document.getElementById('algo');

  numT.addEventListener('input', () => numTV.textContent = numT.value);
  numC.addEventListener('input', () => numCV.textContent = numC.value);

  function buildCores(n) {
    const el = document.getElementById('cores-display');
    el.innerHTML = '';
    for (let i = 0; i < n; i++) {
      const d = document.createElement('div');
      d.className = 'core-box'; d.id = 'core-' + i;
      d.innerHTML = `<div class="core-name">Core ${i}</div><div class="core-thread-tag" id="ct-${i}">Idle</div>`;
      el.appendChild(d);
    }
  }

  function renderState() {
    const n = parseInt(numC.value);
    const qEl = document.getElementById('queue-display');
    qEl.innerHTML = '';

    threads.filter(t => t.state === 'ready').forEach(t => {
      const c = document.createElement('div');
      c.className = 'q-chip';
      c.textContent = t.name;
      c.style.background = t.color + '22';
      c.style.color = t.color;
      c.style.borderColor = t.color;
      qEl.appendChild(c);
    });

    for (let i = 0; i < n; i++) {
      const tag = document.getElementById('ct-' + i);
      const box = document.getElementById('core-' + i);
      const rt = threads.find(t => t.state === 'running' && t.core === i);
      if (rt) {
        tag.textContent = rt.name;
        tag.style.background = rt.color + '33';
        tag.style.color = rt.color;
        box.classList.add('core-active');
      } else {
        tag.textContent = 'Idle';
        tag.style.background = '';
        tag.style.color = '#aaa';
        box.classList.remove('core-active');
      }
    }

    // Gantt
    const running_now = threads.filter(t => t.state === 'running');
    gantt.push(running_now[0] ? { name: running_now[0].name, color: running_now[0].color } : null);
    if (gantt.length > 20) gantt.shift();
    const gEl = document.getElementById('gantt-display');
    gEl.innerHTML = '';
    gantt.forEach(slot => {
      const d = document.createElement('div');
      d.className = 'gantt-cell';
      if (slot) {
        d.style.background = slot.color + '55';
        d.style.color = slot.color;
        d.textContent = slot.name;
      } else {
        d.style.background = '#eee';
        d.style.color = '#bbb';
        d.textContent = '—';
      }
      gEl.appendChild(d);
    });

    // Stats
    const busy = threads.some(t => t.state === 'running');
    document.getElementById('stat-ctx').textContent = ctxSwitches;
    document.getElementById('stat-util').textContent = busy ? '100%' : '0%';
    document.getElementById('stat-wait').textContent =
      doneCount > 0 ? Math.round(totalWait / doneCount) + 'ms' : '0ms';
  }

  function pickNext(readyList) {
    if (!readyList.length) return null;
    const a = algo.value;
    if (a === 'fcfs') return readyList[0];
    if (a === 'priority') return readyList.reduce((best, t) => t.priority > best.priority ? t : best, readyList[0]);
    return readyList[0]; // round robin — queue order
  }

  function step() {
    const cores = parseInt(numC.value);

    // Decrement burst for running threads; mark done
    threads.forEach(t => {
      if (t.state === 'running') {
        t.burst--;
        t.qLeft--;
        t.waitTime += 0; // it's running, not waiting
        if (t.burst <= 0) {
          t.state = 'done';
          totalWait += t.waitTime;
          doneCount += 1;
        }
      } else if (t.state === 'ready') {
        t.waitTime++;
      }
    });

    // Round-robin preemption
    if (algo.value === 'rr') {
      threads.filter(t => t.state === 'running' && t.qLeft <= 0).forEach(t => {
        t.state = 'ready'; t.core = -1; ctxSwitches++;
      });
    }

    // Assign free cores
    for (let c = 0; c < cores; c++) {
      if (threads.some(t => t.state === 'running' && t.core === c)) continue;
      const ready = threads.filter(t => t.state === 'ready');
      const next = pickNext(ready);
      if (next) {
        next.state = 'running'; next.core = c;
        next.qLeft = 4; // quantum slots
        ctxSwitches++;
      }
    }

    // Random I/O block (5% chance, then auto-unblock after 2s)
    threads.filter(t => t.state === 'running').forEach(t => {
      if (Math.random() < 0.05) {
        t.state = 'blocked'; t.core = -1;
        setTimeout(() => { if (t.state === 'blocked') t.state = 'ready'; }, 2000);
      }
    });

    renderState();

    if (threads.every(t => t.state === 'done')) {
      clearInterval(interval); interval = null; running = false;
    }
    tick++;
  }

  function resetSim() {
    if (interval) { clearInterval(interval); interval = null; }
    running = false; paused = false;
    threads = []; gantt = []; ctxSwitches = 0; totalWait = 0; doneCount = 0; tick = 0;
    buildCores(parseInt(numC.value));
    document.getElementById('queue-display').innerHTML = '';
    document.getElementById('gantt-display').innerHTML = '';
    document.getElementById('stat-ctx').textContent = '0';
    document.getElementById('stat-util').textContent = '0%';
    document.getElementById('stat-wait').textContent = '0ms';
  }

  document.getElementById('sim-start').addEventListener('click', () => {
    if (running) return;
    if (paused) { paused = false; running = true; interval = setInterval(step, 600); return; }
    resetSim();
    const n = parseInt(numT.value);
    const c = parseInt(numC.value);
    buildCores(c);
    threads = Array.from({ length: n }, (_, i) => ({
      id: i, name: 'T' + (i + 1),
      color: COLORS[i % COLORS.length],
      state: 'ready',
      burst: Math.floor(Math.random() * 8) + 4,
      priority: Math.floor(Math.random() * 5) + 1,
      waitTime: 0, core: -1, qLeft: 0,
    }));
    running = true;
    interval = setInterval(step, 600);
  });

  document.getElementById('sim-pause').addEventListener('click', () => {
    if (!running) return;
    clearInterval(interval); interval = null;
    running = false; paused = true;
  });

  document.getElementById('sim-reset').addEventListener('click', resetSim);

  buildCores(2);
})();

// ════════════════════════════════════════════
//  RACE CONDITION
// ════════════════════════════════════════════
(function raceDemo() {
  let busy = false;
  const logEl = document.getElementById('race-log');

  function reset() {
    busy = false;
    document.getElementById('race-val').textContent = '0';
    document.getElementById('race-got').textContent = '—';
    document.getElementById('race-opA').textContent = 'Idle';
    document.getElementById('race-opB').textContent = 'Idle';
    document.getElementById('race-regA').textContent = '0';
    document.getElementById('race-regB').textContent = '0';
    ['race-tA', 'race-tB'].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.classList.remove('active', 'waiting'); }
    });
    // Use thread-box class
    document.querySelectorAll('#tab-race .thread-box, .demo-area .thread-box').forEach(el => {
      el.classList.remove('active', 'waiting');
    });
    logEl.innerHTML = '';
    document.getElementById('btn-race').disabled = false;
  }

  async function runRace() {
    if (busy) return;
    busy = true;
    document.getElementById('btn-race').disabled = true;
    reset(); busy = true;

    let counter = 0;
    const tA = document.querySelectorAll('.demo-area .thread-box')[0];
    const tB = document.querySelectorAll('.demo-area .thread-box')[1];

    for (let r = 0; r < 5; r++) {
      // A reads
      let tempA = counter;
      tA.classList.add('active');
      document.getElementById('race-opA').textContent = 'READ counter → ' + tempA;
      document.getElementById('race-regA').textContent = tempA;
      log(logEl, 'Thread A: READ counter = ' + tempA, 'log-warn');
      await sleep(420);

      // B reads (BEFORE A writes — race!)
      let tempB = counter;
      tB.classList.add('active');
      document.getElementById('race-opB').textContent = 'READ counter → ' + tempB + '  ← RACE!';
      document.getElementById('race-regB').textContent = tempB;
      log(logEl, 'Thread B: READ counter = ' + tempB + '  ← reads same value!', 'log-err');
      await sleep(420);

      // A writes
      counter = tempA + 1;
      document.getElementById('race-opA').textContent = 'WRITE counter = ' + counter;
      document.getElementById('race-val').textContent = counter;
      log(logEl, 'Thread A: WRITE counter = ' + counter, 'log-ok');
      await sleep(380);
      tA.classList.remove('active');

      // B writes with stale value — A's increment is LOST
      const bWrite = tempB + 1;
      document.getElementById('race-opB').textContent = 'WRITE counter = ' + bWrite + '  (stale!)';
      counter = bWrite;
      document.getElementById('race-val').textContent = counter;
      log(logEl, 'Thread B: WRITE counter = ' + bWrite + '  → A\'s increment LOST!', 'log-err');
      await sleep(380);
      tB.classList.remove('active');
    }

    document.getElementById('race-got').textContent = counter + '  (expected 10)';
    log(logEl, 'Final counter = ' + counter + ' — expected 10. Race caused data loss!', 'log-err');
    busy = false;
    document.getElementById('btn-race').disabled = false;
  }

  document.querySelector('#btn-race').addEventListener('click', runRace);
  document.querySelector('#btn-race-reset').addEventListener('click', reset);
})();

// ════════════════════════════════════════════
//  MUTEX
// ════════════════════════════════════════════
(function mutexDemo() {
  let busy = false, locked = false;
  const logEl = document.getElementById('mutex-log');

  function setMutex(isLocked, holder) {
    locked = isLocked;
    const badge = document.getElementById('mutex-badge');
    badge.textContent = isLocked ? 'LOCKED' : 'UNLOCKED';
    badge.className = isLocked ? 'badge blocked' : 'badge running';
    document.getElementById('mutex-holder').textContent = holder || '—';
  }

  function reset() {
    busy = false; locked = false;
    setMutex(false, null);
    document.getElementById('mutex-val').textContent = '0';
    document.getElementById('mutex-opA').textContent = 'Idle';
    document.getElementById('mutex-opB').textContent = 'Idle';
    document.querySelectorAll('#tab-mutex .thread-box, #sync .thread-box').forEach(el => el.classList.remove('active', 'waiting'));
    logEl.innerHTML = '';
    document.getElementById('btn-mutex').disabled = false;
  }

  async function runMutex() {
    if (busy) return;
    busy = true;
    document.getElementById('btn-mutex').disabled = true;
    reset(); busy = true;

    // Get the two thread boxes inside the mutex demo section
    const boxes = document.querySelectorAll('#sync .card:nth-child(2) .thread-box');
    const tA = boxes[0], tB = boxes[1];
    let counter = 0;

    for (let r = 0; r < 5; r++) {
      // Thread A tries to lock
      document.getElementById('mutex-opA').textContent = 'Trying lock()...';
      tA.classList.add('waiting');
      log(logEl, 'Thread A: requesting lock...', 'log-warn');
      await sleep(350);

      while (locked) await sleep(80); // wait for lock to be free
      setMutex(true, 'Thread A');
      tA.classList.remove('waiting'); tA.classList.add('active');
      document.getElementById('mutex-opA').textContent = 'lock() — acquired';
      log(logEl, 'Thread A: lock ACQUIRED. Entering critical section.', 'log-ok');
      await sleep(300);

      // Thread B tries — gets blocked
      document.getElementById('mutex-opB').textContent = 'Trying lock()... blocked';
      tB.classList.add('waiting');
      log(logEl, 'Thread B: lock BLOCKED — waiting for A to release.', 'log-warn');
      await sleep(250);

      // A increments safely
      counter++;
      document.getElementById('mutex-val').textContent = counter;
      document.getElementById('mutex-opA').textContent = 'counter++ = ' + counter;
      log(logEl, 'Thread A: counter++ = ' + counter, 'log-ok');
      await sleep(280);

      // A releases
      setMutex(false, null);
      tA.classList.remove('active');
      document.getElementById('mutex-opA').textContent = 'unlock() — released';
      log(logEl, 'Thread A: lock RELEASED.', 'log-ok');
      await sleep(200);

      // B acquires
      setMutex(true, 'Thread B');
      tB.classList.remove('waiting'); tB.classList.add('active');
      document.getElementById('mutex-opB').textContent = 'lock() — acquired';
      log(logEl, 'Thread B: lock ACQUIRED. Entering critical section.', 'log-ok');
      await sleep(300);

      counter++;
      document.getElementById('mutex-val').textContent = counter;
      document.getElementById('mutex-opB').textContent = 'counter++ = ' + counter;
      log(logEl, 'Thread B: counter++ = ' + counter, 'log-ok');
      await sleep(280);

      // B releases
      setMutex(false, null);
      tB.classList.remove('active');
      document.getElementById('mutex-opB').textContent = 'unlock() — released';
      log(logEl, 'Thread B: lock RELEASED.', 'log-ok');
      await sleep(200);
    }

    log(logEl, 'Final counter = ' + counter + '  (no race, always correct!)', 'log-ok');
    busy = false;
    document.getElementById('btn-mutex').disabled = false;
  }

  document.getElementById('btn-mutex').addEventListener('click', runMutex);
  document.getElementById('btn-mutex-reset').addEventListener('click', reset);
})();

// ════════════════════════════════════════════
//  SEMAPHORE
// ════════════════════════════════════════════
(function semaphoreDemo() {
  const MAX = 3;
  let semVal = MAX, threads = [], tc = 0;
  const logEl = document.getElementById('sem-log');

  function renderSlots() {
    document.getElementById('sem-val').textContent = semVal;
    const el = document.getElementById('sem-slots');
    el.innerHTML = '';
    for (let i = 0; i < MAX; i++) {
      const d = document.createElement('div');
      d.className = 'sem-slot ' + (i < (MAX - semVal) ? 'empty' : 'filled');
      d.textContent = i < (MAX - semVal) ? '✗' : '✓';
      el.appendChild(d);
    }
    const listEl = document.getElementById('sem-thread-list');
    listEl.innerHTML = '';
    threads.forEach(t => {
      const p = document.createElement('div');
      p.className = 'sem-pill ' + t.status;
      p.textContent = t.name + (t.status === 'waiting' ? ' (waiting)' : ' (using)');
      listEl.appendChild(p);
    });
  }

  function reset() {
    semVal = MAX; threads = []; tc = 0;
    logEl.innerHTML = '';
    renderSlots();
  }

  document.getElementById('btn-sem-add').addEventListener('click', () => {
    tc++;
    const name = 'T' + tc;
    if (semVal > 0) {
      semVal--;
      threads.push({ name, status: 'using' });
      log(logEl, name + ': sem_wait() — acquired. semaphore = ' + semVal, 'log-ok');
    } else {
      threads.push({ name, status: 'waiting' });
      log(logEl, name + ': sem_wait() — BLOCKED. semaphore = 0', 'log-warn');
    }
    renderSlots();
  });

  document.getElementById('btn-sem-rel').addEventListener('click', () => {
    const idx = threads.findIndex(t => t.status === 'using');
    if (idx === -1) { log(logEl, 'No thread currently using the resource.', ''); return; }
    const t = threads.splice(idx, 1)[0];
    semVal = Math.min(MAX, semVal + 1);
    log(logEl, t.name + ': sem_post() — released. semaphore = ' + semVal, 'log-ok');
    const waiting = threads.find(t => t.status === 'waiting');
    if (waiting) {
      waiting.status = 'using';
      semVal--;
      log(logEl, waiting.name + ': woken up. sem_wait() acquired. semaphore = ' + semVal, 'log-ok');
    }
    renderSlots();
  });

  document.getElementById('btn-sem-reset').addEventListener('click', reset);
  renderSlots();
})();

// ════════════════════════════════════════════
//  DEADLOCK
// ════════════════════════════════════════════
(function deadlockDemo() {
  let busy = false;
  const logEl = document.getElementById('dl-log');

  function reset() {
    busy = false;
    document.getElementById('dl-t1').className = 'dl-thread';
    document.getElementById('dl-t2').className = 'dl-thread';
    document.getElementById('dl-ra').className = 'dl-res';
    document.getElementById('dl-rb').className = 'dl-res';
    document.getElementById('dl-t1-info').textContent = 'Idle';
    document.getElementById('dl-t2-info').textContent = 'Idle';
    document.getElementById('dl-ra-st').textContent = 'FREE';
    document.getElementById('dl-rb-st').textContent = 'FREE';
    document.getElementById('dl-status').textContent = '';
    logEl.innerHTML = '';
    document.getElementById('btn-dl').disabled = false;
  }

  async function runDeadlock() {
    if (busy) return;
    busy = true;
    document.getElementById('btn-dl').disabled = true;
    reset(); busy = true;
    log(logEl, 'Simulation starting...');
    await sleep(500);

    // T1 acquires A
    document.getElementById('dl-ra').className = 'dl-res held';
    document.getElementById('dl-ra-st').textContent = 'Held by Thread 1';
    document.getElementById('dl-t1-info').textContent = 'Holds: A  |  Wants: B';
    log(logEl, 'Thread 1: lock(Resource A) → ACQUIRED', 'log-ok');
    await sleep(700);

    // T2 acquires B
    document.getElementById('dl-rb').className = 'dl-res held';
    document.getElementById('dl-rb-st').textContent = 'Held by Thread 2';
    document.getElementById('dl-t2-info').textContent = 'Holds: B  |  Wants: A';
    log(logEl, 'Thread 2: lock(Resource B) → ACQUIRED', 'log-ok');
    await sleep(700);

    // T1 tries B — blocked
    log(logEl, 'Thread 1: lock(Resource B) → BLOCKED (held by Thread 2)', 'log-warn');
    await sleep(600);

    // T2 tries A — blocked
    log(logEl, 'Thread 2: lock(Resource A) → BLOCKED (held by Thread 1)', 'log-warn');
    await sleep(500);

    // DEADLOCK
    document.getElementById('dl-t1').classList.add('deadlocked');
    document.getElementById('dl-t2').classList.add('deadlocked');
    document.getElementById('dl-ra').className = 'dl-res contested';
    document.getElementById('dl-rb').className = 'dl-res contested';
    document.getElementById('dl-status').textContent = 'DEADLOCK DETECTED — Circular wait. Both threads wait forever!';
    log(logEl, 'DEADLOCK! Circular dependency — T1 waits for T2, T2 waits for T1.', 'log-err');
    busy = false;
  }

  document.getElementById('btn-dl').addEventListener('click', runDeadlock);
  document.getElementById('btn-dl-reset').addEventListener('click', reset);
})();

// ════════════════════════════════════════════
//  PRODUCER-CONSUMER
// ════════════════════════════════════════════
(function producerConsumer() {
  const CAP = 8;
  let buffer = [], empty = CAP, full = 0, mutex = 1;
  let producers = [{ name: 'P1', state: 'Idle' }, { name: 'P2', state: 'Idle' }];
  let consumers = [{ name: 'C1', state: 'Idle' }, { name: 'C2', state: 'Idle' }];
  let interval = null, itemId = 0, pCount = 2, cCount = 2;
  const logEl = document.getElementById('pc-log');

  function renderBuffer() {
    const el = document.getElementById('pc-buffer');
    el.innerHTML = '';
    for (let i = 0; i < CAP; i++) {
      const s = document.createElement('div');
      s.className = 'pc-slot' + (i < buffer.length ? ' filled' : '');
      s.textContent = i < buffer.length ? '#' + buffer[i] : '';
      el.appendChild(s);
    }
    document.getElementById('pc-used').textContent = buffer.length;
    document.getElementById('pc-cap').textContent = CAP;
    document.getElementById('pc-empty').textContent = empty;
    document.getElementById('pc-full').textContent = full;
    document.getElementById('pc-mutex').textContent = mutex;
  }

  function renderAgents() {
    const pEl = document.getElementById('pc-prod-list');
    pEl.innerHTML = '';
    producers.forEach(p => {
      const d = document.createElement('div');
      d.className = 'pc-agent' + (p.state !== 'Idle' && p.state !== 'Waiting' ? ' active' : '');
      d.innerHTML = `<span>${p.name}</span><span class="pc-agent-state">${p.state}</span>`;
      pEl.appendChild(d);
    });
    const cEl = document.getElementById('pc-cons-list');
    cEl.innerHTML = '';
    consumers.forEach(c => {
      const d = document.createElement('div');
      d.className = 'pc-agent' + (c.state !== 'Idle' && c.state !== 'Waiting' ? ' active' : '');
      d.innerHTML = `<span>${c.name}</span><span class="pc-agent-state">${c.state}</span>`;
      cEl.appendChild(d);
    });
  }

  function tick() {
    // Pick a random producer
    const pi = Math.floor(Math.random() * producers.length);
    const p = producers[pi];
    if (empty > 0 && mutex > 0) {
      empty--; mutex--;
      p.state = 'Producing';
      itemId++;
      buffer.push(itemId);
      mutex++; full++;
      log(logEl, p.name + ': produced item #' + itemId + '. Buffer: ' + buffer.length + '/' + CAP, 'log-ok');
    } else {
      p.state = empty === 0 ? 'Waiting (full)' : 'Waiting (mutex)';
      log(logEl, p.name + ': buffer full — waiting.', 'log-warn');
    }
    renderBuffer(); renderAgents();
    setTimeout(() => { p.state = 'Idle'; renderAgents(); }, 400);

    // Pick a random consumer
    const ci = Math.floor(Math.random() * consumers.length);
    const c = consumers[ci];
    if (full > 0 && mutex > 0) {
      full--; mutex--;
      c.state = 'Consuming';
      const item = buffer.shift();
      mutex++; empty++;
      log(logEl, c.name + ': consumed item #' + item + '. Buffer: ' + buffer.length + '/' + CAP, 'log-ok');
    } else {
      c.state = full === 0 ? 'Waiting (empty)' : 'Waiting (mutex)';
      log(logEl, c.name + ': buffer empty — waiting.', 'log-warn');
    }
    renderBuffer(); renderAgents();
    setTimeout(() => { c.state = 'Idle'; renderAgents(); }, 400);
  }

  function resetPC() {
    if (interval) { clearInterval(interval); interval = null; }
    buffer = []; empty = CAP; full = 0; mutex = 1; itemId = 0;
    producers = producers.map(p => ({ ...p, state: 'Idle' }));
    consumers = consumers.map(c => ({ ...c, state: 'Idle' }));
    logEl.innerHTML = '';
    renderBuffer(); renderAgents();
  }

  document.getElementById('btn-pc-start').addEventListener('click', () => {
    if (interval) return;
    log(logEl, '--- Simulation started ---', 'log-ok');
    interval = setInterval(tick, 950);
  });
  document.getElementById('btn-pc-stop').addEventListener('click', () => {
    if (!interval) return;
    clearInterval(interval); interval = null;
    log(logEl, '--- Simulation stopped ---');
  });
  document.getElementById('btn-pc-reset').addEventListener('click', resetPC);

  document.getElementById('btn-add-prod').addEventListener('click', () => {
    pCount++; producers.push({ name: 'P' + pCount, state: 'Idle' }); renderAgents();
  });
  document.getElementById('btn-add-cons').addEventListener('click', () => {
    cCount++; consumers.push({ name: 'C' + cCount, state: 'Idle' }); renderAgents();
  });

  renderBuffer(); renderAgents();
})();
