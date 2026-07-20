export const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

export const preciseCurrencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
});

export const formatCurrency = (value, precise = false) =>
  (precise ? preciseCurrencyFormatter : currencyFormatter).format(Number(value) || 0);

export const formatPercent = (value) => `${Math.round(Number(value) || 0)}%`;

export const toMonthKey = (dateInput) => {
  const date = new Date(`${dateInput}T00:00:00`);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
};

export const toMonthLabel = (dateInput) =>
  new Date(`${dateInput}T00:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    year: '2-digit',
  });

export const getMonthWindow = (offset = 0) => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const end = new Date(now.getFullYear(), now.getMonth() + offset + 1, 0);
  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
    key: toMonthKey(start.toISOString().slice(0, 10)),
  };
};

export const isWithinRange = (transaction, range) => {
  if (range === 'all') return true;
  const window = range === 'last' ? getMonthWindow(-1) : getMonthWindow(0);
  return transaction.date >= window.start && transaction.date <= window.end;
};

export const normalizeTransaction = (transaction) => ({
  id:
    transaction.id ||
    `txn-${crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`}`,
  title: String(transaction.title || 'Untitled transaction').trim(),
  amount: Math.max(0, Number(transaction.amount) || 0),
  type: transaction.type === 'income' ? 'income' : 'expense',
  category: String(transaction.category || 'Other').trim(),
  date: transaction.date || new Date().toISOString().slice(0, 10),
  note: String(transaction.note || '').trim(),
});

export const filterTransactions = (transactions, filters) =>
  transactions
    .filter((transaction) => {
      const query = filters.search.trim().toLowerCase();
      const matchesSearch =
        !query ||
        transaction.title.toLowerCase().includes(query) ||
        transaction.category.toLowerCase().includes(query) ||
        transaction.note.toLowerCase().includes(query);
      const matchesCategory =
        filters.category === 'all' || transaction.category === filters.category;
      const matchesType = filters.type === 'all' || transaction.type === filters.type;
      const matchesRange = isWithinRange(transaction, filters.range);
      return matchesSearch && matchesCategory && matchesType && matchesRange;
    })
    .sort((a, b) => b.date.localeCompare(a.date));

export const totalsFor = (transactions) =>
  transactions.reduce(
    (totals, transaction) => {
      if (transaction.type === 'income') {
        totals.income += Number(transaction.amount) || 0;
      } else {
        totals.expenses += Number(transaction.amount) || 0;
      }
      totals.net = totals.income - totals.expenses;
      return totals;
    },
    { income: 0, expenses: 0, net: 0 },
  );

export const calculateSummary = (transactions, settings) => {
  const allTime = totalsFor(transactions);
  const currentMonth = getMonthWindow(0);
  const monthTransactions = transactions.filter(
    (transaction) => transaction.date >= currentMonth.start && transaction.date <= currentMonth.end,
  );
  const monthly = totalsFor(monthTransactions);
  const savingsRate = monthly.income > 0 ? (monthly.net / monthly.income) * 100 : 0;
  const budgetUsage = settings.monthlyBudget > 0 ? (monthly.expenses / settings.monthlyBudget) * 100 : 0;

  return {
    allTime,
    monthly,
    savingsRate,
    budgetUsage,
    remainingBudget: settings.monthlyBudget - monthly.expenses,
    savedForGoal: Math.max(0, allTime.net),
    goalProgress: settings.savingsGoal > 0 ? (Math.max(0, allTime.net) / settings.savingsGoal) * 100 : 0,
  };
};

export const buildMonthlyTrend = (transactions) => {
  const now = new Date();
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    const key = toMonthKey(date.toISOString().slice(0, 10));
    const totals = totalsFor(transactions.filter((transaction) => toMonthKey(transaction.date) === key));
    return {
      month: date.toLocaleDateString('en-US', { month: 'short' }),
      income: Math.round(totals.income),
      expenses: Math.round(totals.expenses),
      savings: Math.round(totals.net),
    };
  });
};

export const buildCategorySpending = (transactions) => {
  const current = getMonthWindow(0);
  const grouped = transactions
    .filter(
      (transaction) =>
        transaction.type === 'expense' &&
        transaction.date >= current.start &&
        transaction.date <= current.end,
    )
    .reduce((map, transaction) => {
      map[transaction.category] = (map[transaction.category] || 0) + Number(transaction.amount || 0);
      return map;
    }, {});

  return Object.entries(grouped)
    .map(([name, value]) => ({ name, value: Math.round(value) }))
    .sort((a, b) => b.value - a.value);
};

export const buildBudgetActual = (transactions, settings) => {
  const now = new Date();
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    const key = toMonthKey(date.toISOString().slice(0, 10));
    const expenses = totalsFor(
      transactions.filter(
        (transaction) => transaction.type === 'expense' && toMonthKey(transaction.date) === key,
      ),
    ).expenses;
    return {
      month: date.toLocaleDateString('en-US', { month: 'short' }),
      budget: Math.round(settings.monthlyBudget),
      actual: Math.round(expenses),
    };
  });
};

export const buildWeeklyCashflow = (transactions) => {
  const now = new Date();
  return Array.from({ length: 8 }, (_, index) => {
    const end = new Date(now);
    end.setDate(now.getDate() - (7 - index) * 7);
    const start = new Date(end);
    start.setDate(end.getDate() - 6);
    const startIso = start.toISOString().slice(0, 10);
    const endIso = end.toISOString().slice(0, 10);
    const totals = totalsFor(
      transactions.filter((transaction) => transaction.date >= startIso && transaction.date <= endIso),
    );
    return {
      week: `W${index + 1}`,
      cashflow: Math.round(totals.net),
      income: Math.round(totals.income),
      expenses: Math.round(totals.expenses),
    };
  });
};

export const getInsights = (transactions, settings) => {
  const summary = calculateSummary(transactions, settings);
  const currentCategories = buildCategorySpending(transactions);
  const topCategory = currentCategories[0];
  const current = getMonthWindow(0);
  const last = getMonthWindow(-1);
  const categoryTotal = (category, window) =>
    transactions
      .filter(
        (transaction) =>
          transaction.type === 'expense' &&
          transaction.category === category &&
          transaction.date >= window.start &&
          transaction.date <= window.end,
      )
      .reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0);
  const entertainmentCurrent = categoryTotal('Entertainment', current);
  const entertainmentLast = categoryTotal('Entertainment', last);
  const insights = [];

  if (topCategory) {
    insights.push(`${topCategory.name} spending is your highest expense category this month.`);
  }

  if (summary.savingsRate >= 20) {
    insights.push(`Your savings rate is ${formatPercent(summary.savingsRate)}, which is healthy.`);
  } else if (summary.savingsRate > 0) {
    insights.push(`Your savings rate is ${formatPercent(summary.savingsRate)}. A little more margin would strengthen your month.`);
  } else {
    insights.push('Expenses are ahead of income this month. Review flexible categories first.');
  }

  if (summary.budgetUsage >= 100) {
    insights.push('You have crossed your monthly budget. Pause non-essential spending where possible.');
  } else if (summary.budgetUsage >= 85) {
    insights.push('You are close to crossing your monthly budget.');
  } else {
    insights.push('Your monthly budget still has comfortable room remaining.');
  }

  if (summary.monthly.income > summary.monthly.expenses) {
    insights.push('Income is higher than expenses this month.');
  } else {
    insights.push('Expenses are higher than income this month.');
  }

  if (entertainmentCurrent > entertainmentLast && entertainmentLast > 0) {
    insights.push('Entertainment spending increased compared to last month.');
  } else if (entertainmentCurrent < entertainmentLast) {
    insights.push('Entertainment spending decreased compared to last month.');
  }

  return insights.slice(0, 5);
};

export const transactionsToCsv = (transactions) => {
  const headers = ['id', 'title', 'amount', 'type', 'category', 'date', 'note'];
  const escapeCsv = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
  return [headers.join(','), ...transactions.map((transaction) => headers.map((key) => escapeCsv(transaction[key])).join(','))].join('\n');
};
