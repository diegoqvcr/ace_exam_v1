/* ============================================================
 * ENGINE — lógica pura (sin DOM): selección, rangos, puntuación
 * ============================================================ */
const Engine = (() => {
  /** Combina rangos [{from,to}] en una lista de IDs ordenada y sin duplicados. */
  function mergeRanges(ranges, maxId) {
    const set = new Set();
    for (const r of ranges) {
      const a = Math.max(1, Math.min(r.from, r.to)), b = Math.min(maxId, Math.max(r.from, r.to));
      for (let i = a; i <= b; i++) set.add(i);
    }
    return [...set].sort((x, y) => x - y);
  }
  /** Valida un rango; devuelve mensaje de error o null. */
  function validateRange(from, to, maxId) {
    if (!Number.isInteger(from) || !Number.isInteger(to)) return 'Ingresa números enteros.';
    if (from < 1 || to < 1 || from > maxId || to > maxId) return `Los números deben estar entre 1 y ${maxId}.`;
    if (from > to) return 'El número inicial no puede ser mayor que el final.';
    return null;
  }
  /** Fisher–Yates con RNG inyectable (para pruebas). */
  function shuffle(arr, rng = Math.random) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  /** Construye la lista de IDs del examen según la configuración. */
  function buildSelection(bank, cfg, ctx = {}, rng = Math.random) {
    const all = bank.map(q => q.id);
    let pool;
    switch (cfg.source) {
      case 'all': pool = all; break;
      case 'random': pool = shuffle(all, rng).slice(0, cfg.count); break;
      case 'ranges': pool = mergeRanges(cfg.ranges || [], Math.max(...all)); break;
      case 'category': pool = shuffle(bank.filter(q => q.cat === cfg.category).map(q => q.id), rng).slice(0, cfg.count); break;
      case 'domain': pool = shuffle(bank.filter(q => q.d === +cfg.domain).map(q => q.id), rng).slice(0, cfg.count); break;
      case 'incorrect': pool = (ctx.incorrect || []).slice(); break;
      case 'favorites': pool = (ctx.favorites || []).slice(); break;
      case 'custom': pool = (cfg.ids || []).slice(); break;
      default: pool = all;
    }
    pool = [...new Set(pool)].filter(id => all.includes(id));
    if (['all', 'ranges', 'incorrect', 'favorites'].includes(cfg.source) && cfg.limit && pool.length > cfg.count) {
      pool = cfg.questionOrder === 'random' ? shuffle(pool, rng).slice(0, cfg.count) : pool.slice(0, cfg.count);
    }
    if (cfg.questionOrder === 'random' || cfg.mode === 'challenge') pool = shuffle(pool, rng);
    else pool.sort((a, b) => a - b);
    return pool;
  }
  /** ¿La respuesta es correcta? Crédito completo solo si el conjunto coincide exactamente. */
  function isCorrect(q, selected) {
    if (!selected || !selected.length) return false;
    const s = new Set(selected), c = new Set(q.ans);
    if (s.size !== c.size) return false;
    for (const k of c) if (!s.has(k)) return false;
    return true;
  }
  /** Calcula el resultado de un intento. */
  function score(questions, answers, cfg) {
    let correct = 0, wrong = 0, unanswered = 0;
    const perDomain = {}, perCat = {}, detail = [];
    for (const q of questions) {
      const sel = answers[q.id] || [];
      const st = !sel.length ? 'unanswered' : isCorrect(q, sel) ? 'correct' : 'wrong';
      if (st === 'correct') correct++; else if (st === 'wrong') wrong++; else unanswered++;
      for (const [map, key] of [[perDomain, q.d], [perCat, q.cat]]) {
        map[key] = map[key] || { total: 0, correct: 0 };
        map[key].total++; if (st === 'correct') map[key].correct++;
      }
      detail.push({ id: q.id, st, sel });
    }
    const n = questions.length, pts = +cfg.points || 1;
    const percent = n ? Math.round((correct / n) * 1000) / 10 : 0;
    const answered = correct + wrong;
    const accuracy = answered ? Math.round((correct / answered) * 1000) / 10 : 0;
    return { n, correct, wrong, unanswered, percent, accuracy, score: correct * pts, maxScore: n * pts,
      passPct: +cfg.passPct, passed: percent >= +cfg.passPct, perDomain, perCat, detail };
  }
  /** Puntos de Challenge Mode: base + bonus por racha + bonus por tiempo restante (si aprueba). */
  function challengePoints(result, remainingSec, totalSec) {
    let streak = 0, best = 0, bonus = 0;
    for (const d of result.detail) {
      if (d.st === 'correct') { streak++; best = Math.max(best, streak); if (streak >= 3) bonus += 5; } else streak = 0;
    }
    const base = result.correct * 100;
    const time = result.passed && totalSec ? Math.round((remainingSec / totalSec) * 300) : 0;
    return { base, streakBonus: bonus, timeBonus: time, total: base + bonus + time, bestStreak: best };
  }
  return { mergeRanges, validateRange, shuffle, buildSelection, isCorrect, score, challengePoints };
})();
if (typeof module !== 'undefined') module.exports = Engine;
