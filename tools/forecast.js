// Holt-Winters additive triple exponential smoothing
// Live demo — browser only, no external data.

const N_HISTORY = 96; // weeks of history

let history = [];
let chart;

function seed(noise = 0.08) {
  // Synthetic weekly sales: trend + seasonality + noise
  const m = 52;
  const arr = [];
  for (let t = 0; t < N_HISTORY; t++) {
    const trend = 100 + t * 0.9;
    const season = 18 * Math.sin((2 * Math.PI * t) / m) + 8 * Math.cos((2 * Math.PI * t) / 12);
    const jitter = (Math.random() - 0.5) * 2 * noise * trend;
    arr.push(Math.max(10, trend + season + jitter));
  }
  return arr;
}

function holtWinters(y, alpha, beta, gamma, m, horizon) {
  const n = y.length;
  if (n < 2 * m) m = Math.max(2, Math.floor(n / 2));

  // Initial level = mean of first season; initial trend = slope between first two seasons
  const first = y.slice(0, m);
  const second = y.slice(m, 2 * m);
  let L = first.reduce((a, b) => a + b, 0) / m;
  let T = (second.reduce((a, b) => a + b, 0) / m - L) / m;

  // Initial seasonal = y - L for first season
  const S = new Array(m);
  for (let i = 0; i < m; i++) S[i] = y[i] - L;

  const fitted = new Array(n);
  fitted[0] = L + S[0 % m];

  for (let t = 1; t < n; t++) {
    const sIdx = t % m;
    const prevL = L;
    L = alpha * (y[t] - S[sIdx]) + (1 - alpha) * (prevL + T);
    T = beta * (L - prevL) + (1 - beta) * T;
    S[sIdx] = gamma * (y[t] - L) + (1 - gamma) * S[sIdx];
    fitted[t] = L + T + S[sIdx];
  }

  const forecast = [];
  for (let h = 1; h <= horizon; h++) {
    forecast.push(L + h * T + S[(n + h - 1) % m]);
  }

  // Fit error
  let mapeSum = 0, mapeN = 0, sqSum = 0;
  for (let t = m; t < n; t++) {
    const e = y[t] - fitted[t];
    sqSum += e * e;
    if (y[t] !== 0) { mapeSum += Math.abs(e / y[t]); mapeN++; }
  }
  const mape = mapeN ? (mapeSum / mapeN) * 100 : NaN;
  const rmse = Math.sqrt(sqSum / Math.max(1, n - m));

  return { fitted, forecast, mape, rmse };
}

function run() {
  const alpha = parseFloat(document.getElementById('alpha').value);
  const beta = parseFloat(document.getElementById('beta').value);
  const gamma = parseFloat(document.getElementById('gamma').value);
  const period = parseInt(document.getElementById('period').value, 10);
  const horizon = parseInt(document.getElementById('horizon').value, 10);

  ['alpha', 'beta', 'gamma', 'period', 'horizon'].forEach(id => {
    const el = document.getElementById(id);
    const out = document.getElementById(id + '-v');
    out.textContent = parseFloat(el.value).toFixed(id === 'period' || id === 'horizon' ? 0 : 2);
  });

  const { fitted, forecast, mape, rmse } = holtWinters(history, alpha, beta, gamma, period, horizon);

  document.getElementById('mape').textContent = isFinite(mape) ? mape.toFixed(2) + '%' : '—';
  document.getElementById('rmse').textContent = isFinite(rmse) ? rmse.toFixed(1) : '—';

  const labels = history.map((_, i) => `w${i + 1}`).concat(
    Array.from({ length: horizon }, (_, i) => `w${history.length + i + 1}`)
  );
  const actualPad = history.concat(new Array(horizon).fill(null));
  const fittedPad = fitted.concat(new Array(horizon).fill(null));
  const forecastPad = new Array(history.length - 1).fill(null)
    .concat([fitted[fitted.length - 1]])
    .concat(forecast);

  chart.data.labels = labels;
  chart.data.datasets[0].data = actualPad;
  chart.data.datasets[1].data = fittedPad;
  chart.data.datasets[2].data = forecastPad;
  chart.update('none');
}

function init() {
  const noise = parseFloat(document.getElementById('noise').value);
  document.getElementById('noise-v').textContent = noise.toFixed(2);
  history = seed(noise);

  const ctx = document.getElementById('chart').getContext('2d');
  chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: [],
      datasets: [
        { label: 'Actual', data: [], borderColor: '#8a93a6', backgroundColor: 'transparent',
          borderWidth: 1.5, pointRadius: 1.5, pointBackgroundColor: '#8a93a6', tension: 0.2 },
        { label: 'Fitted', data: [], borderColor: '#5eead4', backgroundColor: 'rgba(94,234,212,0.08)',
          borderWidth: 2, pointRadius: 0, tension: 0.3, fill: true },
        { label: 'Forecast', data: [], borderColor: '#a78bfa', backgroundColor: 'rgba(167,139,250,0.12)',
          borderWidth: 2.5, pointRadius: 0, borderDash: [6, 4], tension: 0.3, fill: true }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0a0f1c',
          borderColor: 'rgba(255,255,255,0.12)',
          borderWidth: 1,
          titleFont: { family: 'JetBrains Mono', size: 11 },
          bodyFont: { family: 'JetBrains Mono', size: 12 }
        }
      },
      scales: {
        x: {
          grid: { color: 'rgba(255,255,255,0.04)' },
          ticks: { color: '#5b6478', font: { family: 'JetBrains Mono', size: 10 }, maxTicksLimit: 12 }
        },
        y: {
          grid: { color: 'rgba(255,255,255,0.04)' },
          ticks: { color: '#5b6478', font: { family: 'JetBrains Mono', size: 10 } }
        }
      }
    }
  });

  ['alpha', 'beta', 'gamma', 'period', 'horizon'].forEach(id => {
    document.getElementById(id).addEventListener('input', run);
  });
  document.getElementById('noise').addEventListener('input', () => {
    const n = parseFloat(document.getElementById('noise').value);
    document.getElementById('noise-v').textContent = n.toFixed(2);
    history = seed(n);
    run();
  });
  document.getElementById('regen').addEventListener('click', () => {
    history = seed(parseFloat(document.getElementById('noise').value));
    run();
  });

  run();
}

init();
