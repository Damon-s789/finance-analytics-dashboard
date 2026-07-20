import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Brain,
  CalendarDays,
  Download,
  FileJson,
  Gauge,
  Moon,
  PiggyBank,
  Plus,
  ReceiptText,
  Search,
  Sun,
  Target,
  Trash2,
  Upload,
  Wallet,
} from 'lucide-react';
import { categories, defaultSettings, seedTransactions } from './data/seedData';
import {
  buildBudgetActual,
  buildCategorySpending,
  buildMonthlyTrend,
  buildWeeklyCashflow,
  calculateSummary,
  filterTransactions,
  formatCurrency,
  getInsights,
  normalizeTransaction,
  transactionsToCsv,
} from './utils/finance';

const STORAGE_KEYS = {
  transactions: 'spendwise.transactions',
  settings: 'spendwise.settings',
  seeded: 'spendwise.seeded',
};

const chartPalette = ['#63e6be', '#7aa7ff', '#f8d66d', '#ff9f7a', '#d79cff', '#8fd3ff', '#f472b6'];

const initialForm = {
  title: '',
  amount: '',
  type: 'expense',
  category: 'Food',
  date: new Date().toISOString().slice(0, 10),
  note: '',
};

function readStoredState() {
  const storedTransactions = localStorage.getItem(STORAGE_KEYS.transactions);
  const storedSettings = localStorage.getItem(STORAGE_KEYS.settings);
  const hasSeeded = localStorage.getItem(STORAGE_KEYS.seeded) === 'true';

  const transactions = storedTransactions
    ? JSON.parse(storedTransactions).map(normalizeTransaction)
    : hasSeeded
      ? []
      : seedTransactions;

  if (!hasSeeded) {
    localStorage.setItem(STORAGE_KEYS.seeded, 'true');
    localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(seedTransactions));
  }

  return {
    transactions,
    settings: storedSettings ? { ...defaultSettings, ...JSON.parse(storedSettings) } : defaultSettings,
  };
}

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function StatCard({ icon: Icon, label, value, detail, tone = 'neutral' }) {
  return (
    <motion.article className={`stat-card ${tone}`} whileHover={{ y: -4 }} transition={{ type: 'spring', stiffness: 280, damping: 22 }}>
      <div className="stat-icon" aria-hidden="true">
        <Icon size={20} />
      </div>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </motion.article>
  );
}

function ChartCard({ title, icon: Icon, children }) {
  return (
    <motion.section className="dashboard-card chart-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <div className="section-heading">
        <div>
          <Icon size={18} aria-hidden="true" />
          <h2>{title}</h2>
        </div>
      </div>
      <div className="chart-shell">{children}</div>
    </motion.section>
  );
}

function EmptyChart({ label }) {
  return <div className="empty-chart">{label}</div>;
}

function App() {
  const fileInputRef = useRef(null);
  const [{ transactions, settings }, setState] = useState(readStoredState);
  const [filters, setFilters] = useState({ search: '', category: 'all', type: 'all', range: 'month' });
  const [form, setForm] = useState(initialForm);
  const [importMessage, setImportMessage] = useState('');

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    document.documentElement.dataset.theme = settings.theme;
  }, [settings]);

  const summary = useMemo(() => calculateSummary(transactions, settings), [transactions, settings]);
  const filteredTransactions = useMemo(() => filterTransactions(transactions, filters), [transactions, filters]);
  const monthlyTrend = useMemo(() => buildMonthlyTrend(transactions), [transactions]);
  const categorySpending = useMemo(() => buildCategorySpending(transactions), [transactions]);
  const budgetActual = useMemo(() => buildBudgetActual(transactions, settings), [transactions, settings]);
  const weeklyCashflow = useMemo(() => buildWeeklyCashflow(transactions), [transactions]);
  const insights = useMemo(() => getInsights(transactions, settings), [transactions, settings]);
  const activeCategories = useMemo(
    () => ['all', ...Array.from(new Set([...categories, ...transactions.map((transaction) => transaction.category)])).sort()],
    [transactions],
  );

  const updateSettings = (patch) => setState((current) => ({ ...current, settings: { ...current.settings, ...patch } }));

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!form.title.trim() || Number(form.amount) <= 0) return;

    const nextTransaction = normalizeTransaction(form);
    setState((current) => ({ ...current, transactions: [nextTransaction, ...current.transactions] }));
    setForm({ ...initialForm, type: form.type, category: form.category });
  };

  const deleteTransaction = (id) => {
    setState((current) => ({
      ...current,
      transactions: current.transactions.filter((transaction) => transaction.id !== id),
    }));
  };

  const exportJson = () => {
    downloadFile(
      'spendwise-analytics-export.json',
      JSON.stringify({ transactions, settings, exportedAt: new Date().toISOString() }, null, 2),
      'application/json',
    );
  };

  const exportCsv = () => {
    downloadFile('spendwise-transactions.csv', transactionsToCsv(transactions), 'text/csv');
  };

  const importJson = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const parsed = JSON.parse(await file.text());
      const importedTransactions = Array.isArray(parsed.transactions)
        ? parsed.transactions.map(normalizeTransaction)
        : Array.isArray(parsed)
          ? parsed.map(normalizeTransaction)
          : null;

      if (!importedTransactions) {
        throw new Error('No transactions array found.');
      }

      setState((current) => ({
        transactions: importedTransactions,
        settings: parsed.settings ? { ...current.settings, ...parsed.settings } : current.settings,
      }));
      localStorage.setItem(STORAGE_KEYS.seeded, 'true');
      setImportMessage(`Imported ${importedTransactions.length} transactions.`);
    } catch (error) {
      setImportMessage(`Import failed: ${error.message}`);
    } finally {
      event.target.value = '';
    }
  };

  const budgetPercent = Math.min(summary.budgetUsage, 140);
  const savingsPercent = Math.min(summary.goalProgress, 100);

  return (
    <div className="app-shell">
      <div className="background-grid" aria-hidden="true" />
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark" aria-hidden="true">
            <Wallet size={22} />
          </div>
          <div>
            <p>SpendWise Analytics</p>
            <span>Personal finance command center</span>
          </div>
        </div>
        <div className="topbar-actions">
          <button className="icon-button" type="button" onClick={() => updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })} aria-label="Toggle theme">
            {settings.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button className="utility-button" type="button" onClick={exportJson}>
            <FileJson size={16} />
            JSON
          </button>
          <button className="utility-button" type="button" onClick={exportCsv}>
            <Download size={16} />
            CSV
          </button>
          <button className="utility-button" type="button" onClick={() => fileInputRef.current?.click()}>
            <Upload size={16} />
            Import
          </button>
          <input ref={fileInputRef} className="sr-only" type="file" accept="application/json,.json" onChange={importJson} />
        </div>
      </header>

      <main>
        {importMessage && (
          <motion.div className="notice" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
            {importMessage}
          </motion.div>
        )}

        <section className="stats-grid" aria-label="Financial summary">
          <StatCard icon={ArrowUpCircle} label="Total income" value={formatCurrency(summary.allTime.income)} detail={`${formatCurrency(summary.monthly.income)} this month`} tone="positive" />
          <StatCard icon={ArrowDownCircle} label="Total expenses" value={formatCurrency(summary.allTime.expenses)} detail={`${formatCurrency(summary.monthly.expenses)} this month`} tone="negative" />
          <StatCard icon={PiggyBank} label="Net savings" value={formatCurrency(summary.allTime.net)} detail={`${formatCurrency(summary.monthly.net)} current month`} tone="accent" />
          <StatCard icon={Gauge} label="Savings rate" value={`${Math.round(summary.savingsRate)}%`} detail="Based on current month" tone="neutral" />
          <StatCard icon={Target} label="Budget usage" value={`${Math.round(summary.budgetUsage)}%`} detail={`${formatCurrency(summary.remainingBudget)} remaining`} tone={summary.budgetUsage > 100 ? 'negative' : 'positive'} />
        </section>

        <section className="dashboard-grid">
          <motion.article className="dashboard-card transaction-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
            <div className="section-heading">
              <div>
                <ReceiptText size={18} aria-hidden="true" />
                <h2>Transaction manager</h2>
              </div>
              <span>{filteredTransactions.length} shown</span>
            </div>

            <form className="transaction-form" onSubmit={handleSubmit}>
              <label>
                Title
                <input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Client invoice, groceries..." />
              </label>
              <label>
                Amount
                <input type="number" min="0" step="0.01" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} placeholder="0.00" />
              </label>
              <label>
                Type
                <select value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value })}>
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </label>
              <label>
                Category
                <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Date
                <input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />
              </label>
              <label className="note-field">
                Note
                <input value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} placeholder="Optional context" />
              </label>
              <button className="primary-button" type="submit">
                <Plus size={16} />
                Add transaction
              </button>
            </form>

            <div className="filters">
              <label className="search-field">
                <Search size={16} aria-hidden="true" />
                <input value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} placeholder="Search transactions" />
              </label>
              <select value={filters.category} onChange={(event) => setFilters({ ...filters, category: event.target.value })} aria-label="Filter by category">
                {activeCategories.map((category) => (
                  <option key={category} value={category}>
                    {category === 'all' ? 'All categories' : category}
                  </option>
                ))}
              </select>
              <select value={filters.type} onChange={(event) => setFilters({ ...filters, type: event.target.value })} aria-label="Filter by type">
                <option value="all">All types</option>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
              <select value={filters.range} onChange={(event) => setFilters({ ...filters, range: event.target.value })} aria-label="Filter by date range">
                <option value="month">This month</option>
                <option value="last">Last month</option>
                <option value="all">All time</option>
              </select>
            </div>

            <div className="transaction-list">
              <AnimatePresence initial={false}>
                {filteredTransactions.map((transaction) => (
                  <motion.div
                    className="transaction-row"
                    key={transaction.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -16 }}
                  >
                    <div className={`type-dot ${transaction.type}`} aria-hidden="true" />
                    <div className="transaction-main">
                      <strong>{transaction.title}</strong>
                      <span>
                        {transaction.category} · {transaction.date}
                      </span>
                      {transaction.note && <small>{transaction.note}</small>}
                    </div>
                    <div className={`transaction-amount ${transaction.type}`}>
                      {transaction.type === 'expense' ? '-' : '+'}
                      {formatCurrency(transaction.amount, true)}
                    </div>
                    <button className="icon-button danger" type="button" onClick={() => deleteTransaction(transaction.id)} aria-label={`Delete ${transaction.title}`}>
                      <Trash2 size={16} />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
              {filteredTransactions.length === 0 && <div className="empty-state">No transactions match these filters.</div>}
            </div>
          </motion.article>

          <aside className="side-stack">
            <motion.section className="dashboard-card control-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.05 }}>
              <div className="section-heading">
                <div>
                  <Gauge size={18} aria-hidden="true" />
                  <h2>Budget tracker</h2>
                </div>
              </div>
              <label>
                Monthly budget
                <input type="number" min="0" value={settings.monthlyBudget} onChange={(event) => updateSettings({ monthlyBudget: Number(event.target.value) || 0 })} />
              </label>
              <div className="progress-meta">
                <span>{formatCurrency(summary.monthly.expenses)} spent</span>
                <strong className={summary.remainingBudget < 0 ? 'danger-text' : ''}>{formatCurrency(summary.remainingBudget)} left</strong>
              </div>
              <div className={`progress-track ${summary.budgetUsage > 100 ? 'over' : ''}`}>
                <motion.div initial={false} animate={{ width: `${budgetPercent}%` }} />
              </div>
            </motion.section>

            <motion.section className="dashboard-card control-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.1 }}>
              <div className="section-heading">
                <div>
                  <Target size={18} aria-hidden="true" />
                  <h2>Savings goal</h2>
                </div>
              </div>
              <label>
                Goal amount
                <input type="number" min="0" value={settings.savingsGoal} onChange={(event) => updateSettings({ savingsGoal: Number(event.target.value) || 0 })} />
              </label>
              <div className="progress-meta">
                <span>{formatCurrency(summary.savedForGoal)} saved</span>
                <strong>{Math.round(summary.goalProgress)}%</strong>
              </div>
              <div className="progress-track savings">
                <motion.div initial={false} animate={{ width: `${savingsPercent}%` }} />
              </div>
            </motion.section>

            <motion.section className="dashboard-card insights-card" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: 0.15 }}>
              <div className="section-heading">
                <div>
                  <Brain size={18} aria-hidden="true" />
                  <h2>Smart insights</h2>
                </div>
                <span>Local rules</span>
              </div>
              <ul>
                {insights.map((insight) => (
                  <li key={insight}>{insight}</li>
                ))}
              </ul>
            </motion.section>
          </aside>
        </section>

        <section className="charts-grid" aria-label="Financial charts">
          <ChartCard title="Monthly income vs expenses" icon={CalendarDays}>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" />
                <YAxis tickFormatter={(value) => `$${value / 1000}k`} />
                <Tooltip formatter={(value) => formatCurrency(value)} contentStyle={{ borderRadius: 12 }} />
                <Legend />
                <Line type="monotone" dataKey="income" stroke="#63e6be" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="expenses" stroke="#ff9f7a" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Spending by category" icon={ReceiptText}>
            {categorySpending.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={categorySpending} dataKey="value" nameKey="name" innerRadius={68} outerRadius={104} paddingAngle={4}>
                    {categorySpending.map((entry, index) => (
                      <Cell key={entry.name} fill={chartPalette[index % chartPalette.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(value)} contentStyle={{ borderRadius: 12 }} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart label="Add monthly expenses to see category mix." />
            )}
          </ChartCard>

          <ChartCard title="Budget vs actual" icon={Gauge}>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={budgetActual}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" />
                <YAxis tickFormatter={(value) => `$${value / 1000}k`} />
                <Tooltip formatter={(value) => formatCurrency(value)} contentStyle={{ borderRadius: 12 }} />
                <Legend />
                <Bar dataKey="budget" fill="#7aa7ff" radius={[8, 8, 0, 0]} />
                <Bar dataKey="actual" fill="#f8d66d" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard title="Weekly cashflow" icon={PiggyBank}>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={weeklyCashflow}>
                <defs>
                  <linearGradient id="cashflowGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#63e6be" stopOpacity={0.55} />
                    <stop offset="95%" stopColor="#63e6be" stopOpacity={0.04} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="week" />
                <YAxis tickFormatter={(value) => `$${value / 1000}k`} />
                <Tooltip formatter={(value) => formatCurrency(value)} contentStyle={{ borderRadius: 12 }} />
                <Area type="monotone" dataKey="cashflow" stroke="#63e6be" strokeWidth={3} fill="url(#cashflowGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </ChartCard>
        </section>
      </main>
    </div>
  );
}

export default App;
