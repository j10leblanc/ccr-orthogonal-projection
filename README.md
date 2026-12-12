# CCR — PCU orthogonal projections

An interactive model of orthogonal projection in **Causal Capacity Relativity** (draft CCR60): the projector $P_{ij}=\delta_{ij}-n_in_j$, ternary forcing onto $\{-1,0,+1\}$, the arrow of time on written units, and frames as lines of sight.

Open `index.html` in a browser, or publish the folder with GitHub Pages (steps below). No build step, no network needed: MathJax 3 is bundled in `vendor/`.

Units are Planck units with $c=1$: lengths in $\ell_P$, times in $t_P$. One PCU is $2\ell_P$ on a side (area $4\ell_P^2$); one write step is $2t_P$.

## What each panel shows

### 1 · The projector
One line of sight $\hat n$ and one vector $x$. The page computes $P$, shows $r_\perp=Px$, and draws the zeroed depth $\hat n(\hat n\cdot x)$. Live checks:

| Check | Thesis |
|---|---|
| $\max\lvert P^2-P\rvert\approx 10^{-16}$ | Ch. 2, eq. `ch2-idem` |
| $\operatorname{tr}P=2$, $P\hat n=0$ | Ch. 2, eq. `ch2-P` |
| applying $P$ again leaves $r_\perp$ unchanged | Ch. 2, "Idempotence" |
| induced two-metric $h_{ab}=P_a{}^iP_b{}^j\delta_{ij}=\delta_{ab}$; axes $e_1,e_2$ at 90° | Ch. 2, eq. `ch2-gamma`; Ch. 29 |

### 2 · A series of writes
A patch of one written surface, divided into PCUs. Every PCU starts open (hollow). Each write forces one PCU onto $\{-1,0,+1\}$ and carries the action $\hbar$.

- **Auto mode** writes a PCU only once an earlier write lies on its past cone (Ch. 2, "Where a write happens": each new state is set by comparison with earlier writes it can reach). The rings are those cones growing at $c$.
- **Clicking** an open PCU writes it. Clicking a finished PCU makes a *new* write at the current $t$; the earlier write stays in the past and $R$ does not change (Ch. 2). A second write on the same PCU at the same $t$ is refused.
- **"Tries to reopen it"** is always refused (Ch. 7: no operation reopens a forced PCU).
- **Rim generation** adds rings of new PCUs. They arrive open, or forced if the patch is already saturated (Ch. 1, PCU entry). Total $R$ can rise from new units; $R_0$, counted on the starting units, never rises (Ch. 7, $dR/dt\le 0$ on a fixed set of written units).
- When every PCU is forced, $\rho_{\mathrm{fin}}=\sigma_{\mathrm{LB}}$ and the page flags a saturated surface (Ch. 6, 23). Record entropy is shown as $k_B$ per finished PCU (Ch. 3, 24).

### 3 · Two frames, one set of writes
One ordered set of writes (events with a position, a time and a value). Frames A and B are lines of sight with an observer $L=24\,\ell_P$ out along each. Each frame projects the same writes along its own $\hat n$ onto its own surface, and a write appears there only when it reaches that observer's past cone (Ch. 2, "Frames").

- Values seen by A and B always match: a write's value is a scalar and no change of $\hat n$ alters it.
- Pairs of writes that can reach each other ($\lvert\Delta x\rvert\le c\Delta t$) are fixed by $c$ alone and arrive in write order in both frames. Pairs that cannot reach each other may arrive in opposite orders.
- The table lists every write with its arrival time at each frame.

## What is illustrative, not from the thesis
- Which value a PCU takes is drawn at random from $\{-1,0,+1\}$. The thesis fixes the value set and the admission rule, not this choice.
- Write positions and times in panel 3 are a seeded random set.
- The rim rate, writes per step, patch size and observer distance $L$ are display controls.

## Not modeled here
- Measurement exclusivity (Ch. 21): one $\hat n$ per update, conjugate index consumed.
- $n-1$ horizon images (Ch. 26): the photon-region geometry that sets the ring is not specified in enough detail to draw without adding to it.
- Local drag around concentrations (Ch. 27). The background here is the flat $\delta_{ij}$ write of Ch. 29.

## Files
```
index.html            page
css/style.css         styles
js/linalg.js          projector, plane basis, induced metric, seeded RNG (no DOM; also runs in Node)
js/app.js             the three panels
tests/check.js        numeric checks
vendor/mathjax/       MathJax 3 (Apache-2.0), for the equations
.nojekyll             tells GitHub Pages to serve files as-is
```

## Numeric checks
With Node installed:
```
node tests/check.js
```
It tests $P^2=P$, symmetry, $\operatorname{tr}P=2$, $P\hat n=0$, $P(Px)=Px$ and $h_{ab}=\delta_{ab}$ over 10,000 random lines of sight, and that causally related writes always arrive in write order.

## Publishing on GitHub Pages (step by step, no command line)
1. Unzip `ccr-orthogonal-projection.zip` on your computer.
2. On github.com, click **+** (top right) → **New repository**. Name it `ccr-orthogonal-projection`, set it to **Public**, and click **Create repository**. Leave "Add a README" unticked.
3. On the empty repository page, click **uploading an existing file**.
4. Open the unzipped folder, select everything inside it (not the folder itself), and drag it into the browser. Folders (`css`, `js`, `tests`, `vendor`) upload with their contents.
   - `.nojekyll` is hidden on Mac and Windows. On a Mac press **Cmd+Shift+.** in Finder to show it; on Windows turn on **View → Hidden items**. The site still works without it.
5. Click **Commit changes**.
6. Go to **Settings → Pages**. Under **Build and deployment**, set **Source** to **Deploy from a branch**, **Branch** to `main`, folder `/ (root)`, and click **Save**.
7. Wait a minute or two and refresh the Pages settings screen. The address appears at the top: `https://j10leblanc.github.io/ccr-orthogonal-projection/`.

To update later: open the repository, click **Add file → Upload files**, drag in the changed files (same names overwrite), and commit.
