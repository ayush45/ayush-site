# ayush-site

Personal website for **Ayush Singh** — Data Science Lead specialising in retail, supply-chain,
and logistics analytics. Built as a static site with four interactive, in-browser demos of
the techniques on the résumé.

Live: https://ayush45.github.io/ayush-site/

## What's inside

- **Home** — bio, skills, experience timeline, awards, contact.
- **Sales Forecast Lab** (`tools/forecast.html`) — Holt-Winters triple exponential smoothing
  on a simulated weekly retail series. Tune α, β, γ live and watch fit + forecast update.
- **A/B Test Calculator** (`tools/ab-test.html`) — Two-proportion z-test with pooled SE,
  confidence intervals, and a null-distribution plot.
- **K-Means Store Clustering** (`tools/kmeans.html`) — Click points onto a canvas, pick *k*,
  and step through Lloyd's algorithm with k-means++ init.
- **Return Risk Predictor** (`tools/returns.html`) — Logistic-regression scorer with ROC curve
  and threshold-based precision/recall/F1 against a 2,000-order synthetic test set.

All tools run **entirely client-side** — no servers, no tracking, no build step.
The heaviest dependency is Chart.js via CDN.

## Stack

- Hand-written HTML, CSS, vanilla JS
- [Chart.js](https://www.chartjs.org/) for charts
- Deployed via GitHub Pages from the `main` branch

## Run locally

```bash
# Any static server works. Example with Python:
python -m http.server 8000
# then open http://localhost:8000
```

## Contact

- Email: [ayusharyan45@gmail.com](mailto:ayusharyan45@gmail.com)
- LinkedIn: [ayush-ranjan-singh](https://linkedin.com/in/ayush-ranjan-singh/)
