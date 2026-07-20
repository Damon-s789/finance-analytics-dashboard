# SpendWise Analytics

Live URL: https://Damon-s789.github.io/finance-analytics-dashboard/

SpendWise Analytics is a polished personal finance dashboard built with React and Vite. It stores transactions, budgets, savings goals, and preferences in LocalStorage so your workspace survives refreshes without a backend.

## Features

- Dashboard summary cards for income, expenses, net savings, savings rate, and budget usage.
- Transaction manager with add, delete, search, category filter, type filter, and date range filter.
- Animated charts for monthly income vs expenses, spending by category, budget vs actual, and weekly cashflow.
- Monthly budget tracker with progress, remaining budget, and over-budget highlighting.
- Savings goal tracker with saved amount and progress percentage.
- Local rule-based smart insights for spending, budget, savings, and category trends.
- JSON import/export and CSV export.
- Dark and light theme toggle.
- Responsive SaaS-style dashboard UI with Framer Motion animation.
- GitHub Pages deployment support through Vite base path and `gh-pages`.

## Tech Stack

- React
- Vite
- Framer Motion
- Recharts
- Lucide React
- LocalStorage
- gh-pages

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
```

## GitHub Pages Deployment

The Vite base path is configured as:

```js
base: '/finance-analytics-dashboard/'
```

Push the main branch:

```bash
git init
git add .
git commit -m "Build SpendWise Analytics dashboard"
git branch -M main
git remote add origin https://github.com/Damon-s789/finance-analytics-dashboard.git
git push -u origin main
```

Deploy the `dist` folder to the `gh-pages` branch:

```bash
npm run deploy
```

PowerShell helper:

```powershell
npm run deploy:ps
```
