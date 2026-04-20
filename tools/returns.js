// Simple logistic-regression scorer + evaluation on simulated held-out data.

const sigmoid = z => 1 / (1 + Math.exp(-z));

// Hand-picked weights to mimic a trained logistic regression.
// Features: [priceNorm, discount, prior, cat_electronics, cat_apparel, cat_home, cat_beauty, tenureNorm]
// priceNorm = price / 500, tenureNorm = tenure / 1500
const W = [-0.8, 3.4, 4.0, 0.3, 0.8, -0.2, 1.1, -1.2];
const B = -2.1;

function featurize({ price, disc, prior, cat, tenure }) {
  const catOH = [0, 0, 0, 0];
  catOH[cat] = 1;
  return [price / 500, disc / 100, prior, ...catOH, tenure / 1500];
}

function score(inputs) {
  const x = featurize(inputs);
  const z = x.reduce((acc, v, i) => acc + v * W[i], B);
  return sigmoid(z);
}

// Build a synthetic labelled test set of 2000 orders.
function buildTestSet(n = 2000) {
  const set = [];
  for (let i = 0; i < n; i++) {
    const price = 10 + Math.random() * 490;
    const disc = Math.random() * 70;
    const prior = Math.random() * 0.7;
    const cat = Math.floor(Math.random() * 4);
    const tenure = 1 + Math.random() * 1499;
    const p = score({ price, disc, prior, cat, tenure });
    // Label = Bernoulli(p) plus a bit of label noise
    const noisy = Math.min(0.97, Math.max(0.03, p + (Math.random() - 0.5) * 0.08));
    const y = Math.random() < noisy ? 1 : 0;
    set.push({ x: { price, disc, prior, cat, tenure }, p, y });
  }
  return set;
}

function rocCurve(scores, labels) {
  const pts = scores.map((s, i) => ({ s, y: labels[i] })).sort((a, b) => b.s - a.s);
  const P = labels.reduce((a, b) => a + b, 0);
  const N = labels.length - P;
  const curve = [{ fpr: 0, tpr: 0 }];
  let tp = 0, fp = 0;
  for (const { y } of pts) {
    if (y === 1) tp++; else fp++;
    curve.push({ fpr: fp / (N || 1), tpr: tp / (P || 1) });
  }
  // AUC via trapezoid
  let auc = 0;
  for (let i = 1; i < curve.length; i++) {
    auc += (curve[i].fpr - curve[i - 1].fpr) * (curve[i].tpr + curve[i - 1].tpr) / 2;
  }
  return { curve, auc };
}

function metricsAt(scores, labels, thr) {
  let tp = 0, fp = 0, tn = 0, fn = 0;
  for (let i = 0; i < scores.length; i++) {
    const pred = scores[i] >= thr ? 1 : 0;
    if (pred === 1 && labels[i] === 1) tp++;
    else if (pred === 1 && labels[i] === 0) fp++;
    else if (pred === 0 && labels[i] === 0) tn++;
    else fn++;
  }
  const prec = tp / (tp + fp || 1);
  const rec = tp / (tp + fn || 1);
  const f1 = 2 * prec * rec / ((prec + rec) || 1);
  const fpr = fp / (fp + tn || 1);
  return { prec, rec, f1, fpr, tpr: rec };
}

const testSet = buildTestSet(2000);
const scores = testSet.map(r => r.p);
const labels = testSet.map(r => r.y);
const { curve, auc } = rocCurve(scores, labels);

// Chart
const ctx = document.getElementById('roc').getContext('2d');
const rocChart = new Chart(ctx, {
  type: 'line',
  data: {
    labels: curve.map(c => c.fpr.toFixed(3)),
    datasets: [
      { label: 'ROC', data: curve.map(c => ({ x: c.fpr, y: c.tpr })),
        borderColor: '#5eead4', backgroundColor: 'rgba(94,234,212,0.12)',
        fill: true, pointRadius: 0, borderWidth: 2, tension: 0 },
      { label: 'random', data: [{ x: 0, y: 0 }, { x: 1, y: 1 }],
        borderColor: '#5b6478', borderDash: [4, 4], borderWidth: 1, pointRadius: 0, fill: false },
      { label: 'threshold', data: [], borderColor: '#a78bfa', borderWidth: 0,
        pointRadius: 6, pointBackgroundColor: '#a78bfa', pointBorderColor: '#05070d', pointBorderWidth: 2 }
    ]
  },
  options: {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { type: 'linear', min: 0, max: 1, title: { display: true, text: 'False Positive Rate', color: '#5b6478', font: { family: 'JetBrains Mono', size: 11 } },
           grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#5b6478', font: { family: 'JetBrains Mono', size: 10 } } },
      y: { type: 'linear', min: 0, max: 1, title: { display: true, text: 'True Positive Rate', color: '#5b6478', font: { family: 'JetBrains Mono', size: 11 } },
           grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#5b6478', font: { family: 'JetBrains Mono', size: 10 } } }
    }
  }
});

document.getElementById('auc').textContent = auc.toFixed(3);

function run() {
  const price = +document.getElementById('price').value;
  const disc = +document.getElementById('disc').value;
  const prior = +document.getElementById('prior').value;
  const cat = +document.getElementById('cat').value;
  const tenure = +document.getElementById('tenure').value;
  const thr = +document.getElementById('thr').value;

  document.getElementById('price-v').textContent = '$' + price;
  document.getElementById('disc-v').textContent = disc + '%';
  document.getElementById('prior-v').textContent = prior.toFixed(2);
  document.getElementById('tenure-v').textContent = tenure;
  document.getElementById('thr-v').textContent = thr.toFixed(2);

  const prob = score({ price, disc, prior, cat, tenure });
  const probEl = document.getElementById('prob');
  probEl.textContent = (prob * 100).toFixed(1) + '%';
  probEl.className = 'metric-value ' + (prob > 0.6 ? 'danger' : prob > 0.35 ? 'warn' : 'ok');

  const decEl = document.getElementById('decision');
  if (prob >= thr) {
    decEl.textContent = 'Flag as risky';
    decEl.className = 'metric-value danger';
  } else {
    decEl.textContent = 'Allow';
    decEl.className = 'metric-value ok';
  }

  const m = metricsAt(scores, labels, thr);
  document.getElementById('prec').textContent = m.prec.toFixed(3);
  document.getElementById('rec').textContent = m.rec.toFixed(3);
  document.getElementById('f1').textContent = m.f1.toFixed(3);

  rocChart.data.datasets[2].data = [{ x: m.fpr, y: m.tpr }];
  rocChart.update('none');
}

['price', 'disc', 'prior', 'cat', 'tenure', 'thr'].forEach(id => {
  document.getElementById(id).addEventListener('input', run);
});
run();
