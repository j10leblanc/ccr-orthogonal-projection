/* CCR orthogonal projection — small linear-algebra core.
   Pure functions only, so the same file runs in the browser and in Node tests.
   Units: Planck units, c = 1, lengths in l_P, times in t_P. */
(function (root) {
  "use strict";

  const A = [-1, 0, 1]; // Ch. 3, eq. ch3-alphabet: the value set {-1, 0, +1}

  // Unit line of sight from polar angle theta and azimuth phi (radians).
  function unitFromAngles(theta, phi) {
    return [Math.sin(theta) * Math.cos(phi), Math.sin(theta) * Math.sin(phi), Math.cos(theta)];
  }

  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function scale(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function norm(a) { return Math.sqrt(dot(a, a)); }
  function normalize(a) { const n = norm(a); return scale(a, 1 / n); }
  function cross(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }

  // Ch. 2, eq. ch2-P: P_ij = delta_ij - n_i n_j
  function projector(n) {
    const P = [];
    for (let i = 0; i < 3; i++) {
      P.push([]);
      for (let j = 0; j < 3; j++) P[i].push((i === j ? 1 : 0) - n[i] * n[j]);
    }
    return P;
  }

  function matMul(X, Y) {
    const Z = [];
    for (let i = 0; i < X.length; i++) {
      Z.push([]);
      for (let j = 0; j < Y[0].length; j++) {
        let s = 0;
        for (let k = 0; k < Y.length; k++) s += X[i][k] * Y[k][j];
        Z[i].push(s);
      }
    }
    return Z;
  }

  function matVec(M, v) { return M.map(row => row[0] * v[0] + row[1] * v[1] + row[2] * v[2]); }

  function maxAbsDiff(X, Y) {
    let m = 0;
    for (let i = 0; i < X.length; i++)
      for (let j = 0; j < X[0].length; j++) m = Math.max(m, Math.abs(X[i][j] - Y[i][j]));
    return m;
  }

  function trace(M) { let s = 0; for (let i = 0; i < M.length; i++) s += M[i][i]; return s; }

  // Orthonormal basis (e1, e2) of the plane orthogonal to n: the rendered surface's own axes.
  function planeBasis(n) {
    // Helper "up" axis: world z, unless n is close to z; then world x. Gram–Schmidt after.
    const h = Math.abs(n[2]) < 0.95 ? [0, 0, 1] : [1, 0, 0];
    const e2 = normalize(sub(h, scale(n, dot(h, n))));
    const e1 = normalize(cross(e2, n));
    return { e1, e2 };
  }

  // Ch. 2, eq. ch2-gamma: h_ab = P_a^i P_b^j g_ij, written in the plane basis (e1, e2).
  function inducedMetric(basis, g) {
    const E = [basis.e1, basis.e2];
    const h = [[0, 0], [0, 0]];
    for (let a = 0; a < 2; a++)
      for (let b = 0; b < 2; b++) {
        let s = 0;
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) s += E[a][i] * E[b][j] * g[i][j];
        h[a][b] = s;
      }
    return h;
  }

  const DELTA = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

  // Coordinates of a vector in the plane basis: (r_perp . e1, r_perp . e2)
  function toPlane(v, basis) { return [dot(v, basis.e1), dot(v, basis.e2)]; }

  // Seeded generator (mulberry32) so every run of the page is reproducible.
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Past-cone test: a write at (tw, xw) is visible at (t, x) only if c (t - tw) >= |x - xw|.
  function onPastCone(t, x, tw, xw) { return t - tw >= norm(sub(x, xw)) - 1e-12; }

  const api = {
    A, unitFromAngles, dot, sub, add, scale, norm, normalize, cross,
    projector, matMul, matVec, maxAbsDiff, trace, planeBasis, inducedMetric,
    DELTA, toPlane, rng, onPastCone,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.CCR = api;
})(typeof self !== "undefined" ? self : this);
