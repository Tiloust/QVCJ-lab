const QS = (() => {
  const sum = a => a.reduce((x, y) => x + y, 0);
  const mean = a => sum(a) / a.length;
  const variance = a => { const m = mean(a); return sum(a.map(x => (x - m) ** 2)) / (a.length - 1); };
  const sd = a => Math.sqrt(variance(a));
  const quantile = (a, q) => { const s = [...a].sort((x, y) => x - y), p = (s.length - 1) * q, i = Math.floor(p);
    return s[i] + (s[Math.min(i + 1, s.length - 1)] - s[i]) * (p - i); };
  const median = a => quantile(a, .5);
  const iqr = a => quantile(a, .75) - quantile(a, .25);

  function lgamma(x) { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, .1208650973866179e-2, -.5395239384953e-5];
    let y = x, t = x + 5.5; t -= (x + .5) * Math.log(t); let s = 1.000000000190015;
    for (let j = 0; j < 6; j++) s += c[j] / ++y; return -t + Math.log(2.5066282746310005 * s / x); }
  function betacf(a, b, x) { let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < 1e-30) d = 1e-30; d = 1 / d; let h = d;
    for (let m = 1; m <= 200; m++) { let m2 = 2 * m, aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + aa / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d;
      const del = d * c; h *= del; if (Math.abs(del - 1) < 3e-12) break; } return h; }
  function ibeta(x, a, b) { if (x <= 0) return 0; if (x >= 1) return 1;
    const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b; }
  const tTwoSided = (t, df) => ibeta(df / (df + t * t), df / 2, .5);
  function normCdf(z) { const t = 1 / (1 + .2316419 * Math.abs(z)), d = .3989423 * Math.exp(-z * z / 2);
    const p = d * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return z > 0 ? 1 - p : p; }
  const pNormTwo = z => 2 * (1 - normCdf(Math.abs(z)));

  function rank(vals) { const idx = vals.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]), r = new Array(vals.length); let tieTerm = 0;
    for (let i = 0; i < idx.length;) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++;
      const rk = (i + j) / 2 + 1; for (let k = i; k <= j; k++) r[idx[k][1]] = rk;
      const t = j - i + 1; tieTerm += t ** 3 - t; i = j + 1; }
    return { r, tieTerm }; }

  function pairedT(x, y) { const d = x.map((v, i) => y[i] - v), n = d.length, m = mean(d), s = sd(d);
    const t = m / (s / Math.sqrt(n)); return { test: "Student apparié", n, meanDiff: m, t, df: n - 1, p: tTwoSided(t, n - 1), d: m / s }; }
  function wilcoxon(x, y) { const d = x.map((v, i) => y[i] - v).filter(v => v !== 0), n = d.length;
    if (n < 6) return { test: "Wilcoxon", n, p: NaN, note: "n<6" };
    const { r, tieTerm } = rank(d.map(Math.abs)); let Wp = 0; d.forEach((v, i) => { if (v > 0) Wp += r[i]; });
    const mu = n * (n + 1) / 4, sg = Math.sqrt(n * (n + 1) * (2 * n + 1) / 24 - tieTerm / 48);
    const z = (Wp - mu - Math.sign(Wp - mu) * .5) / sg; return { test: "Wilcoxon", n, W: Wp, z, p: pNormTwo(z) }; }
  function welch(a, b) { const na = a.length, nb = b.length, va = variance(a), vb = variance(b), se = Math.sqrt(va / na + vb / nb);
    const t = (mean(a) - mean(b)) / se, df = (va / na + vb / nb) ** 2 / ((va / na) ** 2 / (na - 1) + (vb / nb) ** 2 / (nb - 1));
    const sp = Math.sqrt(((na - 1) * va + (nb - 1) * vb) / (na + nb - 2));
    return { test: "Welch", na, nb, t, df, p: tTwoSided(t, df), d: (mean(a) - mean(b)) / sp }; }
  function mannWhitney(a, b) { const na = a.length, nb = b.length, { r, tieTerm } = rank([...a, ...b]);
    const R1 = sum(r.slice(0, na)), U1 = R1 - na * (na + 1) / 2, N = na + nb, mu = na * nb / 2;
    const sg = Math.sqrt(na * nb / 12 * (N + 1 - tieTerm / (N * (N - 1)))), z = (U1 - mu - Math.sign(U1 - mu) * .5) / sg;
    return { test: "Mann-Whitney U", na, nb, U: Math.min(U1, na * nb - U1), z, p: pNormTwo(z) }; }
  function cronbach(M) { const k = M[0].length, cols = [...Array(k)].map((_, j) => M.map(r => r[j]));
    const tot = M.map(sum); return k / (k - 1) * (1 - sum(cols.map(variance)) / variance(tot)); }
  function describe(a) { return { n: a.length, mean: mean(a), sd: sd(a), median: median(a), iqr: iqr(a),
    low: a.filter(v => v <= 4).length, mid: a.filter(v => v >= 5 && v <= 7).length, high: a.filter(v => v >= 8).length }; }

  function flagLowEngagement(rows, items, minSec = 15) { const seen = new Set();
    return rows.map(r => { const v = items.map(k => r[k]).filter(x => x != null), flags = [];
      if (v.length && v.every(x => x === v[0])) flags.push("straight-lining");
      if (r.durationSec != null && r.durationSec < minSec) flags.push("trop rapide");
      const key = r.codeHash + "|" + r.time; if (seen.has(key)) flags.push("doublon"); seen.add(key);
      return { ...r, flags }; }); }

  function pair(rows, a = "T0", b = "T1") { const A = new Map(), B = new Map();
    rows.forEach(r => { if (!r.codeHash) return; if (r.time === a) A.set(r.codeHash, r); if (r.time === b) B.set(r.codeHash, r); });
    const pairs = [...A.keys()].filter(k => B.has(k)).map(k => [A.get(k), B.get(k)]);
    return { pairs, retention: A.size ? pairs.length / A.size : 0, nA: A.size, nB: B.size }; }

  return { mean, sd, median, iqr, describe, pairedT, wilcoxon, welch, mannWhitney, cronbach, flagLowEngagement, pair, quantile };
})();
