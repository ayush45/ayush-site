// Two-proportion z-test with pooled SE.
// Standard normal CDF via Abramowitz & Stegun approximation (erf).

function erf(x) {
  // Abramowitz & Stegun 7.1.26
  const sign = x < 0 ? -1 : 1;
  x = Math.abs(x);
  const a1 =  0.254829592, a2 = -0.284496736, a3 =  1.421413741;
  const a4 = -1.453152027, a5 =  1.061405429, p  =  0.3275911;
  const t = 1 / (1 + p * x);
  const y = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
  return sign * y;
}
const normCdf = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
const normPdf = (z) => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);

// Inverse normal via Beasley-Springer-Moro (good enough for CI bounds)
function normInv(p) {
  if (p <= 0 || p >= 1) return NaN;
  const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02,
             1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
  const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02,
             6.680131188771972e+01, -1.328068155288572e+01];
  const c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00,
             -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
  const d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00,
             3.754408661907416e+00];
  const plow = 0.02425, phigh = 1 - plow;
  let q, r;
  if (p < plow) {
    q = Math.sqrt(-2 * Math.log(p));
    return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
           ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else if (p <= phigh) {
    q = p - 0.5; r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
           (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  } else {
    q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
            ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
}

let chart;
function init() {
  const ctx = document.getElementById('dist').getContext('2d');
  const xs = [];
  for (let x = -4; x <= 4; x += 0.08) xs.push(x);
  chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: xs.map(x => x.toFixed(1)),
      datasets: [
        { label: 'pdf', data: xs.map(normPdf), borderColor: '#5eead4', backgroundColor: 'rgba(94,234,212,0.12)', fill: true, pointRadius: 0, borderWidth: 1.5, tension: 0.2 },
        { label: 'reject', data: new Array(xs.length).fill(null), borderColor: '#f87171', backgroundColor: 'rgba(248,113,113,0.22)', fill: true, pointRadius: 0, borderWidth: 0 },
        { label: 'z', data: new Array(xs.length).fill(null), borderColor: '#a78bfa', borderWidth: 2, pointRadius: 0 }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#5b6478', font: { family: 'JetBrains Mono', size: 10 }, maxTicksLimit: 9 } },
        y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#5b6478', font: { family: 'JetBrains Mono', size: 10 } } }
      }
    }
  });
  ['nA', 'cA', 'nB', 'cB', 'conf', 'tails'].forEach(id => document.getElementById(id).addEventListener('input', run));
  run();
}

function run() {
  const nA = +document.getElementById('nA').value;
  const cA = +document.getElementById('cA').value;
  const nB = +document.getElementById('nB').value;
  const cB = +document.getElementById('cB').value;
  const conf = +document.getElementById('conf').value;
  const tails = +document.getElementById('tails').value;
  document.getElementById('conf-v').textContent = conf + '%';

  const verdict = document.getElementById('verdict');
  verdict.className = 'result-banner';

  if (!(nA > 0 && nB > 0) || cA < 0 || cB < 0 || cA > nA || cB > nB) {
    verdict.textContent = 'Please enter valid visitor/conversion counts (0 ≤ conversions ≤ visitors).';
    verdict.classList.add('warn');
    ['rateA','rateB','lift','z','p','ci'].forEach(id => document.getElementById(id).textContent = '—');
    return;
  }

  const pA = cA / nA, pB = cB / nB;
  const pPool = (cA + cB) / (nA + nB);
  const sePool = Math.sqrt(pPool * (1 - pPool) * (1 / nA + 1 / nB));
  const z = (pB - pA) / (sePool || 1e-9);
  const pVal = tails === 2 ? 2 * (1 - normCdf(Math.abs(z))) : 1 - normCdf(z);

  const seUnpool = Math.sqrt(pA * (1 - pA) / nA + pB * (1 - pB) / nB);
  const zCrit = normInv(1 - (1 - conf / 100) / (tails === 2 ? 2 : 1));
  const diff = pB - pA;
  const ciLow = diff - zCrit * seUnpool;
  const ciHigh = diff + zCrit * seUnpool;

  const fmtPct = v => (v * 100).toFixed(2) + '%';
  document.getElementById('rateA').textContent = fmtPct(pA);
  document.getElementById('rateB').textContent = fmtPct(pB);
  document.getElementById('lift').textContent = pA > 0 ? (((pB - pA) / pA) * 100).toFixed(2) + '%' : '—';
  document.getElementById('z').textContent = z.toFixed(3);
  document.getElementById('p').textContent = pVal < 0.0001 ? '<0.0001' : pVal.toFixed(4);
  document.getElementById('ci').textContent = `[${fmtPct(ciLow)}, ${fmtPct(ciHigh)}]`;

  const alpha = 1 - conf / 100;
  const significant = pVal < alpha;
  verdict.classList.remove('success', 'warn', 'danger');
  if (significant && pB > pA) {
    verdict.classList.add('success');
    verdict.textContent = `✓ Statistically significant at ${conf}%. Treatment beats control (p=${pVal.toFixed(4)}).`;
  } else if (significant && pB < pA) {
    verdict.classList.add('danger');
    verdict.textContent = `✗ Statistically significant at ${conf}% — but treatment is worse than control (p=${pVal.toFixed(4)}).`;
  } else {
    verdict.classList.add('warn');
    verdict.textContent = `Not significant at ${conf}% (p=${pVal.toFixed(4)}). Collect more data or accept the null.`;
  }

  // Update chart: rejection region + observed z
  const xs = [];
  for (let x = -4; x <= 4; x += 0.08) xs.push(x);
  const rejectData = xs.map(x => {
    if (tails === 2) return (x <= -zCrit || x >= zCrit) ? normPdf(x) : null;
    return (x >= zCrit) ? normPdf(x) : null;
  });
  const zClamped = Math.max(-3.9, Math.min(3.9, z));
  const zLineData = xs.map(x => Math.abs(x - zClamped) < 0.04 ? 0.42 : null);

  chart.data.datasets[1].data = rejectData;
  chart.data.datasets[2].data = zLineData;
  chart.update('none');
}

init();
