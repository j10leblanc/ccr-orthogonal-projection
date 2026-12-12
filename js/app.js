/* CCR orthogonal projection — page logic. Depends on js/linalg.js (global CCR). */
(function () {
  "use strict";
  const L = CCR;
  const css = getComputedStyle(document.documentElement);
  const C = name => css.getPropertyValue(name).trim();
  const COL = {
    ink: C("--ink"), ink2: C("--ink2"), line: C("--line"), surface: C("--surface"),
    neg: C("--neg"), pos: C("--pos"), zero: C("--zero"), open: C("--open"),
    A: C("--frameA"), B: C("--frameB"), proj: C("--proj"), plane: C("--plane"),
  };
  const valColor = v => (v === -1 ? COL.neg : v === 1 ? COL.pos : COL.zero);
  const valGlyph = v => (v === -1 ? "−" : v === 1 ? "+" : "0");
  const valText = v => (v === -1 ? "−1" : v === 1 ? "+1" : "0");
  const deg = Math.PI / 180;
  const $ = id => document.getElementById(id);

  /* ---------- canvas + tooltip helpers ---------- */
  function fit(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx, w, h };
  }
  const tip = $("tip");
  function showTip(html, x, y) {
    tip.innerHTML = html; tip.hidden = false;
    const r = tip.getBoundingClientRect();
    let px = x + 14, py = y + 14;
    if (px + r.width > window.innerWidth - 8) px = x - r.width - 14;
    if (py + r.height > window.innerHeight - 8) py = y - r.height - 14;
    tip.style.left = px + "px"; tip.style.top = py + "px";
  }
  function hideTip() { tip.hidden = true; }

  function arrow(ctx, a, b, color, width, head) {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    if (len < 2) return;
    const ux = dx / len, uy = dy / len, hs = head || 9;
    ctx.beginPath();
    ctx.moveTo(b[0], b[1]);
    ctx.lineTo(b[0] - ux * hs - uy * hs * 0.45, b[1] - uy * hs + ux * hs * 0.45);
    ctx.lineTo(b[0] - ux * hs + uy * hs * 0.45, b[1] - uy * hs - ux * hs * 0.45);
    ctx.closePath(); ctx.fill();
  }
  function label(ctx, text, x, y, color, align, size) {
    ctx.fillStyle = color || COL.ink2; ctx.font = (size || 12) + "px system-ui, sans-serif";
    ctx.textAlign = align || "left"; ctx.textBaseline = "middle"; ctx.fillText(text, x, y);
  }
  function valueDot(ctx, x, y, r, v, ringColor) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fillStyle = valColor(v); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = ringColor || COL.surface; ctx.stroke();
    if (r >= 6) label(ctx, valGlyph(v), x, y + 0.5, "#111", "center", Math.round(r * 1.3));
  }

  /* ---------- 3D orthographic view with drag-rotate ---------- */
  function View3D(canvas, yaw, pitch, extent, onChange) {
    this.canvas = canvas; this.yaw = yaw; this.pitch = pitch; this.extent = extent;
    let drag = null;
    canvas.addEventListener("pointerdown", e => { drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointermove", e => {
      if (!drag) return;
      this.yaw += (e.clientX - drag[0]) * 0.01;
      this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch + (e.clientY - drag[1]) * 0.01));
      drag = [e.clientX, e.clientY]; onChange();
    });
    canvas.addEventListener("pointerup", () => { drag = null; });
  }
  View3D.prototype.begin = function () {
    const f = fit(this.canvas);
    this.ctx = f.ctx; this.w = f.w; this.h = f.h;
    this.s = 0.46 * Math.min(f.w, f.h) / this.extent;
    return this.ctx;
  };
  View3D.prototype.P = function (p) {
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    const x1 = cy * p[0] - sy * p[1], y1 = sy * p[0] + cy * p[1], z1 = p[2];
    const y2 = y1 * cp - z1 * sp, z2 = y1 * sp + z1 * cp;
    return [this.w / 2 + x1 * this.s, this.h / 2 - z2 * this.s, y2];
  };
  View3D.prototype.axes = function (len) {
    const ctx = this.ctx, O = this.P([0, 0, 0]);
    [["x₁", [len, 0, 0]], ["x₂", [0, len, 0]], ["x₃", [0, 0, len]]].forEach(([n, v]) => {
      const a = this.P(L.scale(v, -1)), b = this.P(v);
      ctx.strokeStyle = "#3a3a3a"; ctx.lineWidth = 1; ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      label(ctx, n, b[0] + 4, b[1] - 6, "#6a6a6a");
    });
    return O;
  };

  /* ---------- tabs ---------- */
  const redraw = {};
  document.querySelectorAll(".tabs button").forEach(btn => btn.addEventListener("click", () => {
    document.querySelectorAll(".tabs button").forEach(b => b.setAttribute("aria-selected", b === btn));
    document.querySelectorAll(".stage").forEach(s => { s.hidden = s.id !== btn.dataset.tab; });
    hideTip();
    (redraw[btn.dataset.tab] || (() => {}))();
  }));
  window.addEventListener("resize", () => Object.values(redraw).forEach(f => f()));

  const fmt = (x, d) => {
    const s = (Math.abs(x) < 0.5 * Math.pow(10, -(d === undefined ? 3 : d)) ? 0 : x).toFixed(d === undefined ? 3 : d);
    return s.startsWith("-") ? "−" + s.slice(1) : s;
  };
  const sci = x => (x === 0 ? "0" : x.toExponential(1).replace("-", "−"));
  function bindRange(id, outFmt, onInput) {
    const el = $(id), out = $("o-" + id);
    const upd = () => { out.textContent = outFmt(+el.value); };
    el.addEventListener("input", () => { upd(); onInput(); });
    upd();
    return el;
  }

  /* =====================================================================
     STAGE 1 — the projector
     ===================================================================== */
  const S1 = { apply: 0 };
  const v1 = new View3D($("c1"), -0.55, 0.32, 6.5, () => draw1());
  const th1 = bindRange("th1", v => v + "°", () => { S1.apply = 0; draw1(); });
  const ph1 = bindRange("ph1", v => v + "°", () => { S1.apply = 0; draw1(); });
  const xs = ["x1", "x2", "x3"].map(id => bindRange(id, v => fmt(v, 1), () => { S1.apply = 0; draw1(); }));
  $("applyP").addEventListener("click", () => { S1.apply++; draw1(); });
  $("resetP").addEventListener("click", () => {
    th1.value = 50; ph1.value = 0; xs[0].value = -1; xs[1].value = 3; xs[2].value = 4; S1.apply = 0;
    [th1, ph1, ...xs].forEach(el => el.dispatchEvent(new Event("input")));
  });

  function draw1() {
    const n = L.unitFromAngles(+th1.value * deg, +ph1.value * deg);
    const x = xs.map(el => +el.value);
    const P = L.projector(n), P2 = L.matMul(P, P);
    const basis = L.planeBasis(n);
    const r = L.matVec(P, x);
    let rk = r.slice();
    for (let k = 0; k < S1.apply; k++) rk = L.matVec(P, rk);
    const drift = L.norm(L.sub(rk, r));
    const depth = L.dot(n, x);
    const h = L.inducedMetric(basis, L.DELTA);
    const angle = Math.acos(Math.max(-1, Math.min(1, h[0][1] / Math.sqrt(h[0][0] * h[1][1])))) / deg;

    const ctx = v1.begin(), V = v1.P.bind(v1);
    // plane orthogonal to n, with its own Cartesian grid (e1, e2)
    const half = 6, corner = (a, b) => V(L.add(L.scale(basis.e1, a), L.scale(basis.e2, b)));
    ctx.fillStyle = COL.plane; ctx.globalAlpha = 0.55;
    ctx.beginPath();
    [[-half, -half], [half, -half], [half, half], [-half, half]].forEach((c, i) => {
      const p = corner(c[0], c[1]); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]);
    });
    ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = "#3b5466"; ctx.lineWidth = 1;
    for (let g = -half; g <= half; g++) {
      let a = corner(g, -half), b = corner(g, half);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      a = corner(-half, g); b = corner(half, g);
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
    v1.axes(6);
    const O = V([0, 0, 0]);
    arrow(ctx, O, corner(3, 0), "#8fb3cc", 2, 7); label(ctx, "e₁", corner(3.4, 0)[0], corner(3.4, 0)[1], "#8fb3cc");
    arrow(ctx, O, corner(0, 3), "#8fb3cc", 2, 7); label(ctx, "e₂", corner(0, 3.4)[0], corner(0, 3.4)[1], "#8fb3cc");
    // right-angle mark where e1 and e2 meet
    const q1 = corner(0.6, 0), q2 = corner(0.6, 0.6), q3 = corner(0, 0.6);
    ctx.strokeStyle = "#8fb3cc"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]); ctx.lineTo(q3[0], q3[1]); ctx.stroke();

    // depth component (zeroed), x, r_perp, n
    const X = V(x), R = V(r);
    ctx.setLineDash([5, 5]); ctx.strokeStyle = COL.ink2; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(X[0], X[1]); ctx.lineTo(R[0], R[1]); ctx.stroke(); ctx.setLineDash([]);
    arrow(ctx, O, R, COL.proj, 2.5); label(ctx, "r⊥ = Px", R[0] - 10, R[1] - 2, COL.proj, "right");
    arrow(ctx, O, X, COL.ink, 2); label(ctx, "x", X[0] + 8, X[1] - 8, COL.ink);
    const N = V(L.scale(n, 4.5));
    arrow(ctx, O, N, COL.A, 2.5); label(ctx, "n̂", N[0] + 8, N[1] - 6, COL.A, "left", 14);
    ctx.beginPath(); ctx.arc(R[0], R[1], 4, 0, 7); ctx.fillStyle = COL.proj; ctx.fill();

    const m = M => M.map(row => row.map(v => fmt(v, 3).padStart(7)).join(" ")).join("\n");
    const e = L.maxAbsDiff(P2, P), Pn = L.norm(L.matVec(P, n)), rp = L.toPlane(r, basis);
    $("readout1").innerHTML = `<table>
      <tr><td>n̂</td><td>(${n.map(v => fmt(v)).join(", ")})</td></tr>
      <tr><td colspan="2">P = δ − n̂n̂ᵀ<div class="mat">${m(P)}</div></td></tr>
      <tr><td>max |P² − P| (idempotence)</td><td class="${e < 1e-12 ? "ok" : ""}">${sci(e)}</td></tr>
      <tr><td>trace P (dimensions kept)</td><td>${fmt(L.trace(P))}</td></tr>
      <tr><td>|P n̂| (line of sight zeroed)</td><td class="${Pn < 1e-12 ? "ok" : ""}">${sci(Pn)}</td></tr>
      <tr><td>depth n̂·x (zeroed)</td><td>${fmt(depth, 2)} ℓ<sub>P</sub></td></tr>
      <tr><td>r⊥ on the surface (e₁, e₂)</td><td>(${fmt(rp[0], 2)}, ${fmt(rp[1], 2)}) ℓ<sub>P</sub></td></tr>
      <tr><td>P applied ${1 + S1.apply}×: change in r⊥</td><td class="${drift < 1e-12 ? "ok" : ""}">${sci(drift)}</td></tr>
      <tr><td colspan="2">induced two-metric h<sub>ab</sub> = P<sub>a</sub><sup>i</sup>P<sub>b</sub><sup>j</sup>δ<sub>ij</sub><div class="mat">${m(h)}</div></td></tr>
      <tr><td>angle between e₁ and e₂</td><td class="${Math.abs(angle - 90) < 1e-9 ? "ok" : ""}">${angle.toFixed(3)}°</td></tr>
    </table>`;
  }
  redraw.t1 = draw1;

  /* =====================================================================
     STAGE 2 — a series of writes on one surface
     ===================================================================== */
  const G = 33, MID = 16, R0 = 9, RMAX = 16, DT = 2; // grid cells, start radius, max radius, write step (t_P)
  const S2 = {};
  let rnd2;
  const wps = bindRange("wps", v => v, () => {});
  const rimk = bindRange("rimk", v => v, () => {});
  let clickMode = "write", clickVal = "r";
  $("clickmode").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    clickMode = b.dataset.m; $("clickmode").querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
  });
  $("clickval").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    clickVal = b.dataset.v; $("clickval").querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b));
  });

  function cellPos(i, j) { return [(i - MID) * 2, (j - MID) * 2]; } // l_P; one PCU is 2 l_P on a side
  function reset2() {
    rnd2 = L.rng(20261212);
    S2.t = 0; S2.steps = 0; S2.rAct = R0; S2.writes = []; S2.hist = []; S2.Rmono = true;
    S2.cells = [];
    for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
      const exists = Math.hypot(i - MID, j - MID) <= R0;
      S2.cells.push({ i, j, exists, initial: exists, val: null, hist: [], reached: false });
    }
    S2.playing = false; $("play2").textContent = "Play";
    msg2("", false);
    record2(); draw2();
  }
  const cellAt = (i, j) => S2.cells[i * G + j];
  const drawVal = () => L.A[Math.floor(rnd2() * 3)];
  function write2(c, v, how) {
    const first = c.val === null;
    c.val = v; c.hist.push({ t: S2.t, v }); c.reached = true;
    S2.writes.push({ t: S2.t, i: c.i, j: c.j, v, first, how });
  }
  function counts2() {
    let exist = 0, fin = 0, open0 = 0, open = 0;
    for (const c of S2.cells) {
      if (!c.exists) continue;
      exist++;
      if (c.val === null) { open++; if (c.initial) open0++; } else fin++;
    }
    return { exist, fin, open, open0 };
  }
  function record2() {
    const k = counts2();
    const prev = S2.hist[S2.hist.length - 1];
    if (prev && k.open0 > prev.open0) S2.Rmono = false;
    S2.hist.push({ t: S2.t, open: k.open, open0: k.open0, fin: k.fin, W: S2.writes.length });
  }
  function updateReach2() {
    for (const c of S2.cells) {
      if (!c.exists || c.reached) continue;
      const p = cellPos(c.i, c.j);
      for (let k = S2.writes.length - 1; k >= 0; k--) {
        const w = S2.writes[k];
        if (S2.t - w.t >= Math.hypot(p[0] - (w.i - MID) * 2, p[1] - (w.j - MID) * 2) - 1e-9) { c.reached = true; break; }
      }
    }
  }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd2() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function step2() {
    if (!S2.writes.length) { write2(cellAt(MID, MID), drawVal(), "seed"); msg2("Seed write placed at the centre at t = 0.", false); }
    S2.t += DT; S2.steps++;
    if ($("rim2").checked && S2.steps % +rimk.value === 0 && S2.rAct < RMAX) {
      const k = counts2(), saturated = k.fin === k.exist;
      S2.rAct++;
      for (const c of S2.cells) {
        if (c.exists || Math.hypot(c.i - MID, c.j - MID) > S2.rAct) continue;
        c.exists = true;
        if (saturated) write2(c, drawVal(), "rim, forced on arrival");
      }
    }
    updateReach2();
    const eligible = shuffle(S2.cells.filter(c => c.exists && c.val === null && c.reached));
    eligible.slice(0, +wps.value).forEach(c => write2(c, drawVal(), "auto"));
    if ($("later2").checked) {
      const fin = shuffle(S2.cells.filter(c => c.exists && c.val !== null && c.hist[c.hist.length - 1].t < S2.t));
      fin.slice(0, Math.max(1, Math.floor(+wps.value / 2))).forEach(c => write2(c, drawVal(), "later state"));
    }
    record2(); draw2();
  }
  function msg2(text, refused) { const m = $("msg2"); m.textContent = text; m.className = "msg" + (refused ? " refused" : ""); }

  function geom2() {
    const cv = $("c2"), w = cv.clientWidth, h = cv.clientHeight;
    const cs = Math.min(w, h) / G;
    return { cs, ox: (w - cs * G) / 2, oy: (h - cs * G) / 2 };
  }
  function draw2() {
    const { ctx, w, h } = fit($("c2"));
    const { cs, ox, oy } = geom2();
    const cx = ox + (MID + 0.5) * cs, cy = oy + (MID + 0.5) * cs;
    // rim of the patch
    ctx.setLineDash([4, 6]); ctx.strokeStyle = "#3d3d3d"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, cy, (S2.rAct + 0.5) * cs, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    for (const c of S2.cells) {
      if (!c.exists) continue;
      const x = ox + c.i * cs, y = oy + (G - 1 - c.j) * cs, pad = Math.max(1, cs * 0.08);
      if (c.val === null) {
        ctx.strokeStyle = c.reached ? "#6a6a6a" : COL.open; ctx.lineWidth = 1;
        ctx.strokeRect(x + pad + 0.5, y + pad + 0.5, cs - 2 * pad - 1, cs - 2 * pad - 1);
      } else {
        ctx.fillStyle = valColor(c.val);
        ctx.beginPath(); ctx.roundRect(x + pad, y + pad, cs - 2 * pad, cs - 2 * pad, Math.min(3, cs * 0.15)); ctx.fill();
        if (cs >= 15) label(ctx, valGlyph(c.val), x + cs / 2, y + cs / 2 + 0.5, "#111", "center", Math.round(cs * 0.55));
        if (c.hist[c.hist.length - 1].t === S2.t) {
          ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.5;
          ctx.strokeRect(x + pad - 0.5, y + pad - 0.5, cs - 2 * pad + 1, cs - 2 * pad + 1);
        }
      }
    }
    // past cones of recent writes: radius c (t - t_w), in l_P -> cells of 2 l_P
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, (S2.rAct + 0.5) * cs, 0, 7); ctx.clip();
    const recent = S2.writes.filter(wr => S2.t - wr.t <= 20 && wr.first).slice(-40);
    for (const wr of recent) {
      const age = S2.t - wr.t; if (age <= 0) continue;
      ctx.strokeStyle = `rgba(140,180,200,${0.5 * (1 - age / 21)})`; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(ox + (wr.i + 0.5) * cs, oy + (G - 1 - wr.j + 0.5) * cs, (age / 2) * cs, 0, 7); ctx.stroke();
    }
    ctx.restore();
    // scale bar
    label(ctx, "1 PCU = 2ℓ_P × 2ℓ_P", ox + 4, h - 10, COL.ink2);

    const k = counts2();
    const sat = k.fin === k.exist && k.exist > 0;
    const b = $("banner2");
    b.hidden = !sat;
    if (sat) b.textContent = "Every PCU in this patch is forced: ρ_fin = σ_LB, ρ_res = 0. That is a saturated surface, an event horizon (Ch. 6, 23). Its entropy is k_B per finished PCU. No operation reopens these units. With rim generation on, new rim PCUs now arrive forced.";
    const firstWrites = S2.writes.filter(x => x.first).length;
    $("readout2").innerHTML = `<table>
      <tr><td>t</td><td>${S2.t} t<sub>P</sub> (${S2.steps} steps of 2 t<sub>P</sub>)</td></tr>
      <tr><td>PCUs in the patch (area ${k.exist}·4ℓ<sub>P</sub>²)</td><td>${k.exist}</td></tr>
      <tr><td>writes made (action ${S2.writes.length} ħ)</td><td>${S2.writes.length}</td></tr>
      <tr><td>of which new states of finished PCUs</td><td>${S2.writes.length - firstWrites}</td></tr>
      <tr><td>finished PCUs (record entropy S = N·k<sub>B</sub>)</td><td>${k.fin}</td></tr>
      <tr><td>open PCUs, all units: R</td><td>${k.open}</td></tr>
      <tr><td>open PCUs, starting units: R₀</td><td>${k.open0}</td></tr>
      <tr><td>dR₀/dt ≤ 0 on the starting set</td><td class="${S2.Rmono ? "ok" : ""}">${S2.Rmono ? "holds" : "violated"}</td></tr>
      <tr><td>ρ_fin / σ_LB</td><td>${fmt(k.fin / k.exist, 3)}</td></tr>
    </table>`;
    drawChart2();
  }

  function drawChart2() {
    const cv = $("chart2"), { ctx, w, h } = fit(cv);
    const H = S2.hist, padL = 38, padR = 118, padT = 22, padB = 24;
    const tMax = Math.max(20, H[H.length - 1].t);
    const raw = Math.max(10, ...H.map(p => Math.max(p.open, p.fin))) / 4;
    const mag = Math.pow(10, Math.floor(Math.log10(raw))), stepY = [1, 2, 2.5, 5, 10].map(m => m * mag).find(v => v >= raw);
    const yMax = stepY * 4;
    const X = t => padL + (t / tMax) * (w - padL - padR), Y = v => padT + (1 - v / yMax) * (h - padT - padB);
    ctx.strokeStyle = COL.line; ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const v = stepY * i, y = Y(v);
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
      label(ctx, v, padL - 6, y, COL.ink2, "right", 11);
    }
    label(ctx, "PCUs", 2, 8, COL.ink2, "left", 11);
    label(ctx, "0", X(0), h - 10, COL.ink2, "center", 11);
    label(ctx, tMax + " t_P", X(tMax), h - 10, COL.ink2, "right", 11);
    const series = [
      ["open, all units (R)", "open", "#00a888"],
      ["open, starting units (R₀)", "open0", "#d28e05"],
      ["finished (S / k_B)", "fin", "#e24d8b"],
    ];
    const ends = [];
    for (const [name, key, col] of series) {
      ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath();
      H.forEach((p, i) => {
        const x = X(p.t), y = Y(p[key]);
        if (!i) ctx.moveTo(x, y); else { ctx.lineTo(x, Y(H[i - 1][key])); ctx.lineTo(x, y); }
      });
      ctx.stroke();
      ends.push({ y: Y(H[H.length - 1][key]), name: { open: "open, all units", open0: "open, starting", fin: "finished" }[key], col });
    }
    // direct end labels, nudged apart
    ends.sort((a, b) => a.y - b.y);
    for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 13) ends[i].y = ends[i - 1].y + 13;
    const lx = X(H[H.length - 1].t) + 6;
    ends.forEach(e => {
      ctx.fillStyle = e.col; ctx.fillRect(lx, e.y - 1, 8, 2);
      label(ctx, e.name, lx + 11, e.y, COL.ink2, "left", 11);
    });
    S2.chart = { X, Y, tMax, padL, padR, w, series };
  }
  $("chart2").addEventListener("pointermove", e => {
    if (!S2.chart) return;
    const r = e.target.getBoundingClientRect(), mx = e.clientX - r.left;
    const t = ((mx - S2.chart.padL) / (S2.chart.w - S2.chart.padL - S2.chart.padR)) * S2.chart.tMax;
    let p = S2.hist[0];
    for (const q of S2.hist) if (q.t <= t) p = q;
    showTip(`t = ${p.t} t<sub>P</sub><br>open, all units R: ${p.open}<br>open, starting units R₀: ${p.open0}<br>finished: ${p.fin}<br>writes: ${p.W}`, e.clientX, e.clientY);
  });
  $("chart2").addEventListener("pointerleave", hideTip);

  function cellFromEvent(e) {
    const r = $("c2").getBoundingClientRect(), { cs, ox, oy } = geom2();
    const i = Math.floor((e.clientX - r.left - ox) / cs), j = G - 1 - Math.floor((e.clientY - r.top - oy) / cs);
    if (i < 0 || j < 0 || i >= G || j >= G) return null;
    const c = cellAt(i, j); return c.exists ? c : null;
  }
  $("c2").addEventListener("click", e => {
    const c = cellFromEvent(e); if (!c) return;
    const p = cellPos(c.i, c.j), where = `PCU at (${p[0]}, ${p[1]}) ℓ_P`;
    if (clickMode === "reopen") {
      if (c.val === null) msg2(`${where} is already open.`, false);
      else msg2(`Refused. ${where} was forced at t = ${c.hist[0].t}. No operation reopens a forced PCU (Ch. 7); R on written units can only fall.`, true);
      return;
    }
    if (c.val !== null && c.hist[c.hist.length - 1].t === S2.t) {
      msg2(`Refused. ${where} was already written at t = ${S2.t}. A later state is a new write at a later t: press Step first.`, true);
      return;
    }
    const v = clickVal === "r" ? drawVal() : +clickVal;
    if (c.val === null) {
      write2(c, v, "click"); msg2(`${where} forced onto ${valText(v)} at t = ${S2.t}. R falls by one; the record gains one finished PCU.`, false);
    } else {
      const prev = c.hist[c.hist.length - 1];
      write2(c, v, "click, later state");
      msg2(`New write on ${where} at t = ${S2.t}, value ${valText(v)}. The write at t = ${prev.t} (${valText(prev.v)}) stays in the past. R is unchanged.`, false);
    }
    const last = S2.hist[S2.hist.length - 1], k = counts2();
    Object.assign(last, { open: k.open, open0: k.open0, fin: k.fin, W: S2.writes.length });
    draw2();
  });
  $("c2").addEventListener("pointermove", e => {
    const c = cellFromEvent(e); if (!c) { hideTip(); return; }
    const p = cellPos(c.i, c.j);
    const hist = c.hist.length ? c.hist.map(hh => `t = ${hh.t}: ${valText(hh.v)}`).join("<br>") : "no writes";
    showTip(`PCU at (${p[0]}, ${p[1]}) ℓ<sub>P</sub><br>${c.val === null ? (c.reached ? "open, an earlier write is on its past cone" : "open, no earlier write reaches it yet") : "finished, current value " + valText(c.val)}<br>${hist}`, e.clientX, e.clientY);
  });
  $("c2").addEventListener("pointerleave", hideTip);
  $("step2").addEventListener("click", step2);
  $("reset2").addEventListener("click", reset2);
  let timer2 = null;
  $("play2").addEventListener("click", () => {
    S2.playing = !S2.playing; $("play2").textContent = S2.playing ? "Pause" : "Play";
    clearInterval(timer2);
    if (S2.playing) timer2 = setInterval(() => { if (!$("t2").hidden) step2(); }, 280);
  });
  redraw.t2 = draw2;

  /* =====================================================================
     STAGE 3 — two frames, one ordered set of writes
     ===================================================================== */
  const LOBS = 24, K = 36, RBALL = 10, TW = 30;
  const S3 = { t: 0, seed: 7 };
  const v3 = new View3D($("c3"), -0.7, 0.35, 27, () => draw3());
  const t3s = bindRange("t3s", v => v.toFixed(1) + " tP", () => { S3.t = +t3s.value; draw3(); });
  const thA = bindRange("thA", v => v + "°", () => draw3());
  const phA = bindRange("phA", v => v + "°", () => draw3());
  const thB = bindRange("thB", v => v + "°", () => draw3());
  const phB = bindRange("phB", v => v + "°", () => draw3());

  function gen3() {
    const r = L.rng(S3.seed);
    const ev = [];
    while (ev.length < K) {
      const p = [(r() * 2 - 1) * RBALL, (r() * 2 - 1) * RBALL, (r() * 2 - 1) * RBALL];
      if (L.norm(p) > RBALL) continue;
      ev.push({ x: p, t: Math.round(r() * TW * 10) / 10, v: L.A[Math.floor(r() * 3)] });
    }
    ev.sort((a, b) => a.t - b.t);
    ev.forEach((e, k) => { e.k = k + 1; });
    S3.ev = ev;
    // Which writes can reach which: fixed by c alone (frame-independent).
    S3.pairs = [];
    for (let a = 0; a < K; a++) for (let b = a + 1; b < K; b++) {
      const dt = ev[b].t - ev[a].t, dx = L.norm(L.sub(ev[b].x, ev[a].x));
      S3.pairs.push({ a, b, causal: dt >= dx });
    }
    t3s.max = TW + LOBS + RBALL + 4;
  }
  function frame(th, ph) {
    const n = L.unitFromAngles(th * deg, ph * deg), basis = L.planeBasis(n), P = L.projector(n), o = L.scale(n, LOBS);
    const arr = S3.ev.map(e => e.t + L.norm(L.sub(o, e.x)));             // arrival on the observer's past cone
    const pts = S3.ev.map(e => L.toPlane(L.matVec(P, e.x), basis));       // r_perp in (e1, e2)
    return { n, basis, P, o, arr, pts };
  }

  function drawSurface(canvas, F, col, key) {
    const { ctx, w, h } = fit(canvas);
    const ext = 12;
    const sc = Math.min((w / 2 - 14) / ext, (h / 2 - 12) / ext);
    const cx = w / 2, cy = h / 2;
    ctx.strokeStyle = COL.line; ctx.lineWidth = 1;
    for (let g = -12; g <= 12; g += 4) {
      ctx.beginPath(); ctx.moveTo(cx + g * sc, cy - ext * sc); ctx.lineTo(cx + g * sc, cy + ext * sc); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - ext * sc, cy + g * sc); ctx.lineTo(cx + ext * sc, cy + g * sc); ctx.stroke();
    }
    ctx.strokeStyle = "#4a4a4a";
    ctx.beginPath(); ctx.moveTo(cx - ext * sc, cy); ctx.lineTo(cx + ext * sc, cy); ctx.moveTo(cx, cy - ext * sc); ctx.lineTo(cx, cy + ext * sc); ctx.stroke();
    label(ctx, "e₁", cx + ext * sc + 4, cy, COL.ink2);
    label(ctx, "e₂", cx + 4, cy - ext * sc + 2, COL.ink2);
    label(ctx, "grid: 4 ℓ_P", 6, h - 9, "#6a6a6a", "left", 11);
    let seen = 0;
    const hits = [];
    S3.ev.forEach((e, k) => {
      if (S3.t < F.arr[k]) return;
      seen++;
      const x = cx + F.pts[k][0] * sc, y = cy - F.pts[k][1] * sc;
      const fresh = S3.t - F.arr[k] < 1.5;
      if (fresh) { ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke(); }
      valueDot(ctx, x, y, 6.5, e.v);
      hits.push({ x, y, k });
    });
    label(ctx, `${seen} of ${K} writes on this past cone`, w - 6, 10, COL.ink2, "right", 11);
    S3[key] = { hits, F };
  }
  function surfTip(canvas, key, name) {
    canvas.addEventListener("pointermove", e => {
      const r = canvas.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
      const d = S3[key]; if (!d) return;
      let best = null, bd = 12;
      for (const h of d.hits) { const dd = Math.hypot(h.x - mx, h.y - my); if (dd < bd) { bd = dd; best = h; } }
      if (!best) { hideTip(); return; }
      const ev = S3.ev[best.k];
      showTip(`write ${ev.k} · value ${valText(ev.v)}<br>made at t = ${ev.t.toFixed(1)} t<sub>P</sub><br>reaches ${name} at t = ${d.F.arr[best.k].toFixed(1)} t<sub>P</sub><br>r⊥ = (${fmt(d.F.pts[best.k][0], 2)}, ${fmt(d.F.pts[best.k][1], 2)}) ℓ<sub>P</sub>`, e.clientX, e.clientY);
    });
    canvas.addEventListener("pointerleave", hideTip);
  }
  surfTip($("sA"), "sa", "frame A"); surfTip($("sB"), "sb", "frame B");

  function draw3() {
    const FA = frame(+thA.value, +phA.value), FB = frame(+thB.value, +phB.value);
    const ctx = v3.begin(), V = v3.P.bind(v3);
    v3.axes(12);
    // light from each write that has been made: a sphere of radius c (t - t_k); orthographic image is a circle
    S3.ev.forEach(e => {
      const age = S3.t - e.t; if (age < 0 || age > 14) return;
      const p = V(e.x);
      ctx.beginPath(); ctx.arc(p[0], p[1], age * v3.s, 0, 7);
      ctx.strokeStyle = `rgba(140,180,200,${0.4 * (1 - age / 15)})`; ctx.lineWidth = 1; ctx.stroke();
    });
    // frames: line of sight, observer, and the observer's surface orthogonal to n
    [[FA, COL.A, "A"], [FB, COL.B, "B"]].forEach(([F, col, nm]) => {
      const sq = 5, c0 = F.o, cr = (a, b) => V(L.add(c0, L.add(L.scale(F.basis.e1, a), L.scale(F.basis.e2, b))));
      ctx.beginPath();
      [[-sq, -sq], [sq, -sq], [sq, sq], [-sq, sq]].forEach((c, i) => { const p = cr(c[0], c[1]); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
      ctx.closePath(); ctx.globalAlpha = 0.18; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.stroke();
      ctx.setLineDash([3, 5]);
      const O = V([0, 0, 0]), Ob = V(F.o);
      ctx.beginPath(); ctx.moveTo(O[0], O[1]); ctx.lineTo(Ob[0], Ob[1]); ctx.strokeStyle = col; ctx.stroke(); ctx.setLineDash([]);
      arrow(ctx, V(L.scale(F.n, LOBS - 8)), V(L.scale(F.n, LOBS - 1.5)), col, 2.5, 8);
      label(ctx, "frame " + nm, Ob[0] + 10, Ob[1] - 10, col, "left", 13);
    });
    // writes already made (t >= t_k), drawn back to front
    S3.ev.map((e, k) => ({ e, k, p: V(e.x) })).filter(o => S3.t >= o.e.t).sort((a, b) => b.p[2] - a.p[2])
      .forEach(o => valueDot(ctx, o.p[0], o.p[1], 5, o.e.v));
    label(ctx, `t = ${S3.t.toFixed(1)} t_P · ${S3.ev.filter(e => S3.t >= e.t).length} of ${K} writes made`, 8, 12, COL.ink2, "left", 12);

    drawSurface($("sA"), FA, COL.A, "sa");
    drawSurface($("sB"), FB, COL.B, "sb");

    // frame-independent checks
    let causal = 0, inOrderA = 0, inOrderB = 0, space = 0, flipped = 0;
    for (const p of S3.pairs) {
      const dA = FA.arr[p.b] - FA.arr[p.a], dB = FB.arr[p.b] - FB.arr[p.a];
      if (p.causal) { causal++; if (dA >= -1e-9) inOrderA++; if (dB >= -1e-9) inOrderB++; }
      else { space++; if (Math.sign(dA) !== Math.sign(dB) && Math.abs(dA) > 1e-9 && Math.abs(dB) > 1e-9) flipped++; }
    }
    const nA = FA.arr.filter(a => S3.t >= a).length, nB = FB.arr.filter(a => S3.t >= a).length;
    const both = S3.ev.filter((e, k) => S3.t >= FA.arr[k] && S3.t >= FB.arr[k]).length;
    $("readout3").innerHTML = `<table>
      <tr><td>writes on A's past cone</td><td>${nA} / ${K}</td></tr>
      <tr><td>writes on B's past cone</td><td>${nB} / ${K}</td></tr>
      <tr><td>seen by both: same value in A and B</td><td class="ok">${both} / ${both}</td></tr>
      <tr><td>pairs that can reach each other (|Δx| ≤ cΔt)</td><td>${causal}</td></tr>
      <tr><td>&nbsp;&nbsp;received in write order by A</td><td class="${inOrderA === causal ? "ok" : ""}">${inOrderA} / ${causal}</td></tr>
      <tr><td>&nbsp;&nbsp;received in write order by B</td><td class="${inOrderB === causal ? "ok" : ""}">${inOrderB} / ${causal}</td></tr>
      <tr><td>pairs that cannot reach each other</td><td>${space}</td></tr>
      <tr><td>&nbsp;&nbsp;received in opposite orders by A and B</td><td>${flipped}</td></tr>
    </table>`;

    const tb = $("tbl3").querySelector("tbody");
    tb.innerHTML = S3.ev.map((e, k) => {
      const a = S3.t >= FA.arr[k], b = S3.t >= FB.arr[k];
      const sw = v => `<span style="color:${valColor(v)}">●</span> ${valText(v)}`;
      return `<tr class="${a && b ? "" : "pending"}"><td>${e.k}</td><td>${e.t.toFixed(1)}</td><td>${sw(e.v)}</td>
        <td>${FA.arr[k].toFixed(1)}</td><td>${FB.arr[k].toFixed(1)}</td>
        <td>${a ? sw(e.v) : "not yet"}</td><td>${b ? sw(e.v) : "not yet"}</td></tr>`;
    }).join("");
  }
  let last3 = null;
  function tick3(ts) {
    if (!S3.playing) { last3 = null; return; }
    if (last3 !== null && !$("t3").hidden) {
      S3.t = Math.min(+t3s.max, S3.t + ((ts - last3) / 1000) * 6);
      t3s.value = S3.t; $("o-t3s").textContent = S3.t.toFixed(1) + " tP";
      draw3();
      if (S3.t >= +t3s.max) { S3.playing = false; $("play3").textContent = "Play"; }
    }
    last3 = ts; requestAnimationFrame(tick3);
  }
  $("play3").addEventListener("click", () => {
    if (S3.t >= +t3s.max) S3.t = 0;
    S3.playing = !S3.playing; $("play3").textContent = S3.playing ? "Pause" : "Play";
    if (S3.playing) requestAnimationFrame(tick3);
  });
  $("reset3").addEventListener("click", () => { S3.t = 0; t3s.value = 0; $("o-t3s").textContent = "0.0 tP"; draw3(); });
  $("regen3").addEventListener("click", () => { S3.seed++; gen3(); S3.t = 0; t3s.value = 0; $("o-t3s").textContent = "0.0 tP"; draw3(); });
  redraw.t3 = draw3;

  /* ---------- start ---------- */
  gen3(); S3.t = 40; t3s.value = 40; $("o-t3s").textContent = "40.0 tP";
  reset2();
  draw1();
  // expose state for automated checks
  window.__ccr = { S2, S3, step2, draw3 };
})();
