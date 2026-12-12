// Numeric checks for js/linalg.js. Run: node tests/check.js
"use strict";
const L = require("../js/linalg.js");

let fails = 0;
function check(name, ok, detail) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  (" + detail + ")" : ""}`);
  if (!ok) fails++;
}

const r = L.rng(1);
const N = 10000;
let idem = 0, sym = 0, tr = 0, pn = 0, hmax = 0, perp = 0, again = 0;
for (let k = 0; k < N; k++) {
  const n = L.unitFromAngles(Math.acos(2 * r() - 1), 2 * Math.PI * r());
  const P = L.projector(n);
  idem = Math.max(idem, L.maxAbsDiff(L.matMul(P, P), P));                            // eq. ch2-idem
  sym = Math.max(sym, L.maxAbsDiff(P, P.map((row, i) => row.map((_, j) => P[j][i])))); // P symmetric
  tr = Math.max(tr, Math.abs(L.trace(P) - 2));                                        // two dimensions kept
  pn = Math.max(pn, L.norm(L.matVec(P, n)));                                          // depth along n zeroed
  const b = L.planeBasis(n), h = L.inducedMetric(b, L.DELTA);                         // eq. ch2-gamma, g = delta
  hmax = Math.max(hmax, Math.abs(h[0][0] - 1), Math.abs(h[1][1] - 1), Math.abs(h[0][1]), Math.abs(h[1][0]));
  const x = [r() * 20 - 10, r() * 20 - 10, r() * 20 - 10], rp = L.matVec(P, x);
  perp = Math.max(perp, Math.abs(L.dot(rp, n)));                                      // r_perp lies in the plane
  again = Math.max(again, L.norm(L.sub(L.matVec(P, rp), rp)));                        // second pass changes nothing
}
check("P^2 = P over " + N + " random lines of sight", idem < 1e-14, "max " + idem.toExponential(1));
check("P is symmetric", sym === 0);
check("trace P = 2", tr < 1e-14, "max dev " + tr.toExponential(1));
check("P n = 0", pn < 1e-14, "max " + pn.toExponential(1));
check("r_perp . n = 0", perp < 1e-12, "max " + perp.toExponential(1));
check("P(P x) = P x", again < 1e-12, "max " + again.toExponential(1));
check("induced two-metric h_ab = delta_ab (flat, axes at 90 deg)", hmax < 1e-14, "max dev " + hmax.toExponential(1));

// Values are always drawn from A = {-1, 0, +1}
const rv = L.rng(5), seen = new Set();
for (let k = 0; k < 1000; k++) seen.add(L.A[Math.floor(rv() * 3)]);
check("value draws stay in {-1, 0, +1}", [...seen].every(v => L.A.includes(v)) && seen.size === 3);

// Causally related writes arrive in write order for any observer (triangle inequality under c = 1).
const re = L.rng(9);
let bad = 0, tested = 0;
for (let k = 0; k < 20000; k++) {
  const xa = [re() * 20 - 10, re() * 20 - 10, re() * 20 - 10], ta = re() * 30;
  const xb = [re() * 20 - 10, re() * 20 - 10, re() * 20 - 10], tb = ta + re() * 30;
  if (tb - ta < L.norm(L.sub(xb, xa))) continue;
  const o = L.scale(L.unitFromAngles(Math.acos(2 * re() - 1), 2 * Math.PI * re()), 30);
  tested++;
  if (tb + L.norm(L.sub(o, xb)) < ta + L.norm(L.sub(o, xa)) - 1e-12) bad++;
}
check("causally related pairs arrive in write order (" + tested + " pairs)", bad === 0);

console.log(fails ? `\n${fails} check(s) failed` : "\nall checks passed");
process.exit(fails ? 1 : 0);
