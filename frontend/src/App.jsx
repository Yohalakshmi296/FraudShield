import { useEffect, useMemo, useState } from "react";
import {
  Activity, AlertTriangle, ArrowDownToLine, ArrowUpRight, BrainCircuit,
  CheckCircle2, ChevronRight, CircleHelp, Clock3, Database, FileUp,
  Gauge, LayoutDashboard, LoaderCircle, RefreshCw, ShieldCheck,
  ShieldAlert, UploadCloud, X
} from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip,
  XAxis, YAxis, PieChart, Pie, Cell
} from "recharts";
import { api } from "./api";

const featureNames = ["Time", ...Array.from({ length: 28 }, (_, i) => `V${i + 1}`), "Amount"];

function money(value) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(value || 0));
}
function percent(value) { return `${(Number(value || 0) * 100).toFixed(2)}%`; }

function App() {
  const [page, setPage] = useState("Overview");
  const [health, setHealth] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [history, setHistory] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [transaction, setTransaction] = useState(() => Object.fromEntries(featureNames.map(k => [k, 0])));
  const [prediction, setPrediction] = useState(null);
  const [bulk, setBulk] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);

  async function refresh() {
    try {
      const [h, d, m, rows] = await Promise.all([
        api.health(), api.dashboard(), api.metrics(), api.history()
      ]);
      setHealth(h); setDashboard(d); setMetrics(m); setHistory(rows);
      setError("");
    } catch (e) {
      setHealth({ model_loaded: false });
      setError(e.message);
    }
  }
  useEffect(() => { refresh(); }, []);

  function changeFeature(name, value) {
    setTransaction(prev => ({ ...prev, [name]: value }));
  }

  async function loadSample() {
    setBusy(true); setError(""); setSuccess("");
    try {
      const sample = await api.sample();
      setTransaction(sample);
      setPrediction(null);
      setSuccess("Sample transaction loaded from your local dataset. Its original Class label is not shown.");
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  async function runPrediction(e) {
    e.preventDefault(); setBusy(true); setError(""); setSuccess(""); setPrediction(null);
    try {
      const payload = Object.fromEntries(featureNames.map(k => [k, Number(transaction[k])]));
      const result = await api.predict(payload);
      setPrediction(result);
      setSuccess("Transaction analysed successfully.");
      await refresh();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  async function runBulk(e) {
    e.preventDefault();
    if (!selectedFile) { setError("Choose a CSV file first."); return; }
    setBusy(true); setError(""); setSuccess(""); setBulk(null);
    try {
      const result = await api.bulk(selectedFile);
      setBulk(result);
      setSuccess(`${result.total} transactions analysed.`);
      await refresh();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }

  const chartData = useMemo(() => {
    const reversed = [...history].reverse();
    return reversed.map((row, i) => ({
      name: `#${row.id}`,
      risk: Number((row.probability * 100).toFixed(2)),
      fraud: row.prediction
    }));
  }, [history]);

  const pieData = dashboard ? [
    { name: "Likely legitimate", value: dashboard.legitimate },
    { name: "Potential fraud", value: dashboard.fraud_detected }
  ] : [];

  const nav = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "Predict", icon: Gauge },
    { name: "Bulk analysis", icon: FileUp },
    { name: "Model performance", icon: BrainCircuit },
    { name: "History", icon: Clock3 }
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><ShieldCheck size={22}/></div>
          <div><strong>FraudShield</strong><span>TRANSACTION INTELLIGENCE</span></div>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav>
          {nav.map(item => {
            const Icon = item.icon;
            return <button key={item.name} className={`nav-item ${page === item.name ? "active" : ""}`} onClick={() => { setPage(item.name); setError(""); setSuccess(""); }}>
              <Icon size={18}/><span>{item.name}</span>{page === item.name && <ChevronRight size={15} className="nav-chevron"/>}
            </button>;
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="status-card">
            <div className="status-top"><span className={`status-dot ${health?.model_loaded ? "online" : ""}`}></span><span>{health?.model_loaded ? "Model online" : "Model unavailable"}</span></div>
            <p>{health?.model_loaded ? "Prediction service is ready." : "Train the model and start the API."}</p>
          </div>
          <div className="profile"><div className="avatar">FS</div><div><strong>FraudShield Demo</strong><span>Local environment</span></div></div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> <strong>{page}</strong></div>
          <div className="top-actions">
            <div className={`api-pill ${health?.model_loaded ? "ready" : "not-ready"}`}><span className="status-dot"></span>{health?.model_loaded ? "API connected" : "API not ready"}</div>
            <button className="icon-button" title="Refresh data" onClick={refresh}><RefreshCw size={17}/></button>
          </div>
        </header>

        <div className="content">
          {error && <div className="alert error"><AlertTriangle size={18}/><span>{error}</span><button onClick={() => setError("")}><X size={16}/></button></div>}
          {success && <div className="alert success"><CheckCircle2 size={18}/><span>{success}</span><button onClick={() => setSuccess("")}><X size={16}/></button></div>}

          {page === "Overview" && <Overview dashboard={dashboard} history={history} chartData={chartData} pieData={pieData} metrics={metrics} setPage={setPage}/>}
          {page === "Predict" && <section>
            <PageHeading eyebrow="REAL-TIME SCORING" title="Transaction prediction" subtitle="Score one transaction using the 30 anonymised features expected by the trained model."/>
            <div className="two-col">
              <div className="panel">
                <div className="panel-head"><div><h3>Transaction features</h3><p>All fields are required by the dataset schema.</p></div><button className="btn btn-secondary btn-small" onClick={loadSample} disabled={busy}><RefreshCw size={14}/> Load sample</button></div>
                <form onSubmit={runPrediction}>
                  <div className="feature-grid">
                    {featureNames.map(name => <label className="field" key={name}><span>{name}{name === "Amount" ? " (dataset currency)" : ""}</span><input type="number" step="any" required value={transaction[name] ?? 0} onChange={e => changeFeature(name, e.target.value)} /></label>)}
                  </div>
                  <button className="btn btn-primary full" type="submit" disabled={busy || !health?.model_loaded}>{busy ? <LoaderCircle className="spin" size={17}/> : <Activity size={17}/>} Analyse transaction</button>
                </form>
              </div>
              <div className="panel result-panel">
                <div className="panel-head"><div><h3>Prediction result</h3><p>Model output for the submitted transaction.</p></div></div>
                {prediction ? <PredictionCard result={prediction}/> : <div className="empty-state"><div className="empty-icon"><BrainCircuit size={28}/></div><h3>Awaiting transaction</h3><p>Enter values or load a sample transaction, then run the analysis.</p></div>}
                <div className="info-note"><CircleHelp size={16}/><span>The probability is a model score, not a guaranteed real-world fraud probability. Dataset features are anonymised.</span></div>
              </div>
            </div>
          </section>}

          {page === "Bulk analysis" && <section>
            <PageHeading eyebrow="BATCH PROCESSING" title="Bulk transaction analysis" subtitle="Upload a CSV to score multiple transactions in one request."/>
            <div className="panel upload-panel">
              <form onSubmit={runBulk}>
                <label className="dropzone">
                  <input type="file" accept=".csv,text/csv" onChange={e => { setSelectedFile(e.target.files?.[0] || null); setBulk(null); }}/>
                  <div className="upload-icon"><UploadCloud size={28}/></div>
                  <h3>{selectedFile ? selectedFile.name : "Choose a CSV file"}</h3>
                  <p>{selectedFile ? `${(selectedFile.size / 1024 / 1024).toFixed(2)} MB · Click to change` : "Drag and drop is not enabled yet — click here to browse your files."}</p>
                  <span className="file-type">CSV · Maximum 15 MB · 10,000 rows</span>
                </label>
                <div className="upload-guidance"><strong>Required columns</strong><p><code>Time</code>, <code>Amount</code>, and <code>V1</code> through <code>V28</code>. The Kaggle dataset CSV already has these columns. Its <code>Class</code> column is ignored for prediction.</p></div>
                <button className="btn btn-primary" type="submit" disabled={busy || !selectedFile || !health?.model_loaded}>{busy ? <LoaderCircle className="spin" size={17}/> : <FileUp size={17}/>} Analyse CSV</button>
              </form>
            </div>
            {bulk && <div className="panel bulk-results"><div className="panel-head"><div><h3>Batch results</h3><p>{bulk.filename}</p></div><span className="tag success-tag">Completed</span></div><div className="stats-grid compact"><Stat label="Analysed" value={bulk.total.toLocaleString()} icon={Database}/><Stat label="Potential fraud" value={bulk.fraud_detected.toLocaleString()} icon={ShieldAlert}/><Stat label="Likely legitimate" value={bulk.legitimate.toLocaleString()} icon={ShieldCheck}/></div><ResultsTable rows={bulk.results.slice(0, 30)}/><p className="muted small">Showing up to 30 rows. All results are saved to local history.</p></div>}
          </section>}

          {page === "Model performance" && <section>
            <PageHeading eyebrow="MODEL EVALUATION" title="Model performance" subtitle="Metrics calculated on a stratified holdout test set during training."/>
            {!metrics ? <div className="panel empty-state"><h3>Metrics not available</h3><p>Train the model using <code>python train.py</code> in the backend folder.</p></div> : <>
              <div className="panel model-banner"><div className="model-icon"><BrainCircuit size={25}/></div><div><span className="eyebrow">SELECTED MODEL</span><h2>{metrics.selected_model}</h2><p>Threshold: {metrics.threshold} · Test rows: {metrics.test_rows?.toLocaleString()}</p></div></div>
              {Object.entries(metrics.models || {}).map(([name, m]) => <div className="panel metric-panel" key={name}><div className="panel-head"><div><h3>{name}</h3><p>Evaluation at classification threshold 0.5</p></div><span className={name === metrics.selected_model ? "tag success-tag" : "tag"}>{name === metrics.selected_model ? "Selected" : "Compared"}</span></div><div className="metric-grid">{[["Accuracy",m.accuracy],["Precision",m.precision],["Recall",m.recall],["F1-score",m.f1],["ROC-AUC",m.roc_auc],["PR-AUC",m.pr_auc]].map(([label,value]) => <div className="metric-tile" key={label}><span>{label}</span><strong>{Number(value).toFixed(4)}</strong></div>)}</div><div className="confusion"><strong>Confusion matrix</strong><div className="confusion-grid"><div><span>True negatives</span><b>{m.confusion_matrix.true_negative.toLocaleString()}</b></div><div><span>False positives</span><b>{m.confusion_matrix.false_positive.toLocaleString()}</b></div><div><span>False negatives</span><b>{m.confusion_matrix.false_negative.toLocaleString()}</b></div><div><span>True positives</span><b>{m.confusion_matrix.true_positive.toLocaleString()}</b></div></div></div></div>)}
             
            </>}
          </section>}

          {page === "History" && <section>
            <PageHeading eyebrow="AUDIT TRAIL" title="Prediction history" subtitle="Recent predictions stored in your local SQLite database."/>
            <div className="panel"><div className="panel-head"><div><h3>Recent transactions</h3><p>{history.length} records returned</p></div></div><ResultsTable rows={history}/></div>
          </section>}
          
        </div>
      </main>
    </div>
  );
}

function PageHeading({ eyebrow, title, subtitle }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{subtitle}</p></div></div>;
}
function Stat({ label, value, icon: Icon, sub }) {
  return <div className="stat-card"><div className="stat-top"><span>{label}</span><div className="stat-icon"><Icon size={18}/></div></div><strong>{value ?? "—"}</strong><small>{sub || "From this local app session"}</small></div>;
}
function Overview({ dashboard, history, chartData, pieData, metrics, setPage }) {
  return <section>
    <div className="welcome-row"><div><div className="eyebrow">FRAUD MONITORING</div><h1>Overview</h1><p>Monitor transaction scoring activity and model health.</p></div><button className="btn btn-primary" onClick={() => setPage("Predict")}><Activity size={16}/> New prediction</button></div>
    <div className="stats-grid">
      <Stat label="Transactions analysed" value={(dashboard?.total_analyzed ?? 0).toLocaleString()} icon={Database}/>
      <Stat label="Potential fraud detected" value={(dashboard?.fraud_detected ?? 0).toLocaleString()} icon={ShieldAlert} sub="Flagged by the current model threshold"/>
      <Stat label="Likely legitimate" value={(dashboard?.legitimate ?? 0).toLocaleString()} icon={ShieldCheck}/>
      <Stat label="Flagged rate" value={`${dashboard?.fraud_rate ?? 0}%`} icon={Gauge} sub="Of transactions scored in this app"/>
    </div>
    <div className="dashboard-grid">
      <div className="panel chart-panel"><div className="panel-head"><div><h3>Recent risk scores</h3><p>Fraud score for the latest saved predictions</p></div><span className="tag">Latest {chartData.length}</span></div>
        {chartData.length ? <div className="chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData}><defs><linearGradient id="riskFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7c6cf2" stopOpacity={0.28}/><stop offset="95%" stopColor="#7c6cf2" stopOpacity={0.01}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" stroke="#263247"/><XAxis dataKey="name" tick={{fill:"#8290a6",fontSize:11}} axisLine={false} tickLine={false}/><YAxis domain={[0,100]} tick={{fill:"#8290a6",fontSize:11}} axisLine={false} tickLine={false} tickFormatter={v=>`${v}%`}/><Tooltip contentStyle={{background:"#111c2d",border:"1px solid #2b3950",borderRadius:10,color:"#edf2fa"}} formatter={v=>[`${v}%`,"Risk score"]}/><Area type="monotone" dataKey="risk" stroke="#8b7cf6" strokeWidth={2.5} fill="url(#riskFill)"/></AreaChart></ResponsiveContainer></div> : <EmptyChart text="Run a prediction to start building your risk trend."/>}
      </div>
      <div className="panel chart-panel"><div className="panel-head"><div><h3>Prediction distribution</h3><p>Current session results</p></div></div>
        {dashboard?.total_analyzed ? <><div className="donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={pieData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={86} paddingAngle={3} stroke="none">{pieData.map((entry,i)=><Cell key={entry.name} fill={i===0?"#2caa89":"#ef806f"}/>)}</Pie><Tooltip contentStyle={{background:"#111c2d",border:"1px solid #2b3950",borderRadius:10,color:"#edf2fa"}}/></PieChart></ResponsiveContainer><div className="donut-center"><strong>{dashboard.total_analyzed}</strong><span>analysed</span></div></div><div className="legend"><span><i className="green-dot"></i>Likely legitimate <b>{dashboard.legitimate}</b></span><span><i className="red-dot"></i>Potential fraud <b>{dashboard.fraud_detected}</b></span></div></> : <EmptyChart text="Distribution appears after your first prediction."/>}
      </div>
    </div>
    <div className="panel"><div className="panel-head"><div><h3>Recent predictions</h3><p>Latest activity saved in your local database</p></div><button className="text-button" onClick={()=>setPage("History")}>View history <ArrowUpRight size={14}/></button></div><ResultsTable rows={history.slice(0,6)}/></div>
    <div className="bottom-callout"><div className="callout-icon"><BrainCircuit size={20}/></div><div><strong>{metrics?.selected_model || "Model not trained"}</strong><p>{metrics ? `Selected using holdout PR-AUC. Model test PR-AUC: ${metrics.models?.[metrics.selected_model]?.pr_auc ?? "N/A"}.` : "Train the model to enable transaction scoring and evaluation."}</p></div><button className="text-button" onClick={()=>setPage("Model performance")}>Model details <ChevronRight size={15}/></button></div>
  </section>;
}
function EmptyChart({text}) { return <div className="empty-chart"><Activity size={24}/><p>{text}</p></div>; }
function PredictionCard({result}) {
  const flagged = result.prediction === 1;
  return <div className="prediction-output">
    <div className={`prediction-symbol ${flagged?"danger":"safe"}`}>{flagged?<ShieldAlert size={30}/>:<ShieldCheck size={30}/>}</div>
    <span className="eyebrow">MODEL CLASSIFICATION</span>
    <h2 className={flagged?"danger-text":"safe-text"}>{result.label}</h2>
    <p>Transaction #{result.id} · {money(result.amount)}</p>
    <div className="probability"><div className="probability-head"><span>Fraud score</span><strong>{percent(result.fraud_probability)}</strong></div><div className="progress"><span style={{width:`${Math.min(100,result.fraud_probability*100)}%`}}/></div></div>
    <div className="risk-row"><span>Risk level</span><b className={`risk-tag ${result.risk.toLowerCase()}`}>{result.risk}</b></div>
  </div>;
}
function ResultsTable({rows}) {
  if (!rows?.length) return <div className="table-empty"><Database size={20}/><span>No predictions yet. Run a prediction to see records here.</span></div>;
  return <div className="table-scroll"><table><thead><tr><th>ID</th><th>Time</th><th>Amount</th><th>Fraud score</th><th>Classification</th><th>Source</th></tr></thead><tbody>{rows.map(row=><tr key={row.id}><td className="mono">#{row.id}</td><td>{row.created_at ? new Date(row.created_at).toLocaleString() : "—"}</td><td>{money(row.amount)}</td><td><div className="score-cell"><span>{percent(row.probability ?? row.fraud_probability)}</span><div className="mini-progress"><i style={{width:`${Math.min(100,(row.probability ?? row.fraud_probability)*100)}%`}}/></div></div></td><td><span className={`status-label ${row.prediction ? "flagged":"normal"}`}>{row.prediction ? "Potential fraud":"Likely legitimate"}</span></td><td>{row.source || "single"}</td></tr>)}</tbody></table></div>;
}
export default App;
