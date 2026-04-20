// K-Means with k-means++ initialization, stepping through Lloyd's algorithm.
// Vanilla canvas rendering — no libraries.

const COLORS = ['#5eead4', '#a78bfa', '#38bdf8', '#fbbf24', '#f87171', '#34d399'];

const canvas = document.getElementById('kmeans-canvas');
const ctx = canvas.getContext('2d');

// Keep a fixed logical coord space
let W = canvas.width, H = canvas.height;
let points = [];       // {x, y, cluster}
let centroids = [];    // {x, y}
let iter = 0;
let converged = false;
let running = false;
let assignmentsPrev = null;

function resize() {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  W = rect.width;
  H = rect.height;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw();
}
window.addEventListener('resize', resize);

function dist2(a, b) { const dx = a.x - b.x, dy = a.y - b.y; return dx * dx + dy * dy; }

function kppInit(k) {
  if (points.length === 0) return [];
  const cs = [];
  // First centroid = random point
  cs.push({ ...points[Math.floor(Math.random() * points.length)] });
  while (cs.length < k) {
    const d2 = points.map(p => Math.min(...cs.map(c => dist2(p, c))));
    const total = d2.reduce((a, b) => a + b, 0) || 1;
    let r = Math.random() * total;
    let idx = 0;
    for (let i = 0; i < d2.length; i++) { r -= d2[i]; if (r <= 0) { idx = i; break; } }
    cs.push({ ...points[idx] });
  }
  return cs;
}

function assign() {
  let changed = false;
  const assignments = [];
  for (const p of points) {
    let best = 0, bestD = Infinity;
    for (let c = 0; c < centroids.length; c++) {
      const d = dist2(p, centroids[c]);
      if (d < bestD) { bestD = d; best = c; }
    }
    if (p.cluster !== best) changed = true;
    p.cluster = best;
    assignments.push(best);
  }
  return { changed, assignments };
}

function update() {
  const sums = centroids.map(() => ({ x: 0, y: 0, n: 0 }));
  for (const p of points) {
    sums[p.cluster].x += p.x;
    sums[p.cluster].y += p.y;
    sums[p.cluster].n += 1;
  }
  for (let c = 0; c < centroids.length; c++) {
    if (sums[c].n > 0) {
      centroids[c] = { x: sums[c].x / sums[c].n, y: sums[c].y / sums[c].n };
    }
  }
}

function inertia() {
  if (!centroids.length) return NaN;
  return points.reduce((acc, p) => acc + dist2(p, centroids[p.cluster]), 0);
}

function step() {
  if (!centroids.length) resetCentroids();
  if (!points.length) return;
  const { changed } = assign();
  update();
  iter++;
  if (!changed && iter > 1) converged = true;
  render();
}

async function runToEnd() {
  if (running) return;
  running = true;
  setStatus('running');
  if (!centroids.length) resetCentroids();
  while (!converged && iter < 50) {
    step();
    await new Promise(r => setTimeout(r, 180));
  }
  running = false;
  render();
}

function resetCentroids() {
  const k = +document.getElementById('k').value;
  centroids = kppInit(k);
  for (const p of points) p.cluster = 0;
  iter = 0;
  converged = false;
  if (points.length && centroids.length) {
    assign();
  }
  render();
}

function setStatus(s) { document.getElementById('status').textContent = s; }

function render() {
  document.getElementById('n').textContent = points.length;
  document.getElementById('iter').textContent = iter;
  const inert = inertia();
  document.getElementById('inertia').textContent = isFinite(inert) ? inert.toFixed(0) : '—';
  if (converged) setStatus('converged ✓');
  else if (running) setStatus('running');
  else if (points.length === 0) setStatus('add points →');
  else setStatus(`iter ${iter}`);
  draw();
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  // Grid
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 40) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 0; y <= H; y += 40) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }

  // Axis labels
  ctx.fillStyle = '#5b6478';
  ctx.font = '11px "JetBrains Mono"';
  ctx.fillText('foot traffic →', W - 110, H - 10);
  ctx.save();
  ctx.translate(14, 110);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText('← basket size', 0, 0);
  ctx.restore();

  // Voronoi-ish shading (soft): sample grid points and color them faintly
  if (centroids.length && points.length) {
    const cell = 16;
    for (let x = 0; x < W; x += cell) {
      for (let y = 0; y < H; y += cell) {
        let best = 0, bestD = Infinity;
        for (let c = 0; c < centroids.length; c++) {
          const d = (x - centroids[c].x) ** 2 + (y - centroids[c].y) ** 2;
          if (d < bestD) { bestD = d; best = c; }
        }
        ctx.fillStyle = COLORS[best] + '0C'; // ~5% alpha
        ctx.fillRect(x, y, cell, cell);
      }
    }
  }

  // Points
  for (const p of points) {
    ctx.fillStyle = centroids.length ? COLORS[p.cluster] : '#8a93a6';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(5,7,13,0.8)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Centroids (diamonds)
  for (let c = 0; c < centroids.length; c++) {
    const cx = centroids[c].x, cy = centroids[c].y;
    ctx.fillStyle = COLORS[c];
    ctx.strokeStyle = '#05070d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 10);
    ctx.lineTo(cx + 10, cy);
    ctx.lineTo(cx, cy + 10);
    ctx.lineTo(cx - 10, cy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function loadSample() {
  points = [];
  const clusters = [
    { cx: W * 0.25, cy: H * 0.3, n: 18, spread: 35 },
    { cx: W * 0.7, cy: H * 0.35, n: 22, spread: 40 },
    { cx: W * 0.45, cy: H * 0.75, n: 20, spread: 45 }
  ];
  for (const cl of clusters) {
    for (let i = 0; i < cl.n; i++) {
      points.push({
        x: cl.cx + (Math.random() - 0.5) * 2 * cl.spread,
        y: cl.cy + (Math.random() - 0.5) * 2 * cl.spread,
        cluster: 0
      });
    }
  }
  resetCentroids();
}

canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  points.push({ x, y, cluster: 0 });
  converged = false;
  iter = 0;
  if (centroids.length) assign();
  render();
});

document.getElementById('k').addEventListener('input', () => {
  const k = +document.getElementById('k').value;
  document.getElementById('k-v').textContent = k;
  resetCentroids();
});
document.getElementById('step').addEventListener('click', step);
document.getElementById('run').addEventListener('click', runToEnd);
document.getElementById('reset').addEventListener('click', resetCentroids);
document.getElementById('clear').addEventListener('click', () => {
  points = []; centroids = []; iter = 0; converged = false; render();
});
document.getElementById('sample').addEventListener('click', loadSample);

resize();
loadSample();
