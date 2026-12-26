/* ============================================================
 * CloudOps Mission Control — capa de datos, persistencia y UI
 * ============================================================ */
'use strict';
/* ---------- 1. DATOS DEL BANCO (QuestionBank) ---------- */
const QuestionBank = (() => {
  const list = JSON.parse(document.getElementById('bank-data').textContent);
  const byId = new Map(list.map(q => [q.id, q]));
  const DOMAINS = {
    1: { name: 'Setting up a cloud solution environment', es: 'Configuración del entorno', w: 20, level: 'Cloud Foundations', icon: 'cloud' },
    2: { name: 'Planning and implementing a cloud solution', es: 'Planificación e implementación', w: 30, level: 'Infrastructure Deployment', icon: 'server' },
    3: { name: 'Ensuring successful operation of a cloud solution', es: 'Operación de la solución', w: 30, level: 'Cloud Operations', icon: 'pulse' },
    4: { name: 'Configuring access and security', es: 'Acceso y seguridad', w: 20, level: 'Security & IAM', icon: 'shield' }
  };
  const CATS = {
    gce: 'Compute Engine', gke: 'GKE / Kubernetes', net: 'Networking (VPC, DNS, VPN)', lb: 'Cloud Load Balancing',
    gcs: 'Cloud Storage', iam: 'IAM & Service Accounts', bill: 'Billing y costos', ops: 'Cloud Logging & Monitoring',
    db: 'Bases de datos (Cloud SQL, Spanner, Bigtable…)', srv: 'Serverless (App Engine, Cloud Run, Functions)',
    res: 'Resource Manager y proyectos', cli: 'gcloud CLI / Cloud SDK', iac: 'Infrastructure as Code',
    data: 'Datos y analítica (BigQuery, Pub/Sub, Dataflow)', sec: 'Protección de datos'
  };
  const get = id => byId.get(id);
  const debated = q => { const m = (q.votes || '').match(/\((\d+)%\)/); return m ? +m[1] < 70 : false; };
  return { list, get, DOMAINS, CATS, debated, maxId: Math.max(...list.map(q => q.id)) };
})();

/* ---------- 2. PERSISTENCIA (Store / localStorage) ---------- */
const Store = (() => {
  const KEY = 'cloudops_mission_control_ace_v1';
  const defaults = () => ({
    prefs: { source: 'random', count: 50, minutes: 90, passPct: 70, points: 1, questionOrder: 'original', optionOrder: 'original',
      mode: 'exam', ranges: [{ from: 1, to: 20 }, { from: 40, to: 65 }, { from: 100, to: 120 }], category: 'gce', domain: 1, limit: false },
    qstats: {}, history: [], favorites: [], achievements: {}, xp: 0, session: null, theme: 'dark'
  });
  let data;
  try { data = Object.assign(defaults(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { data = defaults(); }
  data.prefs = Object.assign(defaults().prefs, data.prefs || {});
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { console.warn('No se pudo guardar', e); } };
  const reset = () => { data = defaults(); save(); };
  return { get d() { return data; }, set d(v) { data = v; }, save, reset, defaults, KEY };
})();

/* ---------- 3. PROGRESO / ESTADÍSTICAS ---------- */
const Progress = {
  record(id, correct) {
    const s = Store.d.qstats[id] || { a: 0, c: 0 };
    s.a++; if (correct) s.c++; s.last = correct ? 'c' : 'w'; s.t = Date.now();
    Store.d.qstats[id] = s;
  },
  summary() {
    const qs = Store.d.qstats; let att = 0, cor = 0, done = 0;
    for (const id in qs) { att += qs[id].a; cor += qs[id].c; if (qs[id].a) done++; }
    const dom = {};
    for (const d of [1, 2, 3, 4]) {
      const ids = QuestionBank.list.filter(q => q.d === d);
      const m = ids.filter(q => qs[q.id] && qs[q.id].last === 'c').length;
      const seen = ids.filter(q => qs[q.id]).length;
      let a = 0, c = 0; ids.forEach(q => { if (qs[q.id]) { a += qs[q.id].a; c += qs[q.id].c; } });
      dom[d] = { total: ids.length, mastered: m, seen, mastery: ids.length ? m / ids.length : 0, acc: a ? c / a : null };
    }
    const readiness = [1, 2, 3, 4].reduce((s, d) => s + QuestionBank.DOMAINS[d].w / 100 * dom[d].mastery, 0);
    const cats = {};
    for (const q of QuestionBank.list) {
      const s = qs[q.id]; if (!s) continue;
      cats[q.cat] = cats[q.cat] || { a: 0, c: 0 }; cats[q.cat].a += s.a; cats[q.cat].c += s.c;
    }
    const catArr = Object.entries(cats).filter(([, v]) => v.a >= 3).map(([k, v]) => ({ k, acc: v.c / v.a, a: v.a })).sort((x, y) => y.acc - x.acc);
    return { att, cor, done, pending: QuestionBank.list.length - done, acc: att ? cor / att : null, dom, readiness, catArr };
  },
  incorrectIds() { return Object.entries(Store.d.qstats).filter(([, s]) => s.last === 'w').map(([k]) => +k).sort((a, b) => a - b); }
};

/* ---------- 4. LOGROS ---------- */
const Achievements = {
  defs: [
    ['first', '🚀 Primera misión', 'Completa tu primera evaluación.'],
    ['passed', '✅ Aprobado', 'Aprueba una evaluación en Exam Mode.'],
    ['ace', '🏆 ACE Certification Challenge', 'Aprueba Exam Mode con 50 preguntas o más.'],
    ['perfect', '💯 Precisión perfecta', 'Obtén 100% en una evaluación de 10 preguntas o más.'],
    ['streak10', '🔥 Racha x10', '10 respuestas correctas consecutivas.'],
    ['challenger', '⚡ Challenger', 'Completa un Challenge Mode.'],
    ['speed', '⏱️ Velocidad orbital', 'Aprueba un Challenge usando menos del 50% del tiempo.'],
    ['century', '📚 Centurión', '100 preguntas distintas completadas.'],
    ['fullbank', '🌐 Banco completo', 'Completa las 336 preguntas.'],
    ['dom1', '☁️ Cloud Foundations', 'Domina el 80% del dominio 1.'],
    ['dom2', '🏗️ Infrastructure Deployment', 'Domina el 80% del dominio 2.'],
    ['dom3', '📈 Cloud Operations', 'Domina el 80% del dominio 3.'],
    ['dom4', '🛡️ Security & IAM', 'Domina el 80% del dominio 4.']
  ],
  unlock(k) { if (!Store.d.achievements[k]) { Store.d.achievements[k] = Date.now(); return true; } return false; },
  evaluate(attempt) {
    const got = [], u = k => { if (this.unlock(k)) got.push(k); };
    const r = attempt.result, s = Progress.summary();
    u('first');
    if (attempt.mode === 'exam' && r.passed) u('passed');
    if (attempt.mode === 'exam' && r.passed && r.n >= 50) u('ace');
    if (r.n >= 10 && r.correct === r.n) u('perfect');
    let st = 0, best = 0; r.detail.forEach(d => { st = d.st === 'correct' ? st + 1 : 0; best = Math.max(best, st); });
    if (best >= 10) u('streak10');
    if (attempt.mode === 'challenge') { u('challenger'); if (r.passed && attempt.remaining > attempt.totalSec / 2) u('speed'); }
    if (s.done >= 100) u('century');
    if (s.done >= QuestionBank.list.length) u('fullbank');
    [1, 2, 3, 4].forEach(d => { if (s.dom[d].mastery >= .8) u('dom' + d); });
    return got;
  },
  name(k) { const d = this.defs.find(x => x[0] === k); return d ? d[1] : k; }
};

/* ---------- 5. UTILIDADES DE PRESENTACIÓN ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = (x, d = 0) => x == null ? '—' : (x * 100).toFixed(d) + '%';
const fmtTime = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(ss).padStart(2, '0'); };
const fmtDate = t => new Date(t).toLocaleString('es', { dateStyle: 'short', timeStyle: 'short' });
const MODE_LBL = { study: 'Study Mode', exam: 'Exam Mode', challenge: 'Challenge Mode' };
const ICONS = {
  cloud: '<path d="M7 18a5 5 0 0 1-.6-9.96A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9H7z"/>',
  server: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',
  pulse: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/><path d="M9 12l2 2 4-4"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM17 6h3v2a3 3 0 0 1-3 3M7 6H4v2a3 3 0 0 0 3 3"/>',
  db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  check: '<path d="M5 13l4 4L19 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  play: '<path d="M7 4l13 8-13 8z"/>', left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', book: '<path d="M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-5a3 3 0 0 0-3 3"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'
};
const ic = (n, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;
const ring = (v, label, color = 'url(#gr)') => {
  const r = 62, C = 2 * Math.PI * r, off = C * (1 - Math.max(0, Math.min(1, v || 0)));
  return `<div class="ring"><svg viewBox="0 0 150 150" width="100%" height="100%"><defs><linearGradient id="gr"><stop offset="0" stop-color="#4285f4"/><stop offset="1" stop-color="#22d3ee"/></linearGradient></defs>
  <circle cx="75" cy="75" r="${r}" stroke="var(--line)" stroke-width="12" fill="none"/>
  <circle class="fg" cx="75" cy="75" r="${r}" stroke="${color}" stroke-width="12" fill="none" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}" data-off="${off}"/></svg>
  <div class="ctr"><div><b>${v == null ? '—' : Math.round(v * 100) + '%'}</b><span class="tiny muted">${label}</span></div></div></div>`;
};
const bar = (v, mark) => `<div class="bar"><i style="width:0" data-w="${Math.round((v || 0) * 100)}%"></i>${mark != null ? `<span class="mark" style="left:${mark}%"></span>` : ''}</div>`;
const animate = () => requestAnimationFrame(() => {
  document.querySelectorAll('.bar>i[data-w]').forEach(e => e.style.width = e.dataset.w);
  document.querySelectorAll('circle.fg[data-off]').forEach(e => e.style.strokeDashoffset = e.dataset.off);
});
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); }
function modal(html) { const m = document.getElementById('modal'); m.innerHTML = html ? `<div class="modal-bg" data-act="modal-bg"><div class="card modal glow" role="dialog" aria-modal="true">${html}</div></div>` : ''; }
const domChip = d => `<span class="chip b">D${d} · ${esc(QuestionBank.DOMAINS[d].es)}</span>`;
const catChip = c => `<span class="chip c">${esc(QuestionBank.CATS[c] || c)}</span>`;

/* ---------- 6. SESIÓN DE EVALUACIÓN ---------- */
const Session = {
  get s() { return Store.d.session; },
  start(cfg, ids) {
    if (!ids.length) { toast('No hay preguntas seleccionadas.'); return; }
    const optOrder = {};
    ids.forEach(id => { const ks = QuestionBank.get(id).opts.map(o => o.k); optOrder[id] = cfg.optionOrder === 'random' ? Engine.shuffle(ks) : ks; });
    const timed = cfg.mode !== 'study';
    Store.d.session = { cfg: { ...cfg }, ids, optOrder, answers: {}, marked: [], verified: {}, idx: 0, elapsed: 0,
      remaining: timed ? cfg.minutes * 60 : null, totalSec: cfg.minutes * 60, startedAt: Date.now() };
    Store.save(); UI.go('exam');
  },
  q() { const s = this.s; return QuestionBank.get(s.ids[s.idx]); },
  toggle(k) {
    const s = this.s, q = this.q();
    if (s.verified[q.id]) return;
    let sel = (s.answers[q.id] || []).slice();
    if (q.type === 'single') sel = [k];
    else if (sel.includes(k)) sel = sel.filter(x => x !== k);
    else { if (sel.length >= q.choose) { UI.msg(`Esta pregunta pide exactamente ${q.choose} respuestas. Desmarca una opción antes de elegir otra.`); return; } sel.push(k); }
    s.answers[q.id] = sel; Store.save(); UI.renderExam();
  },
  verify() {
    const s = this.s, q = this.q(), sel = s.answers[q.id] || [];
    if (!sel.length) { UI.msg('Selecciona una respuesta antes de verificar.'); return; }
    if (q.type === 'multiple' && sel.length < q.choose && q.ans.length >= q.choose) { UI.msg(`Selecciona ${q.choose} opciones (llevas ${sel.length}).`); return; }
    s.verified[q.id] = true; Progress.record(q.id, Engine.isCorrect(q, sel)); Store.save(); UI.renderExam();
  },
  finish(auto = false) {
    const s = this.s; if (!s) return;
    const qs = s.ids.map(id => QuestionBank.get(id));
    const result = Engine.score(qs, s.answers, s.cfg);
    qs.forEach(q => { if (!s.verified[q.id] && (s.answers[q.id] || []).length) Progress.record(q.id, Engine.isCorrect(q, s.answers[q.id])); });
    const attempt = { id: 'A' + Date.now(), date: Date.now(), mode: s.cfg.mode, cfg: s.cfg, ids: s.ids, answers: s.answers, marked: s.marked,
      result, elapsed: s.elapsed, remaining: s.remaining, totalSec: s.totalSec, auto };
    if (s.cfg.mode === 'challenge') { attempt.points = Engine.challengePoints(result, s.remaining || 0, s.totalSec); Store.d.xp += attempt.points.total; }
    else Store.d.xp += result.correct * 10;
    attempt.newAch = Achievements.evaluate(attempt);
    Store.d.history.unshift(attempt); Store.d.history = Store.d.history.slice(0, 60);
    Store.d.session = null; Store.save(); modal('');
    UI.state.attemptId = attempt.id; UI.go('results');
    if (auto) toast('⏰ Tiempo agotado: la evaluación se envió automáticamente.');
  }
};

/* ---------- 7. INTERFAZ (UI) ---------- */
const UI = {
  state: { view: 'dashboard', attemptId: null, review: { filter: 'all', idx: 0 }, bank: { q: '', d: '', cat: '', type: '', flag: '' }, previewIds: [], cfgErr: '' },
  go(v) { this.state.view = v; this.render(); window.scrollTo({ top: 0 }); },
  render() {
    const v = this.state.view;
    document.querySelectorAll('[data-nav]').forEach(b => b.classList.toggle('on', b.dataset.nav === v || (v === 'exam' && b.dataset.nav === 'config') || (['results', 'review'].includes(v) && b.dataset.nav === 'progress')));
    const html = { dashboard: this.vDashboard, config: this.vConfig, exam: this.vExam, results: this.vResults, review: this.vReview, progress: this.vProgress, bank: this.vBank }[v].call(this);
    document.getElementById('view').innerHTML = `<div class="view">${html}</div>`;
    this.renderSide(); animate();
    if (v === 'config') this.refreshPreview();
  },
  renderSide() {
    const xp = Store.d.xp, lvl = Math.floor(xp / 1000) + 1;
    document.getElementById('xpbox').innerHTML = `<div class="row between small"><b>Nivel ${lvl}</b><span class="muted">${xp.toLocaleString('es')} XP</span></div>${bar((xp % 1000) / 1000)}`;
    animate();
  },
  msg(t) { const e = document.getElementById('qmsg'); if (e) { e.textContent = t; } else toast(t); },

  /* ----- Dashboard ----- */
  vDashboard() {
    const S = Progress.summary(), D = QuestionBank.DOMAINS, s = Store.d.session, H = Store.d.history;
    const resume = s ? `<div class="banner"><div>${ic('clock')} <b>Sesión interrumpida:</b> ${MODE_LBL[s.cfg.mode]} · pregunta ${s.idx + 1} de ${s.ids.length} · ${Object.keys(s.answers).length} respondidas${s.remaining != null ? ' · ' + fmtTime(s.remaining) + ' restantes' : ''}</div>
      <div class="row"><button class="btn pri" data-act="resume">${ic('play')} Continuar sesión</button><button class="btn danger sm" data-act="discard">Descartar</button></div></div>` : '';
    const stats = [['db', 'b', QuestionBank.list.length, 'Preguntas disponibles'], ['check', 'g', S.done, 'Preguntas completadas'], ['list', 'y', S.pending, 'Preguntas pendientes'], ['target', 'c', pct(S.acc, 1), 'Respuestas correctas']]
      .map(([i, c, v, l]) => `<div class="card stat"><div class="ic ${c}">${ic(i)}</div><div><div class="v">${v}</div><div class="l">${l}</div></div></div>`).join('');
    const levels = [1, 2, 3, 4].map(d => {
      const m = S.dom[d].mastery, done = m >= .8;
      return `<div class="lvl ${done ? 'done' : m > 0 ? 'active' : ''}"><div class="n">NIVEL ${d}</div>${ic(D[d].icon)}<div class="t">${D[d].level}</div>${bar(m)}<div class="tiny muted" style="margin-top:6px">${S.dom[d].mastered}/${S.dom[d].total} dominadas · meta 80%</div></div>`;
    }).join('') + (() => {
      const ace = !!Store.d.achievements.ace;
      return `<div class="lvl ${ace ? 'done' : S.readiness > 0 ? 'active' : ''}"><div class="n">NIVEL 5</div>${ic('trophy')}<div class="t">ACE Certification Challenge</div>${bar(ace ? 1 : S.readiness)}<div class="tiny muted" style="margin-top:6px">${ace ? 'Simulación aprobada' : 'Aprueba un Exam Mode de ≥50 preguntas'}</div></div>`;
    })();
    const doms = [1, 2, 3, 4].map(d => `<div class="item" style="flex-direction:column;align-items:stretch"><div class="row between"><b class="small">D${d}. ${esc(D[d].name)}</b><span class="chip y">Peso examen ${D[d].w}%</span></div>
      <div class="row between tiny muted"><span>${esc(D[d].es)} · ${S.dom[d].total} preguntas en el banco</span><span>Dominio: ${pct(S.dom[d].mastery)} · Precisión: ${pct(S.dom[d].acc)}</span></div>${bar(S.dom[d].mastery)}</div>`).join('');
    const last = H.slice(0, 5).map(a => `<tr><td>${fmtDate(a.date)}</td><td>${MODE_LBL[a.mode]}</td><td>${a.result.n}</td><td>${a.result.percent}%</td><td class="${a.result.passed ? 'pass' : 'fail'}">${a.result.passed ? 'PASSED' : 'FAILED'}</td><td><button class="btn sm ghost" data-act="open-attempt" data-id="${a.id}">Ver</button></td></tr>`).join('');
    const best = S.catArr.slice(0, 3), worst = S.catArr.slice(-3).reverse();
    const catList = (arr, cls) => arr.length ? arr.map(c => `<div class="item"><span class="small" style="flex:1">${esc(QuestionBank.CATS[c.k])}</span><span class="chip ${cls}">${pct(c.acc)}</span></div>`).join('') : '<p class="muted small">Responde al menos 3 preguntas de varios temas para ver este análisis.</p>';
    return `${resume}
    <div class="hero"><div class="card main-hero glow"><span class="chip c">${ic('bolt')} MISSION CONTROL ONLINE</span>
      <h1 style="margin-top:12px">CloudOps Mission Control</h1><p class="sub">Google Cloud Associate Cloud Engineer – Training &amp; Exam Simulator</p>
      <div class="row"><button class="btn pri" data-act="quick-study">${ic('book')} Iniciar entrenamiento</button><button class="btn" data-act="quick-exam">${ic('target')} Simulación de examen (50 / 90 min)</button><button class="btn" data-act="quick-challenge">${ic('bolt')} Challenge rápido</button></div></div>
      <div class="card row" style="justify-content:space-around">${ring(S.readiness, 'Preparación')}<div style="max-width:220px"><h3>Progreso general</h3><p class="small muted">Índice ponderado por los pesos oficiales de los dominios (20/30/30/20) y las preguntas cuya última respuesta fue correcta.</p><div class="small">XP total: <b>${Store.d.xp.toLocaleString('es')}</b></div></div></div></div>
    <div class="grid g4">${stats}</div>
    <div class="card" style="margin-top:16px"><div class="row between"><h2>${ic('target')} Mission Progress</h2><span class="tiny muted">Un nivel se completa al dominar el 80% de su dominio</span></div><div class="mission">${levels}</div></div>
    <div class="grid g2" style="margin-top:16px">
      <div class="card"><h2>Dominios del examen ACE</h2><div class="list">${doms}</div></div>
      <div class="grid"><div class="card"><div class="row between"><h2>Últimas evaluaciones</h2><button class="btn sm ghost" data-nav="progress">Historial</button></div>
        ${H.length ? `<div style="overflow:auto"><table><tr><th>Fecha</th><th>Modo</th><th>Preg.</th><th>%</th><th>Estado</th><th></th></tr>${last}</table></div>` : '<p class="muted">Aún no hay evaluaciones. ¡Inicia tu primera misión!</p>'}</div>
        <div class="grid g2"><div class="card"><h3>Mayor rendimiento</h3><div class="list">${catList(best, 'g')}</div></div><div class="card"><h3>Requieren refuerzo</h3><div class="list">${catList(S.catArr.length > 3 ? worst : [], 'r')}</div></div></div></div></div>`;
  },

  /* ----- Exam Configuration ----- */
  vConfig() {
    const p = Store.d.prefs, inc = Progress.incorrectIds().length, fav = Store.d.favorites.length;
    const src = [['all', 'Todo el banco', `${QuestionBank.list.length} preguntas`], ['random', 'Aleatorias', 'Muestra aleatoria del banco'], ['ranges', 'Rangos', 'Uno o varios rangos por ID'],
      ['category', 'Por tema', 'Aleatorias de un tema'], ['domain', 'Por dominio', 'Aleatorias de un dominio ACE'], ['incorrect', 'Incorrectas previas', `${inc} preguntas`], ['favorites', 'Favoritas', `${fav} preguntas`]]
      .map(([k, t, d]) => `<button type="button" class="pick ${p.source === k ? 'on' : ''}" data-act="src" data-v="${k}"><b>${t}</b><span>${d}</span></button>`).join('');
    const modes = [['study', 'book', 'Study Mode', ['Respuesta correcta tras verificar', 'Justificación y tips', 'Avanzar y retroceder libremente']],
      ['exam', 'target', 'Exam Mode', ['Sin respuestas ni explicaciones', 'Temporizador', 'Marcar para revisión', 'Resumen antes de finalizar']],
      ['challenge', 'bolt', 'Challenge Mode', ['Preguntas aleatorias', 'Tiempo limitado', 'Feedback al finalizar', 'Puntos, rachas y logros']]]
      .map(([k, i, t, l]) => `<button type="button" class="pick ${p.mode === k ? 'on' : ''}" data-act="mode" data-v="${k}">${ic(i)}<b>${t}</b><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></button>`).join('');
    const ranges = p.ranges.map((r, i) => `<div class="range-row"><span class="mono">#${r.from}–${r.to}</span><span class="tiny muted" style="flex:1">${r.to - r.from + 1} preguntas</span><button class="btn sm danger" data-act="del-range" data-i="${i}" aria-label="Eliminar rango">${ic('x')}</button></div>`).join('');
    const sub = {
      ranges: `<div class="row" style="align-items:flex-end"><label class="f" style="width:110px">Desde<input type="number" id="rFrom" min="1" max="${QuestionBank.maxId}" value="1"></label><label class="f" style="width:110px">Hasta<input type="number" id="rTo" min="1" max="${QuestionBank.maxId}" value="20"></label><button class="btn" data-act="add-range">+ Agregar rango</button><button class="btn ghost sm" data-act="clear-ranges">Limpiar</button></div>
        <div class="err" id="rangeErr">${esc(this.state.cfgErr)}</div><div class="list">${ranges || '<p class="muted small">No hay rangos. Agrega al menos uno.</p>'}</div>`,
      category: `<label class="f">Tema<select data-pref="category">${Object.entries(QuestionBank.CATS).map(([k, v]) => `<option value="${k}" ${p.category === k ? 'selected' : ''}>${esc(v)} (${QuestionBank.list.filter(q => q.cat === k).length})</option>`).join('')}</select></label>`,
      domain: `<label class="f">Dominio<select data-pref="domain">${[1, 2, 3, 4].map(d => `<option value="${d}" ${+p.domain === d ? 'selected' : ''}>D${d}. ${esc(QuestionBank.DOMAINS[d].name)} (${QuestionBank.list.filter(q => q.d === d).length})</option>`).join('')}</select></label>`
    }[p.source] || '';
    const limitable = ['all', 'ranges', 'incorrect', 'favorites'].includes(p.source);
    return `<h1>Exam Configuration</h1><p class="sub">Define las preguntas, los parámetros de evaluación y la modalidad antes de iniciar la misión.</p>
    <div class="grid g2"><div class="card"><h2>A. Selección de preguntas</h2><div class="opt-cards">${src}</div><div style="margin-top:14px">${sub}</div>
      ${limitable ? `<label class="row small" style="margin-top:10px"><input type="checkbox" data-pref="limit" ${p.limit ? 'checked' : ''}> Limitar a la cantidad de preguntas definida en B (${p.count})</label>` : ''}
      <div class="row between" style="margin-top:14px"><div><span class="muted small">Preguntas seleccionadas</span><div style="font-size:28px;font-weight:800" id="selCount">0</div></div>
      ${['random', 'category', 'domain'].includes(p.source) ? `<button class="btn sm" data-act="reroll">🎲 Regenerar muestra</button>` : ''}</div>
      <h3 style="margin-top:10px">Vista previa</h3><div class="preview" id="preview"></div></div>
    <div class="grid"><div class="card"><h2>B. Configuración de evaluación</h2><div class="grid g2">
      <label class="f">Cantidad de preguntas<input type="number" min="1" max="${QuestionBank.list.length}" data-pref="count" value="${p.count}"></label>
      <label class="f">Tiempo disponible (minutos)<input type="number" min="1" max="600" data-pref="minutes" value="${p.minutes}"></label>
      <label class="f">Porcentaje mínimo para aprobar (%)<input type="number" min="1" max="100" data-pref="passPct" value="${p.passPct}"></label>
      <label class="f">Puntuación por pregunta<input type="number" min="0.5" max="100" step="0.5" data-pref="points" value="${p.points}"></label>
      <label class="f">Orden de las preguntas<select data-pref="questionOrder"><option value="original" ${p.questionOrder === 'original' ? 'selected' : ''}>Original (por ID)</option><option value="random" ${p.questionOrder === 'random' ? 'selected' : ''}>Aleatorio</option></select></label>
      <label class="f">Orden de las opciones<select data-pref="optionOrder"><option value="original" ${p.optionOrder === 'original' ? 'selected' : ''}>Original</option><option value="random" ${p.optionOrder === 'random' ? 'selected' : ''}>Aleatorio (se conservan las letras originales)</option></select></label></div>
      <div class="row" style="margin-top:12px"><button class="btn ghost sm" data-act="defaults">Restablecer valores predeterminados (50 · 90 min · 70% · 1 pt)</button></div></div>
      <div class="card"><h2>C. Modalidad de evaluación</h2><div class="mode-cards">${modes}</div>
      ${p.mode === 'challenge' ? '<p class="notice info">Challenge Mode siempre usa orden aleatorio de preguntas.</p>' : ''}${p.mode === 'study' ? '<p class="notice info">En Study Mode el temporizador muestra el tiempo transcurrido, sin límite.</p>' : ''}</div></div></div>
    <div class="card glow sticky-start row between"><div class="small" id="cfgSummary"></div><button class="btn pri" data-act="start">${ic('play')} Iniciar misión</button></div>`;
  },
  refreshPreview() {
    const p = Store.d.prefs;
    const ctx = { incorrect: Progress.incorrectIds(), favorites: Store.d.favorites.slice().sort((a, b) => a - b) };
    const ids = Engine.buildSelection(QuestionBank.list, { ...p, questionOrder: 'original', mode: 'study' }, ctx);
    this.state.previewIds = ids;
    const c = document.getElementById('selCount'); if (!c) return;
    c.textContent = ids.length;
    document.getElementById('preview').innerHTML = ids.length ? ids.map(id => { const q = QuestionBank.get(id); return `<div class="p"><b>#${id}</b><span style="flex:1" lang="en">${esc(q.q.slice(0, 110))}${q.q.length > 110 ? '…' : ''}</span>${q.type === 'multiple' ? '<span class="chip y">Múltiple</span>' : ''}</div>`; }).join('') : '<p class="muted small" style="padding:8px">No hay preguntas para esta selección.</p>';
    const n = ids.length, per = n ? (p.minutes / n).toFixed(1) : 0;
    document.getElementById('cfgSummary').innerHTML = `<b>${MODE_LBL[p.mode]}</b> · ${n} preguntas · ${p.mode === 'study' ? 'sin límite de tiempo' : p.minutes + ' min (' + per + ' min/preg.)'} · aprobar con ${p.passPct}% · ${p.points} pt/preg. · máx. ${n * p.points} pts`;
  },

  /* ----- Exam / Study / Challenge ----- */
  vExam() {
    const s = Session.s; if (!s) return `<div class="card"><p>No hay una sesión activa.</p><button class="btn pri" data-nav="config">Configurar evaluación</button></div>`;
    const q = Session.q(), n = s.ids.length, sel = s.answers[q.id] || [], study = s.cfg.mode === 'study', ver = !!s.verified[q.id];
    const answered = s.ids.filter(id => (s.answers[id] || []).length).length;
    const opts = s.optOrder[q.id].map(k => {
      const o = q.opts.find(x => x.k === k), isSel = sel.includes(k), right = q.ans.includes(k);
      let cls = isSel ? 'sel' : ''; if (study && ver) cls = right ? 'right' : isSel ? 'wrongsel' : '';
      return `<button type="button" class="opt ${q.type === 'multiple' ? 'multi' : ''} ${cls}" data-act="pick" data-k="${k}" ${study && ver ? 'disabled' : ''} aria-pressed="${isSel}"><span class="k">${k}</span><span lang="en">${esc(o.t)}${o.img ? `<img src="${o.img}" alt="Imagen de la opción ${k} (del PDF)">` : ''}${study && ver && right ? ' <span class="chip g">Correcta</span>' : ''}</span></button>`;
    }).join('');
    const nav = s.ids.map((id, i) => { const a = (s.answers[id] || []).length; let c = a ? 'ans' : ''; if (study && s.verified[id]) c = Engine.isCorrect(QuestionBank.get(id), s.answers[id]) ? 'ok' : 'ko';
      return `<button class="nb ${c} ${s.marked.includes(id) ? 'mk' : ''} ${i === s.idx ? 'cur' : ''}" data-act="jump" data-i="${i}" title="Pregunta ${i + 1} · ID #${id}">${i + 1}</button>`; }).join('');
    const fav = Store.d.favorites.includes(q.id), mk = s.marked.includes(q.id);
    const timer = s.remaining != null ? `<span class="timer ${s.remaining < 300 ? 'low' : ''}" id="timer">${ic('clock')} ${fmtTime(s.remaining)}</span>` : `<span class="timer" id="timer">${ic('clock')} ${fmtTime(s.elapsed)}</span>`;
    return `<div class="exam-top"><span class="chip ${s.cfg.mode === 'exam' ? 'b' : s.cfg.mode === 'study' ? 'g' : 'v'}">${MODE_LBL[s.cfg.mode]}</span>
      <div style="flex:1;min-width:180px"><div class="row between small"><span>Pregunta <b>${s.idx + 1}</b> de ${n}</span><span class="muted">${answered} respondidas · ${s.marked.length} marcadas</span></div>${bar(answered / n)}</div>${timer}
      <button class="btn sm" data-act="pause">Pausar y salir</button></div>
    <div class="exam"><div class="card glow">
      <div class="qmeta"><span class="chip c mono">ID original #${q.id}</span><span class="chip">Topic ${q.topic}</span>${domChip(q.d)}${catChip(q.cat)}
        ${q.type === 'multiple' ? `<span class="chip y">Selección múltiple · elige ${q.choose}</span>` : '<span class="chip">Selección única</span>'}</div>
      ${q.issues.map(i => `<div class="notice">⚠️ ${esc(i)}</div>`).join('')}
      <div class="stem" lang="en">${esc(q.q)}</div>${q.img.map((src, i) => `<img class="qimg" src="${src}" alt="Diagrama/imagen ${i + 1} de la pregunta #${q.id} (del PDF)">`).join('')}
      <div class="opts" role="group" aria-label="Opciones de respuesta">${opts}</div>
      <div class="err" id="qmsg" aria-live="polite" style="margin-top:8px"></div>
      <div class="qactions"><button class="btn" data-act="prev" ${s.idx === 0 ? 'disabled' : ''}>${ic('left')} Anterior</button>
        <button class="btn ${mk ? 'on' : ''}" data-act="mark">${ic('flag')} ${mk ? 'Marcada' : 'Marcar para revisión'}</button>
        <button class="btn ${fav ? 'on' : ''}" data-act="fav">${ic('star')} Favorita</button>
        ${study && !ver ? `<button class="btn ok" data-act="verify">${ic('check')} Verificar respuesta</button>` : ''}
        <span style="flex:1"></span>
        ${s.idx < n - 1 ? `<button class="btn pri" data-act="next">Siguiente ${ic('right')}</button>` : ''}<button class="btn ${s.idx === n - 1 ? 'pri' : ''}" data-act="finish">Finalizar</button></div>
      ${study && ver ? this.explainHTML(q, sel) : ''}</div>
    <div class="card"><h3>Navegación</h3><div class="navgrid">${nav}</div>
      <div class="legend"><span><i></i>No respondida</span><span><i style="background:rgba(66,133,244,.4)"></i>Respondida</span><span><i style="background:var(--yellow);border-radius:50%"></i>Marcada</span><span><i style="outline:2px solid var(--cyan)"></i>Actual</span>${study ? '<span><i style="background:rgba(47,210,122,.5)"></i>Correcta</span><span><i style="background:rgba(255,95,86,.5)"></i>Incorrecta</span>' : ''}</div>
      <p class="tiny muted" style="margin-top:12px">Atajos: A–E seleccionar · ← → navegar · M marcar${study ? ' · Enter verificar' : ''}</p></div></div>`;
  },
  renderExam() { if (this.state.view === 'exam') this.render(); },
  explainHTML(q, sel) {
    const ok = Engine.isCorrect(q, sel || []), e = q.ex, ansTxt = q.ans.map(k => `<b>${k}.</b> <span lang="en">${esc(q.opts.find(o => o.k === k).t)}</span>`).join('<br>');
    const status = sel == null ? '' : !sel.length ? '<span class="chip">Sin responder</span>' : ok ? '<span class="chip g">✔ Correcta</span>' : `<span class="chip r">✘ Incorrecta · tu respuesta: ${sel.join(', ')}</span>`;
    return `<div class="explain"><div class="hd"><div class="row">${status}<b>Retroalimentación</b></div><span class="tiny muted">Las secciones B–F son contenido educativo adicional generado; no forman parte del PDF.</span></div><div class="bd">
      <div class="xs"><h4>A. Correct Answer <span class="tiny muted">(según el documento)</span></h4><p>${ansTxt}</p>${q.votes ? `<p class="tiny muted" style="margin-top:6px">Distribución de votos de la comunidad (PDF): ${esc(q.votes)}${q.mv.length ? ' · Most Voted: ' + q.mv.join('') : ''}</p>` : ''}</div>
      <div class="xs"><h4>B. ¿Por qué es correcta?</h4><p>${esc(e.w)}</p></div>
      <div class="xs"><h4>C. ¿Por qué las otras opciones son incorrectas?</h4><p>${esc(e.x)}</p></div>
      <div class="xs"><h4>D. Exam Tip</h4><p>${esc(e.t)}</p></div>
      <div class="xs"><h4>E. Key Concept</h4><p>${esc(e.k)} · ${esc(QuestionBank.CATS[q.cat])}</p></div>
      <div class="xs"><h4>F. Remember</h4><p><code>${esc(e.r)}</code></p></div>
      ${e.o ? `<div class="xs warn"><h4>⚠ Nota: posible desactualización o debate</h4><p>${esc(e.o)}</p></div>` : QuestionBank.debated(q) ? '<div class="xs warn"><h4>⚠ Nota</h4><p>La comunidad está dividida en esta pregunta; revisa la documentación oficial vigente.</p></div>' : ''}</div></div>`;
  },
  confirmFinish() {
    const s = Session.s, un = s.ids.map((id, i) => [id, i]).filter(([id]) => !(s.answers[id] || []).length), mk = s.ids.map((id, i) => [id, i]).filter(([id]) => s.marked.includes(id));
    const chips = arr => arr.length ? arr.map(([id, i]) => `<button class="nb" style="width:44px" data-act="jump-close" data-i="${i}">${i + 1}</button>`).join(' ') : '<span class="muted small">Ninguna</span>';
    modal(`<h2>${s.cfg.mode === 'exam' ? 'Resumen antes de finalizar' : 'Finalizar evaluación'}</h2>
      <div class="grid g3" style="margin:12px 0"><div class="card stat"><div><div class="v">${s.ids.length - un.length}</div><div class="l">Respondidas</div></div></div><div class="card stat"><div><div class="v">${un.length}</div><div class="l">Sin responder</div></div></div><div class="card stat"><div><div class="v">${mk.length}</div><div class="l">Marcadas</div></div></div></div>
      <h3>Sin responder</h3><div class="row" style="margin-bottom:10px">${chips(un)}</div><h3>Marcadas para revisión</h3><div class="row">${chips(mk)}</div>
      <div class="row" style="margin-top:18px;justify-content:flex-end"><button class="btn" data-act="close">Volver al examen</button><button class="btn pri" data-act="do-finish">Enviar y ver resultados</button></div>`);
  },

  /* ----- Resultados ----- */
  attempt() { return Store.d.history.find(a => a.id === this.state.attemptId); },
  vResults() {
    const a = this.attempt(); if (!a) return '<p>Resultado no encontrado.</p>';
    const r = a.result, D = QuestionBank.DOMAINS;
    const doms = Object.entries(r.perDomain).sort().map(([d, v]) => `<div class="item" style="flex-direction:column;align-items:stretch"><div class="row between small"><b>D${d}. ${esc(D[d].name)}</b><span>${v.correct}/${v.total} · ${pct(v.correct / v.total)}</span></div>${bar(v.correct / v.total, r.passPct)}</div>`).join('');
    const cats = Object.entries(r.perCat).map(([k, v]) => ({ k, acc: v.correct / v.total, v })).sort((x, y) => y.acc - x.acc);
    const strong = cats.filter(c => c.acc >= .8), weak = cats.filter(c => c.acc < .7);
    const cl = (arr, cls) => arr.length ? arr.map(c => `<span class="chip ${cls}">${esc(QuestionBank.CATS[c.k])} · ${c.v.correct}/${c.v.total}</span>`).join(' ') : '<span class="muted small">—</span>';
    const qlist = st => { const L = r.detail.filter(d => d.st === st); return L.length ? L.map(d => { const q = QuestionBank.get(d.id), i = a.ids.indexOf(d.id); return `<div class="qrow"><span class="id">#${d.id}</span><span class="tx" lang="en">${esc(q.q.slice(0, 140))}…</span><button class="btn sm" data-act="review-at" data-i="${i}">Revisar</button></div>`; }).join('') : '<p class="muted small">Ninguna 🎉</p>'; };
    const pts = a.points ? `<div class="card"><h3>Challenge · puntos</h3><div class="v" style="font-size:30px;font-weight:800;color:var(--violet)">${a.points.total.toLocaleString('es')} pts</div><p class="small muted">Base ${a.points.base} · Racha +${a.points.streakBonus} (mejor racha ${a.points.bestStreak}) · Tiempo +${a.points.timeBonus}</p></div>` : '';
    const ach = (a.newAch || []).length ? `<div class="notice info">🏅 Nuevos logros: ${a.newAch.map(k => esc(Achievements.name(k))).join(', ')}</div>` : '';
    return `<h1>Resultados de la evaluación</h1><p class="sub">${MODE_LBL[a.mode]} · ${fmtDate(a.date)}${a.auto ? ' · enviado automáticamente al agotarse el tiempo' : ''}</p>${ach}
    <div class="card glow result-hero">${ring(r.percent / 100, 'Puntaje', r.passed ? 'var(--ok)' : 'var(--bad)')}
      <div style="flex:1;min-width:240px"><span class="badge-big ${r.passed ? 'p' : 'f'}">${r.passed ? 'PASSED' : 'FAILED'}</span>
      <p class="muted" style="margin:10px 0 0">Obtuviste <b>${r.percent}%</b> · mínimo requerido <b>${r.passPct}%</b> · puntuación <b>${r.score} / ${r.maxScore}</b></p>
      <p class="small muted">${r.passed ? 'Buen trabajo: consolida los temas con menor desempeño para llegar con margen al examen real.' : 'Revisa las justificaciones de las preguntas incorrectas y repítelas para reforzar esos conceptos.'}</p></div>
      ${this.donut(r)}</div>
    <div class="grid g4" style="margin-top:16px">${[['check', 'g', r.correct, 'Correctas'], ['x', 'r', r.wrong, 'Incorrectas'], ['list', 'y', r.unanswered, 'Sin responder'], ['clock', 'c', fmtTime(a.elapsed), 'Tiempo utilizado']].map(([i, c, v, l]) => `<div class="card stat"><div class="ic ${c}">${ic(i)}</div><div><div class="v">${v}</div><div class="l">${l}</div></div></div>`).join('')}</div>
    <div class="grid g2" style="margin-top:16px"><div class="card"><h2>Rendimiento por dominio</h2><p class="tiny muted">La línea amarilla indica el porcentaje mínimo de aprobación.</p><div class="list">${doms}</div>
      <p class="small" style="margin-top:12px">Precisión (sobre respondidas): <b>${r.accuracy}%</b></p></div>
      <div class="grid">${pts}<div class="card"><h3>Temas que dominas (≥80%)</h3><div class="row">${cl(strong, 'g')}</div><h3 style="margin-top:14px">Temas que requieren refuerzo (&lt;70%)</h3><div class="row">${cl(weak, 'r')}</div></div></div></div>
    <div class="grid g2" style="margin-top:16px"><div class="card"><h2>Preguntas incorrectas (${r.wrong})</h2><div class="list" style="max-height:360px;overflow:auto">${qlist('wrong')}</div></div>
      <div class="card"><h2>Sin responder (${r.unanswered})</h2><div class="list" style="max-height:360px;overflow:auto">${qlist('unanswered')}</div></div></div>
    <div class="card glow sticky-start row"><button class="btn pri" data-act="review-at" data-i="0">${ic('book')} Revisar respuestas</button><button class="btn" data-act="retry-wrong" ${r.wrong + r.unanswered ? '' : 'disabled'}>Repetir preguntas incorrectas</button><button class="btn" data-nav="config">Nuevo examen</button><button class="btn ghost" data-nav="dashboard">Volver al dashboard</button></div>`;
  },
  donut(r) {
    const parts = [[r.correct, 'var(--ok)', 'Correctas'], [r.wrong, 'var(--bad)', 'Incorrectas'], [r.unanswered, 'var(--dim)', 'Sin responder']], R = 50, C = 2 * Math.PI * R; let off = 0;
    const segs = parts.map(([v, c]) => { const len = r.n ? v / r.n * C : 0, s = `<circle cx="60" cy="60" r="${R}" fill="none" stroke="${c}" stroke-width="16" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}"/>`; off += len; return s; }).join('');
    return `<div class="row"><svg viewBox="0 0 120 120" width="120" height="120" style="transform:rotate(-90deg)" role="img" aria-label="Distribución de respuestas"><circle cx="60" cy="60" r="${R}" fill="none" stroke="var(--line)" stroke-width="16"/>${segs}</svg>
      <div class="small">${parts.map(([v, c, l]) => `<div><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${c};margin-right:6px"></i>${l}: <b>${v}</b></div>`).join('')}</div></div>`;
  },

  /* ----- Revisión ----- */
  vReview() {
    const a = this.attempt(); if (!a) return '<p>Sin datos.</p>';
    const f = this.state.review.filter, det = new Map(a.result.detail.map(d => [d.id, d]));
    const ids = a.ids.filter(id => f === 'all' || (f === 'marked' ? (a.marked || []).includes(id) : det.get(id).st === f));
    const i = Math.min(this.state.review.idx, Math.max(0, ids.length - 1)), id = ids[i];
    const filters = [['all', 'Todas'], ['wrong', 'Incorrectas'], ['unanswered', 'Sin responder'], ['correct', 'Correctas'], ['marked', 'Marcadas']].map(([k, l]) => `<button class="btn sm ${f === k ? 'on' : ''}" data-act="rfilter" data-v="${k}">${l}</button>`).join('');
    let body = '<div class="card"><p class="muted">No hay preguntas en este filtro.</p></div>';
    if (id) {
      const q = QuestionBank.get(id), sel = det.get(id).sel;
      const opts = q.opts.map(o => { const right = q.ans.includes(o.k), s = sel.includes(o.k);
        return `<div class="opt ${right ? 'right' : s ? 'wrongsel' : ''}"><span class="k">${o.k}</span><span lang="en">${esc(o.t)}${o.img ? `<img src="${o.img}" alt="Imagen de la opción ${o.k}">` : ''}${s ? ' <span class="chip">Tu selección</span>' : ''}</span></div>`; }).join('');
      body = `<div class="card glow"><div class="qmeta"><span class="chip c mono">ID original #${q.id}</span><span class="chip">Pregunta ${a.ids.indexOf(id) + 1} del examen</span>${domChip(q.d)}${catChip(q.cat)}${q.type === 'multiple' ? `<span class="chip y">Múltiple · elige ${q.choose}</span>` : ''}</div>
        <div class="stem" lang="en">${esc(q.q)}</div>${q.img.map(s => `<img class="qimg" src="${s}" alt="Imagen de la pregunta #${q.id}">`).join('')}<div class="opts">${opts}</div>${this.explainHTML(q, sel)}
        <div class="qactions"><button class="btn" data-act="rprev" ${i === 0 ? 'disabled' : ''}>${ic('left')} Anterior</button><span class="muted small">${i + 1} / ${ids.length}</span><button class="btn ${Store.d.favorites.includes(q.id) ? 'on' : ''}" data-act="fav-id" data-id="${q.id}">${ic('star')} Favorita</button><span style="flex:1"></span><button class="btn pri" data-act="rnext" ${i >= ids.length - 1 ? 'disabled' : ''}>Siguiente ${ic('right')}</button></div></div>`;
    }
    return `<div class="row between"><div><h1>Revisión de respuestas</h1><p class="sub">${MODE_LBL[a.mode]} · ${fmtDate(a.date)} · ${a.result.percent}%</p></div><button class="btn" data-act="back-results">Volver a resultados</button></div>
      <div class="row" style="margin-bottom:14px">${filters}</div>${body}`;
  },

  /* ----- My Progress ----- */
  vProgress() {
    const S = Progress.summary(), H = Store.d.history, D = QuestionBank.DOMAINS;
    const trend = H.slice(0, 20).reverse(), W = 600, Hh = 180, pad = 30;
    const pts = trend.map((a, i) => [pad + (trend.length > 1 ? i * (W - 2 * pad) / (trend.length - 1) : (W - 2 * pad) / 2), Hh - pad - a.result.percent / 100 * (Hh - 2 * pad)]);
    const chart = trend.length ? `<svg class="chart" viewBox="0 0 ${W} ${Hh}" width="100%" role="img" aria-label="Tendencia de puntajes">
      ${[0, 50, 70, 100].map(v => { const y = Hh - pad - v / 100 * (Hh - 2 * pad); return `<line x1="${pad}" x2="${W - pad}" y1="${y}" y2="${y}" stroke="${v === 70 ? 'var(--yellow)' : 'var(--line)'}" stroke-dasharray="${v === 70 ? '4 4' : ''}"/><text x="2" y="${y + 4}">${v}%</text>`; }).join('')}
      <polyline fill="none" stroke="var(--cyan)" stroke-width="3" points="${pts.map(p => p.join(',')).join(' ')}"/>
      ${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="4.5" fill="${trend[i].result.passed ? 'var(--ok)' : 'var(--bad)'}"><title>${trend[i].result.percent}% · ${fmtDate(trend[i].date)}</title></circle>`).join('')}</svg>` : '<p class="muted">Completa evaluaciones para ver tu tendencia.</p>';
    const rows = H.map(a => `<tr><td>${fmtDate(a.date)}</td><td>${MODE_LBL[a.mode]}</td><td>${a.result.n}</td><td>${a.result.correct}/${a.result.wrong}/${a.result.unanswered}</td><td>${a.result.score}/${a.result.maxScore}</td><td>${a.result.percent}% <span class="tiny muted">(mín ${a.result.passPct}%)</span></td><td>${fmtTime(a.elapsed)}</td><td class="${a.result.passed ? 'pass' : 'fail'}">${a.result.passed ? 'PASSED' : 'FAILED'}</td><td><button class="btn sm ghost" data-act="open-attempt" data-id="${a.id}">Ver</button></td></tr>`).join('');
    const cats = Object.keys(QuestionBank.CATS).map(k => { const ids = QuestionBank.list.filter(q => q.cat === k); let a = 0, c = 0, seen = 0; ids.forEach(q => { const s = Store.d.qstats[q.id]; if (s) { a += s.a; c += s.c; seen++; } }); return { k, n: ids.length, a, c, seen }; });
    const ach = Achievements.defs.map(([k, n, d]) => `<div class="a ${Store.d.achievements[k] ? 'got' : ''}"><b>${n}</b><span class="tiny muted">${d}${Store.d.achievements[k] ? '<br>Obtenido: ' + fmtDate(Store.d.achievements[k]) : ''}</span></div>`).join('');
    const favs = Store.d.favorites.slice().sort((a, b) => a - b), wrong = Progress.incorrectIds();
    return `<h1>My Progress</h1><p class="sub">Estadísticas históricas guardadas localmente en este navegador (localStorage).</p>
    <div class="grid g4">${[['list', 'b', H.length, 'Evaluaciones'], ['check', 'g', H.filter(a => a.result.passed).length, 'Aprobadas'], ['target', 'c', pct(S.acc, 1), 'Precisión histórica'], ['trophy', 'v', Object.keys(Store.d.achievements).length + '/' + Achievements.defs.length, 'Logros']].map(([i, c, v, l]) => `<div class="card stat"><div class="ic ${c}">${ic(i)}</div><div><div class="v">${v}</div><div class="l">${l}</div></div></div>`).join('')}</div>
    <div class="grid g2" style="margin-top:16px"><div class="card"><h2>Tendencia de puntajes</h2>${chart}</div>
      <div class="card"><h2>Progreso por dominio</h2><div class="list">${[1, 2, 3, 4].map(d => `<div><div class="row between small"><span>D${d}. ${esc(D[d].es)} <span class="tiny muted">(peso ${D[d].w}%)</span></span><span>${S.dom[d].mastered}/${S.dom[d].total} · vistas ${S.dom[d].seen}</span></div>${bar(S.dom[d].mastery)}</div>`).join('')}</div></div></div>
    <div class="card" style="margin-top:16px"><h2>Rendimiento por tema</h2><div style="overflow:auto"><table><tr><th>Tema</th><th>Banco</th><th>Vistas</th><th>Intentos</th><th>Precisión</th><th style="width:30%"></th></tr>
      ${cats.map(c => `<tr><td>${esc(QuestionBank.CATS[c.k])}</td><td>${c.n}</td><td>${c.seen}</td><td>${c.a}</td><td>${c.a ? pct(c.c / c.a) : '—'}</td><td>${bar(c.a ? c.c / c.a : 0)}</td></tr>`).join('')}</table></div></div>
    <div class="card" style="margin-top:16px"><h2>Historial de evaluaciones</h2>${H.length ? `<div style="overflow:auto"><table><tr><th>Fecha</th><th>Modo</th><th>Preg.</th><th>✔/✘/—</th><th>Puntos</th><th>%</th><th>Tiempo</th><th>Estado</th><th></th></tr>${rows}</table></div>` : '<p class="muted">Sin evaluaciones todavía.</p>'}</div>
    <div class="grid g2" style="margin-top:16px"><div class="card"><h2>Logros</h2><div class="ach">${ach}</div></div>
      <div class="grid"><div class="card"><div class="row between"><h2>Favoritas (${favs.length})</h2>${favs.length ? '<button class="btn sm" data-act="study-favs">Estudiar favoritas</button>' : ''}</div><div class="row">${favs.map(id => `<span class="chip c mono">#${id}</span>`).join(' ') || '<span class="muted small">Marca preguntas con ★ durante el estudio.</span>'}</div>
        <div class="row between" style="margin-top:14px"><h3>Incorrectas pendientes (${wrong.length})</h3>${wrong.length ? '<button class="btn sm" data-act="study-wrong">Repasar incorrectas</button>' : ''}</div></div>
      <div class="card"><h2>Datos</h2><p class="small muted">Exporta tu progreso para respaldarlo o moverlo a otro navegador.</p><div class="row"><button class="btn" data-act="export">Exportar progreso (JSON)</button><label class="btn">Importar progreso<input type="file" accept="application/json" id="importFile" hidden></label><button class="btn danger" data-act="reset">Restablecer todo</button></div></div></div></div>`;
  },

  /* ----- Banco de preguntas + control de calidad ----- */
  vBank() {
    const f = this.state.bank, L = this.filterBank(), qc = this.qc();
    return `<h1>Banco de preguntas</h1><p class="sub">${QuestionBank.list.length} preguntas importadas del PDF (texto original en inglés). Busca, filtra y estudia preguntas específicas.</p>
    <div class="card"><h2>Control de calidad de la importación</h2><div class="grid g4 small">
      <div>✔ Preguntas importadas: <b>${qc.total}</b> / 336</div><div>✔ Con opciones y respuesta: <b>${qc.complete}</b></div><div>✔ Selección múltiple: <b>${qc.multi.length}</b> <span class="mono tiny">(#${qc.multi.join(', #')})</span></div><div>✔ Con imagen/diagrama: <b>${qc.img.length}</b> <span class="mono tiny">(#${qc.img.join(', #')})</span></div></div>
      ${qc.issues.map(q => `<div class="notice">⚠️ <b>#${q.id}</b>: ${q.issues.map(esc).join(' ')}</div>`).join('')}</div>
    <div class="card" style="margin-top:16px"><div class="grid g4">
      <label class="f">Buscar (texto o ID)<input type="search" id="bq" value="${esc(f.q)}" placeholder="ej. Cloud NAT o 125"></label>
      <label class="f">Dominio<select data-bank="d"><option value="">Todos</option>${[1, 2, 3, 4].map(d => `<option value="${d}" ${f.d == d ? 'selected' : ''}>D${d}. ${esc(QuestionBank.DOMAINS[d].es)}</option>`).join('')}</select></label>
      <label class="f">Tema<select data-bank="cat"><option value="">Todos</option>${Object.entries(QuestionBank.CATS).map(([k, v]) => `<option value="${k}" ${f.cat === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label>
      <label class="f">Filtro<select data-bank="flag"><option value="">Todas</option>${[['multiple', 'Selección múltiple'], ['img', 'Con imagen'], ['debated', 'Debatidas / con nota'], ['fav', 'Favoritas'], ['wrong', 'Incorrectas previas'], ['new', 'No vistas']].map(([k, v]) => `<option value="${k}" ${f.flag === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
      <div class="row between" style="margin-top:12px"><span class="small muted"><b id="bankCount">${L.length}</b> resultados</span><button class="btn pri sm" data-act="study-filtered" ${L.length ? '' : 'disabled'}>${ic('book')} Estudiar resultados en Study Mode</button></div></div>
    <div class="list" style="margin-top:14px" id="bankList">${this.bankList(L)}</div>`;
  },
  filterBank() {
    const f = this.state.bank, t = f.q.trim().toLowerCase(), qs = Store.d.qstats, wrong = new Set(Progress.incorrectIds());
    return QuestionBank.list.filter(q => (!t || String(q.id) === t || q.q.toLowerCase().includes(t) || q.opts.some(o => o.t.toLowerCase().includes(t)))
      && (!f.d || q.d == f.d) && (!f.cat || q.cat === f.cat)
      && (!f.flag || (f.flag === 'multiple' && q.type === 'multiple') || (f.flag === 'img' && (q.img.length || q.opts.some(o => o.img))) || (f.flag === 'debated' && (q.ex.o || QuestionBank.debated(q)))
        || (f.flag === 'fav' && Store.d.favorites.includes(q.id)) || (f.flag === 'wrong' && wrong.has(q.id)) || (f.flag === 'new' && !qs[q.id])));
  },
  bankList(L) {
    return L.map(q => { const s = Store.d.qstats[q.id];
      return `<div class="qrow"><span class="id">#${q.id}</span><div class="tx"><div lang="en">${esc(q.q.slice(0, 220))}${q.q.length > 220 ? '…' : ''}</div><div class="row" style="margin-top:6px">${domChip(q.d)}${catChip(q.cat)}${q.type === 'multiple' ? `<span class="chip y">Elige ${q.choose}</span>` : ''}${q.img.length || q.opts.some(o => o.img) ? '<span class="chip v">Imagen</span>' : ''}${q.ex.o || QuestionBank.debated(q) ? '<span class="chip r">Nota</span>' : ''}${s ? `<span class="chip ${s.last === 'c' ? 'g' : 'r'}">${s.c}/${s.a} correctas</span>` : ''}${Store.d.favorites.includes(q.id) ? '<span class="chip y">★</span>' : ''}</div></div>
      <button class="btn sm" data-act="study-one" data-id="${q.id}">Estudiar</button></div>`; }).join('') || '<p class="muted">Sin resultados.</p>';
  },
  qc() {
    const L = QuestionBank.list;
    return { total: L.length, complete: L.filter(q => q.opts.length >= 4 && q.ans.length && q.ans.every(a => q.opts.some(o => o.k === a))).length,
      multi: L.filter(q => q.type === 'multiple').map(q => q.id), img: L.filter(q => q.img.length || q.opts.some(o => o.img)).map(q => q.id), issues: L.filter(q => q.issues.length) };
  }
};

/* ---------- 8. CONTROLADORES DE EVENTOS ---------- */
function studyIds(ids) {
  Session.start({ ...Store.d.prefs, source: 'custom', mode: 'study', questionOrder: 'original', optionOrder: 'original', count: ids.length }, ids);
}
const actions = {
  'src': el => { Store.d.prefs.source = el.dataset.v; UI.state.cfgErr = ''; Store.save(); UI.render(); },
  'mode': el => { Store.d.prefs.mode = el.dataset.v; Store.save(); UI.render(); },
  'add-range': () => {
    const a = parseInt(document.getElementById('rFrom').value, 10), b = parseInt(document.getElementById('rTo').value, 10);
    const err = Engine.validateRange(a, b, QuestionBank.maxId);
    UI.state.cfgErr = err || ''; if (!err) Store.d.prefs.ranges.push({ from: a, to: b }); Store.save(); UI.render();
  },
  'del-range': el => { Store.d.prefs.ranges.splice(+el.dataset.i, 1); Store.save(); UI.render(); },
  'clear-ranges': () => { Store.d.prefs.ranges = []; Store.save(); UI.render(); },
  'reroll': () => UI.refreshPreview(),
  'defaults': () => { Object.assign(Store.d.prefs, { count: 50, minutes: 90, passPct: 70, points: 1, questionOrder: 'original', optionOrder: 'original' }); Store.save(); UI.render(); },
  'start': () => {
    const p = Store.d.prefs, ids = UI.state.previewIds.slice();
    if (!ids.length) { toast('Selecciona al menos una pregunta.'); return; }
    if (Store.d.session && !confirm('Hay una sesión en curso. ¿Deseas descartarla e iniciar una nueva?')) return;
    Session.start({ ...p }, p.questionOrder === 'random' || p.mode === 'challenge' ? Engine.shuffle(ids) : ids);
  },
  'quick-study': () => { Store.d.prefs.mode = 'study'; Store.save(); UI.go('config'); },
  'quick-exam': () => { const ids = Engine.buildSelection(QuestionBank.list, { source: 'random', count: 50, mode: 'exam', questionOrder: 'random' }); Session.start({ ...Store.d.prefs, source: 'random', count: 50, minutes: 90, passPct: 70, points: 1, mode: 'exam', questionOrder: 'random' }, ids); },
  'quick-challenge': () => { const ids = Engine.buildSelection(QuestionBank.list, { source: 'random', count: 15, mode: 'challenge' }); Session.start({ ...Store.d.prefs, source: 'random', count: 15, minutes: 20, passPct: 70, points: 1, mode: 'challenge', questionOrder: 'random' }, ids); },
  'resume': () => UI.go('exam'),
  'discard': () => { if (confirm('¿Descartar la sesión interrumpida?')) { Store.d.session = null; Store.save(); UI.render(); } },
  'pick': el => Session.toggle(el.dataset.k),
  'verify': () => Session.verify(),
  'prev': () => { Session.s.idx = Math.max(0, Session.s.idx - 1); Store.save(); UI.render(); },
  'next': () => { Session.s.idx = Math.min(Session.s.ids.length - 1, Session.s.idx + 1); Store.save(); UI.render(); },
  'jump': el => { Session.s.idx = +el.dataset.i; Store.save(); UI.render(); },
  'jump-close': el => { modal(''); Session.s.idx = +el.dataset.i; Store.save(); UI.render(); },
  'mark': () => { const s = Session.s, id = s.ids[s.idx]; s.marked = s.marked.includes(id) ? s.marked.filter(x => x !== id) : [...s.marked, id]; Store.save(); UI.render(); },
  'fav': () => actions['fav-id']({ dataset: { id: Session.s.ids[Session.s.idx] } }),
  'fav-id': el => { const id = +el.dataset.id, F = Store.d.favorites; Store.d.favorites = F.includes(id) ? F.filter(x => x !== id) : [...F, id]; Store.save(); UI.render(); },
  'finish': () => UI.confirmFinish(),
  'do-finish': () => Session.finish(false),
  'pause': () => { Store.save(); toast('Sesión guardada. Puedes continuarla desde el dashboard.'); UI.go('dashboard'); },
  'close': () => modal(''), 'modal-bg': (el, ev) => { if (ev.target === el) modal(''); },
  'open-attempt': el => { UI.state.attemptId = el.dataset.id; UI.go('results'); },
  'review-at': el => { UI.state.review = { filter: 'all', idx: +el.dataset.i || 0 }; UI.go('review'); },
  'rfilter': el => { UI.state.review = { filter: el.dataset.v, idx: 0 }; UI.render(); },
  'rprev': () => { UI.state.review.idx--; UI.render(); }, 'rnext': () => { UI.state.review.idx++; UI.render(); },
  'back-results': () => UI.go('results'),
  'retry-wrong': () => { const a = UI.attempt(), ids = a.result.detail.filter(d => d.st !== 'correct').map(d => d.id); const cfg = { ...a.cfg, source: 'custom', count: ids.length, minutes: Math.max(1, Math.round(a.cfg.minutes * ids.length / a.ids.length)) }; Session.start(cfg, cfg.mode === 'challenge' || cfg.questionOrder === 'random' ? Engine.shuffle(ids) : ids); },
  'study-one': el => studyIds([+el.dataset.id]),
  'study-filtered': () => studyIds(UI.filterBank().map(q => q.id)),
  'study-favs': () => studyIds(Store.d.favorites.slice().sort((a, b) => a - b)),
  'study-wrong': () => studyIds(Progress.incorrectIds()),
  'export': () => { const b = new Blob([JSON.stringify(Store.d, null, 1)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'cloudops-progress.json'; a.click(); URL.revokeObjectURL(a.href); },
  'reset': () => { if (confirm('Esto borrará historial, progreso, favoritas, logros y preferencias. ¿Continuar?')) { Store.reset(); UI.go('dashboard'); toast('Datos restablecidos.'); } },
  'theme': () => { Store.d.theme = Store.d.theme === 'dark' ? 'light' : 'dark'; Store.save(); applyTheme(); }
};
document.addEventListener('click', ev => {
  const nav = ev.target.closest('[data-nav]'); if (nav) { UI.go(nav.dataset.nav); return; }
  const el = ev.target.closest('[data-act]'); if (el && actions[el.dataset.act]) { if (el.tagName !== 'LABEL') ev.preventDefault(); actions[el.dataset.act](el, ev); }
});
document.addEventListener('change', ev => {
  const t = ev.target;
  if (t.dataset.pref) {
    const k = t.dataset.pref, p = Store.d.prefs;
    if (t.type === 'checkbox') p[k] = t.checked;
    else if (t.type === 'number') {
      const lim = { count: [1, QuestionBank.list.length], minutes: [1, 600], passPct: [1, 100], points: [0.5, 100] }[k];
      let v = parseFloat(t.value); if (!isFinite(v)) v = Store.defaults().prefs[k]; v = Math.min(lim[1], Math.max(lim[0], v)); if (k !== 'points') v = Math.round(v);
      p[k] = v; t.value = v;
    } else p[k] = t.value;
    Store.save(); if ((k === 'count' && ['random', 'category', 'domain'].includes(p.source)) || k === 'limit') UI.render(); else UI.refreshPreview();
  }
  if (t.dataset.bank) { UI.state.bank[t.dataset.bank] = t.value; UI.render(); }
  if (t.id === 'importFile' && t.files[0]) {
    t.files[0].text().then(txt => { const d = JSON.parse(txt); if (!d.qstats || !d.history) throw 0; Store.d = Object.assign(Store.defaults(), d); Store.save(); UI.render(); toast('Progreso importado.'); }).catch(() => toast('Archivo no válido.'));
  }
});
document.addEventListener('input', ev => {
  if (ev.target.id === 'bq') { UI.state.bank.q = ev.target.value; const L = UI.filterBank(); document.getElementById('bankList').innerHTML = UI.bankList(L); document.getElementById('bankCount').textContent = L.length; }
});
document.addEventListener('keydown', ev => {
  if (UI.state.view !== 'exam' || !Session.s || document.getElementById('modal').innerHTML || /INPUT|SELECT|TEXTAREA/.test(ev.target.tagName)) return;
  const k = ev.key.toUpperCase(), q = Session.q();
  if (q.opts.some(o => o.k === k)) Session.toggle(k);
  else if (ev.key === 'ArrowRight' && Session.s.idx < Session.s.ids.length - 1) actions.next();
  else if (ev.key === 'ArrowLeft' && Session.s.idx > 0) actions.prev();
  else if (k === 'M') actions.mark();
  else if (ev.key === 'Enter' && Session.s.cfg.mode === 'study' && !Session.s.verified[q.id]) Session.verify();
});
/* Temporizador: corre solo mientras la vista de evaluación está activa (fuera de ella la sesión queda en pausa). */
let tickN = 0;
setInterval(() => {
  const s = Session.s; if (!s || UI.state.view !== 'exam' || document.hidden) return;
  s.elapsed++; if (s.remaining != null) s.remaining--;
  const t = document.getElementById('timer');
  if (t) { t.innerHTML = `${ic('clock')} ${fmtTime(s.remaining != null ? s.remaining : s.elapsed)}`; if (s.remaining != null && s.remaining < 300) t.classList.add('low'); }
  if (++tickN % 5 === 0) Store.save();
  if (s.remaining != null && s.remaining <= 0) { s.remaining = 0; Session.finish(true); }
}, 1000);
window.addEventListener('beforeunload', () => Store.save());
function applyTheme() { document.documentElement.classList.toggle('light', Store.d.theme === 'light'); }
applyTheme(); UI.render();
