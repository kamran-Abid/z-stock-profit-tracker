import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowDownRight, ArrowUpRight, BarChart3, BriefcaseBusiness, Check, ChevronRight,
  CircleHelp, Clock3, Moon, Plus, Search, Sun, Trash2, TrendingUp, Wallet
} from 'lucide-react';
import '@fontsource-variable/inter';
import { calculateTrade } from './calculations.js';
import './styles.css';

const initialInputs = {
  symbol: 'NVDA',
  investment: 10000,
  buyPrice: 125,
  shares: 80,
  sellPrice: 150,
  changePercent: 20,
  buyCommission: 0.1,
  sellCommission: 0.1,
  otherCharges: 5,
  taxRate: 15
};

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const formatMoney = value => currency.format(Number.isFinite(value) ? value : 0);
const formatPercent = value => `${(Number.isFinite(value) ? value : 0).toFixed(2)}%`;

function App() {
  const [inputs, setInputs] = useState(initialInputs);
  const [scenarios, setScenarios] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [scenarioName, setScenarioName] = useState('');
  const [tab, setTab] = useState('calculator');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('zstock-theme') === 'dark');
  const results = useMemo(() => calculateTrade(inputs), [inputs]);
  const isProfit = results.netProfit >= 0;

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'light';
    localStorage.setItem('zstock-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    refreshScenarios(true);
  }, []);

  async function refreshScenarios(restoreLatest = false) {
    try {
      const response = await fetch('/api/scenarios');
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to load saved calculations.');
      setScenarios(data);
      if (restoreLatest && data.length) loadScenario(data[0]);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function loadScenario(scenario) {
    setInputs({ ...initialInputs, ...scenario.inputs });
    setScenarioName(scenario.name);
    setSelectedId(scenario.id);
    setTab('calculator');
    setMessage(`Loaded ${scenario.name}`);
    setError('');
  }

  function setField(field, rawValue) {
    const value = rawValue === '' ? '' : Number(rawValue);
    setInputs(current => {
      const next = { ...current, [field]: value };
      if (field === 'investment' && Number(next.buyPrice) > 0) {
        next.shares = Number(value || 0) / Number(next.buyPrice);
      } else if (field === 'buyPrice') {
        next.shares = Number(value) > 0 ? Number(next.investment || 0) / Number(value) : 0;
        if (Number(next.changePercent) > -100) next.sellPrice = Number(value || 0) * (1 + Number(next.changePercent || 0) / 100);
      } else if (field === 'shares') {
        next.investment = Number(value || 0) * Number(next.buyPrice || 0);
      } else if (field === 'sellPrice' && Number(next.buyPrice) > 0) {
        next.changePercent = (Number(value || 0) / Number(next.buyPrice) - 1) * 100;
      } else if (field === 'changePercent') {
        next.sellPrice = Number(next.buyPrice || 0) * (1 + Number(value || 0) / 100);
      }
      return next;
    });
    setMessage('');
    setError('');
  }

  async function saveScenario(update = false) {
    try {
      const name = scenarioName.trim() || `${inputs.symbol || 'Stock'} scenario`;
      const payload = { name, inputs };
      const endpoint = update && selectedId ? `/api/scenarios/${selectedId}` : '/api/scenarios';
      const response = await fetch(endpoint, {
        method: update && selectedId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = response.status === 204 ? null : await response.json();
      if (!response.ok) {
        setError(data?.error || 'Unable to save scenario.');
        setMessage('');
        return;
      }
      if (data) {
        setSelectedId(data.id);
        setScenarioName(data.name);
      }
      setMessage(update ? 'Scenario updated.' : 'Scenario saved.');
      setError('');
      await refreshScenarios();
    } catch (requestError) {
      setError(requestError.message || 'Unable to save scenario.');
      setMessage('');
    }
  }

  async function removeScenario(scenario) {
    if (!window.confirm(`Permanently delete "${scenario.name}"?`)) return;
    try {
      const response = await fetch(`/api/scenarios/${scenario.id}`, { method: 'DELETE' });
      if (!response.ok) {
        const data = await response.json();
        setError(data.error || 'Unable to delete scenario.');
        setMessage('');
        return;
      }
      if (selectedId === scenario.id) {
        setSelectedId(null);
        setScenarioName('');
      }
      setScenarios(current => current.filter(item => item.id !== scenario.id));
      setMessage('Scenario deleted.');
      setError('');
    } catch (requestError) {
      setError(requestError.message || 'Unable to delete scenario.');
      setMessage('');
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Z Stock Profit Tracker home">
          <span className="brand-mark"><TrendingUp size={21} strokeWidth={2.5} /></span>
          <span>Z <strong>Stock</strong><small>PROFIT TRACKER</small></span>
        </a>
        <div className="topbar-actions">
          <span className="local-badge"><span /> Local workspace</span>
          <button className="icon-button theme-toggle" aria-label={`Switch to ${darkMode ? 'light' : 'dark'} mode`} onClick={() => setDarkMode(value => !value)}>
            {darkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <span className="avatar">Z</span>
        </div>
      </header>

      <main className="page-content">
        <section className="welcome-row">
          <div>
            <p className="eyebrow">YOUR PORTFOLIO, AT A GLANCE</p>
            <h1>Stock profit tracker</h1>
            <p className="subheading">Plan your trades. Understand your returns.</p>
          </div>
          <div className="date-chip"><Clock3 size={15} /> Calculations update instantly</div>
        </section>

        <nav className="tabs" aria-label="Main navigation">
          <button className={tab === 'calculator' ? 'tab active' : 'tab'} onClick={() => setTab('calculator')}><BarChart3 size={17} /> Calculator</button>
          <button className={tab === 'scenarios' ? 'tab active' : 'tab'} onClick={() => setTab('scenarios')}><BriefcaseBusiness size={17} /> Saved scenarios <span className="count">{scenarios.length}</span></button>
        </nav>

        {error && <div role="alert" className="notice error-notice">{error}</div>}
        {message && <div role="status" className="notice success-notice"><Check size={16} /> {message}</div>}

        {tab === 'calculator' ? (
          <div className="dashboard-grid">
            <section className="panel calculator-panel">
              <div className="panel-heading">
                <div className="heading-icon"><Wallet size={19} /></div>
                <div><h2>Trade details</h2><p>Enter your buy and sell information</p></div>
              </div>

              <div className="form-grid">
                <Field label="Stock name or symbol" adornment={<Search size={16} />} className="full-field">
                  <input value={inputs.symbol} onChange={event => setInputs(current => ({ ...current, symbol: event.target.value }))} placeholder="e.g. AAPL" aria-label="Stock name or symbol" />
                </Field>
                <Field label="Amount invested" prefix="$">
                  <input type="number" min="0" step="any" value={inputs.investment} onChange={event => setField('investment', event.target.value)} />
                </Field>
                <Field label="Buy price per share" prefix="$">
                  <input type="number" min="0" step="any" value={inputs.buyPrice} onChange={event => setField('buyPrice', event.target.value)} />
                </Field>
                <Field label="Total shares" adornment={<CircleHelp size={15} />} hint="Auto-calculated from investment">
                  <input type="number" min="0" step="any" value={inputs.shares} onChange={event => setField('shares', event.target.value)} />
                </Field>
                <Field label="Sell price per share" prefix="$">
                  <input type="number" min="0" step="any" value={inputs.sellPrice} onChange={event => setField('sellPrice', event.target.value)} />
                </Field>
                <Field label="Price change" suffix="%">
                  <input type="number" min="-100" step="any" value={inputs.changePercent} onChange={event => setField('changePercent', event.target.value)} />
                </Field>
              </div>

              <details className="fee-settings">
                <summary>Commissions, charges &amp; tax <ChevronRight size={16} /></summary>
                <div className="form-grid fee-grid">
                  <Field label="Buy commission" suffix="%"><input type="number" min="0" max="100" step="any" value={inputs.buyCommission} onChange={event => setField('buyCommission', event.target.value)} /></Field>
                  <Field label="Sell commission" suffix="%"><input type="number" min="0" max="99.99" step="any" value={inputs.sellCommission} onChange={event => setField('sellCommission', event.target.value)} /></Field>
                  <Field label="Other charges" prefix="$"><input type="number" min="0" step="any" value={inputs.otherCharges} onChange={event => setField('otherCharges', event.target.value)} /></Field>
                  <Field label="Tax on profit" suffix="%"><input type="number" min="0" max="100" step="any" value={inputs.taxRate} onChange={event => setField('taxRate', event.target.value)} /></Field>
                </div>
              </details>

              <div className="save-box">
                <label htmlFor="scenario-name">Save this calculation</label>
                <div className="save-controls">
                  <input id="scenario-name" value={scenarioName} onChange={event => setScenarioName(event.target.value)} placeholder={`${inputs.symbol || 'Stock'} scenario`} maxLength="100" />
                  <button className="button button-primary" onClick={() => saveScenario(false)}><Plus size={16} /> Save new</button>
                </div>
                {selectedId && <button className="update-link" onClick={() => saveScenario(true)}>Update selected scenario</button>}
              </div>
            </section>

            <section className="results-column" aria-live="polite">
              <div className={`profit-card ${isProfit ? 'positive' : 'negative'}`}>
                <div className="profit-card-head">
                  <span>ESTIMATED NET {isProfit ? 'PROFIT' : 'LOSS'}</span>
                  <span className="profit-icon">{isProfit ? <ArrowUpRight size={19} /> : <ArrowDownRight size={19} />}</span>
                </div>
                <div className="profit-amount">{formatMoney(Math.abs(results.netProfit))}</div>
                <div className="profit-foot">
                  <span className="return-pill">{formatPercent(results.roi)} ROI</span>
                  <span>After commissions &amp; tax</span>
                </div>
              </div>

              <div className="panel overview-panel">
                <div className="panel-heading compact-heading">
                  <div className="heading-icon"><BarChart3 size={18} /></div>
                  <div><h2>Profit analysis</h2><p>{inputs.symbol || 'Your stock'} · {Number(results.shares).toLocaleString('en-US', { maximumFractionDigits: 4 })} shares</p></div>
                </div>
                <div className="metric-list">
                  <Metric label="Actual purchase amount" value={formatMoney(results.purchaseAmount)} />
                  <Metric label="Actual sale amount" value={formatMoney(results.saleAmount)} />
                  <Metric label="Buy commission" value={formatMoney(results.buyCommissionAmount)} muted />
                  <Metric label="Sell commission & charges" value={formatMoney(results.sellCommissionAmount + results.otherCharges)} muted />
                  <Metric label="Tax on profit" value={formatMoney(results.taxAmount)} muted />
                  <Metric label="After-tax proceeds" value={formatMoney(results.afterTaxProceeds)} strong />
                </div>
                <div className="break-even"><span>Break-even selling price</span><strong>{formatMoney(results.breakEvenPrice)} <small>per share</small></strong></div>
              </div>
              <p className="disclaimer">Estimates are for planning purposes and do not include external market data.</p>
            </section>
          </div>
        ) : (
          <section className="panel scenarios-panel">
            <div className="panel-heading scenarios-heading">
              <div className="heading-icon"><BriefcaseBusiness size={19} /></div>
              <div><h2>Saved scenarios</h2><p>Your calculations are stored locally on this device.</p></div>
              <button className="button button-primary" onClick={() => { setTab('calculator'); setSelectedId(null); setScenarioName(''); }}><Plus size={16} /> New calculation</button>
            </div>
            {scenarios.length ? (
              <div className="scenario-list">
                {scenarios.map(scenario => {
                  const calculation = calculateTrade(scenario.inputs);
                  return (
                    <article className="scenario-card" key={scenario.id}>
                      <button className="scenario-open" onClick={() => loadScenario(scenario)}>
                        <span className="scenario-symbol">{(scenario.inputs.symbol || 'ST').slice(0, 3).toUpperCase()}</span>
                        <span className="scenario-info"><strong>{scenario.name}</strong><small>{scenario.inputs.symbol || 'Stock'} · Updated {new Date(`${scenario.updatedAt.replace(' ', 'T')}Z`).toLocaleString()}</small></span>
                        <span className={calculation.netProfit >= 0 ? 'scenario-value positive-text' : 'scenario-value negative-text'}>{formatMoney(calculation.netProfit)}<small>net result</small></span>
                        <ChevronRight className="scenario-chevron" size={18} />
                      </button>
                      <button className="icon-button delete-button" aria-label={`Delete ${scenario.name}`} onClick={() => removeScenario(scenario)}><Trash2 size={17} /></button>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state"><div className="empty-icon"><BriefcaseBusiness size={22} /></div><h3>No saved scenarios yet</h3><p>Save a calculation to compare and revisit your trade ideas.</p><button className="button button-primary" onClick={() => setTab('calculator')}><Plus size={16} /> Start calculating</button></div>
            )}
          </section>
        )}

        <footer className="page-footer"><span>© {new Date().getFullYear()} Z Stock Profit Tracker</span><span>Private by design · Stored on this device</span></footer>
      </main>
    </div>
  );
}

function Field({ label, prefix, suffix, adornment, hint, className = '', children }) {
  return (
    <label className={`field ${className}`}>
      <span className="field-label">{label}{adornment && <span className="field-adornment">{adornment}</span>}</span>
      <span className="input-wrap">{prefix && <span className="input-affix">{prefix}</span>}{children}{suffix && <span className="input-affix">{suffix}</span>}</span>
      {hint && <small className="field-hint">{hint}</small>}
    </label>
  );
}

function Metric({ label, value, muted = false, strong = false }) {
  return <div className={`metric-row${muted ? ' muted' : ''}${strong ? ' strong' : ''}`}><span>{label}</span><strong>{value}</strong></div>;
}

createRoot(document.getElementById('root')).render(<App />);
