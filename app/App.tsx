import {useMemo, useState} from 'react';
import {
  Area, CartesianGrid, ComposedChart, Line, LineChart,
  ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import {
  FaArrowRight, FaBookOpen, FaChartLine, FaCheckCircle, FaChevronDown,
  FaExclamationTriangle, FaFlask, FaInfoCircle, FaPlus, FaRedo,
  FaRegClock, FaShieldAlt, FaSlidersH, FaTrash,
} from 'react-icons/fa';
import {runModel, likelihoodScore, type Week, type Economics} from './model';
import './App.css';

type Scenario = 'plateau' | 'growing' | 'specialist' | 'own' | 'edited';
// Simulated examples for demonstration; no workplace observations are bundled.
const initialEconomics: Economics = {
  hourlyValue: 180, minutesSaved: 18, realizedFraction: .65,
  reworkMinutes: 4, variableCost: 2, fixedWeeklyCost: 7500,
};
const examples: Record<'plateau'|'growing'|'specialist', {population:number; weeks:Week[]; economics:Economics}> = {
  plateau: {
    population:250, economics:initialEconomics,
    weeks:[
      {active:70,retained:0,attempts:150,successes:120},
      {active:112,retained:60,attempts:266,successes:210},
      {active:149,retained:103,attempts:370,successes:304},
      {active:174,retained:139,attempts:432,successes:355},
      {active:160,retained:153,attempts:412,successes:345},
      {active:148,retained:140,attempts:384,successes:320},
    ],
  },
  growing: {
    population:250, economics:{...initialEconomics,fixedWeeklyCost:6000},
    weeks:[
      {active:35,retained:0,attempts:85,successes:63},
      {active:58,retained:30,attempts:138,successes:109},
      {active:84,retained:54,attempts:206,successes:174},
      {active:112,retained:80,attempts:292,successes:255},
      {active:141,retained:107,attempts:356,successes:304},
      {active:160,retained:133,attempts:450,successes:385},
    ],
  },
  specialist: {
    population:40,
    economics:{hourlyValue:230,minutesSaved:32,realizedFraction:.75,reworkMinutes:3,variableCost:3,fixedWeeklyCost:9500},
    weeks:[
      {active:11,retained:0,attempts:95,successes:86},
      {active:16,retained:10,attempts:156,successes:145},
      {active:19,retained:15,attempts:180,successes:165},
      {active:18,retained:18,attempts:165,successes:153},
      {active:20,retained:17,attempts:210,successes:195},
      {active:20,retained:19,attempts:230,successes:209},
    ],
  },
};
const cleanRow = (): Week => ({active:0,retained:0,attempts:0,successes:0});
const asNumber = (v: string) => v.trim() === '' ? 0 : Number(v);
const fmt = (v: number, d=0) => Number.isFinite(v) ? v.toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:d}) : '—';
const percent = (v: number, d=0) => `${(v*100).toFixed(d)}%`;
const calcMoney = (v: number, currency:string) => `${currency} ${Math.round(v).toLocaleString('en-US')}`;
function Stat({label, value, detail, tone='normal'}:{label:string;value:string;detail:string;tone?:string}) {
  return <div className={`metric-card metric-${tone}`}><span className="metric-label">{label}</span><strong>{value}</strong><span className="metric-detail">{detail}</span></div>;
}
function Amount({id,label,value,onChange,unit,min=0,max=10000000,step=1,help}:{id:string;label:string;value:number;onChange:(v:number)=>void;unit?:string;min?:number;max?:number;step?:number;help?:string}){
  return <label className="amount-field" htmlFor={id}><span className="field-label">{label}</span><span className="field-input"><input id={id} type="number" min={min} max={max} step={step} value={value} onChange={e=>onChange(asNumber(e.target.value))}/>{unit && <span>{unit}</span>}</span>{help && <span className="field-help">{help}</span>}</label>;
}

export default function App(){
  const [scenario,setScenario] = useState<Scenario>('plateau');
  const [population,setPopulation] = useState(250);
  const [weeks,setWeeks] = useState<Week[]>(examples.plateau.weeks);
  const [economics,setEconomics] = useState<Economics>(initialEconomics);
  const [currency,setCurrency] = useState('SAR');
  const [lookback,setLookback] = useState(2);
  const [horizon,setHorizon] = useState(8);
  const [showMethods,setShowMethods] = useState(false);
  const [likelihoodGuess,setLikelihoodGuess] = useState(80);
  const chosenLookback = Math.min(lookback, Math.max(1,weeks.length-1));
  const analyzed = useMemo(()=>runModel({population,weeks,lookback:chosenLookback,horizon,economics}),[population,weeks,chosenLookback,horizon,economics]);
  const result = analyzed.result;
  const currencyText = (v:number)=>calcMoney(v,currency);
  const isExample = scenario === 'plateau'||scenario === 'growing'||scenario === 'specialist';
  const statusText = isExample ? 'SIMULATED EXAMPLE' : (scenario === 'own' ? 'USER-ENTERED DATA' : 'EDITED SCENARIO');
  const markEdited = ()=>setScenario(previous=>previous==='own'?'own':'edited');

  function loadExample(which:'plateau'|'growing'|'specialist'){
    setScenario(which); setPopulation(examples[which].population);
    setWeeks(examples[which].weeks.map(w=>({...w})));
    setEconomics({...examples[which].economics});
    setLookback(2);setHorizon(8);setLikelihoodGuess(80);
  }
  function startOwn(){
    setScenario('own');setPopulation(250);setWeeks([cleanRow(),cleanRow(),cleanRow()]);
    setEconomics({...initialEconomics});setLookback(2);setHorizon(8);
  }
  function editRow(index:number,field:keyof Week,value:number){
    setWeeks(current=>current.map((w,i)=>i===index?{...w,[field]:value}:w));markEdited();
  }
  function updateEconomic(field:keyof Economics, value:number){setEconomics(current=>({...current,[field]:value}));markEdited();}
  const chartData=useMemo(()=>{
    if(!result) return [];
    const observed = result.historical.map(w=>({week:`W${w.week}`,active:w.active,forecastActive:null as number|null,activeLower:null as number|null,activeUpper:null as number|null, activeRange:null as number[]|null,net:w.net,forecastNet:null as number|null,netRange:null as number[]|null}));
    const last=observed[observed.length-1];
    last.forecastActive=last.active;
    last.forecastNet=last.net;
    return [...observed,...result.projected.map(w=>({week:`W${w.week}`,active:null as number|null,forecastActive:w.active.median,activeLower:w.active.p10,activeUpper:w.active.p90,activeRange:[w.active.p10,w.active.p90],net:null as number|null,forecastNet:w.net.median,netRange:[w.net.p10,w.net.p90]}))];
  },[result]);
  const bestScore=result?likelihoodScore(result.mle.stay,result.counts.stayed,result.counts.stayTrials):0;
  const guessedScore=result?likelihoodScore(likelihoodGuess/100,result.counts.stayed,result.counts.stayTrials):0;
  const likelihoodPoints = useMemo(()=>{
    if(!result)return [];
    const mle=result.mle.stay;
    const probabilities=[...Array.from({length:101},(_,i)=>i/100),mle].sort((a,b)=>a-b);
    return probabilities.map(p=>{
      const score=likelihoodScore(p,result.counts.stayed,result.counts.stayTrials);
      return {p,score:Number.isFinite(score)&&score>=bestScore-12?score:null};
    });
  },[result,bestScore]);
  const copy:Record<string,{title:string;summary:string}>={
    continue:{title:'Continue investing',summary:'Most simulated futures produce positive incremental net value. Continue monitoring and compare against alternative solutions.'},
    improve:{title:'Improve & reassess',summary:'The simulated value outlook is uncertain. Improve task success, cost efficiency, or acquisition and reassess after new evidence.'},
    retire:{title:'Consider retirement',summary:'Most modeled futures lose money on continued operation. Compare repair, replacement, and shutdown before making a decision.'},
    insufficient:{title:'More evidence needed',summary:'The available transitions or task outcomes are insufficient for a defensible stopping recommendation. Use the simulation for exploration only.'},
  };
  const decision = result?.decision || 'insufficient';
    const isDataValid = analyzed.errors.length===0;
  const sourcesNote = isExample || scenario==='edited' ? 'Data: simulated demonstration values created for this project; no actual company observations.' : 'Data: user-entered figures in this session only. Not externally verified or transmitted.';

  return <div className="shell">
    <aside className="sidebar">
      <a className="brand" href="#top" aria-label="AgentWorth home"><span className="brand-icon">A<span>↗</span></span><span className="brand-copy"><strong>AgentWorth</strong><small>Decision Intelligence Lab</small></span></a>
      <div className="sidebar-group"><div className="side-caption">WORKSPACE</div>
        <nav aria-label="Page navigation">
          <a href="#overview"><FaChartLine aria-hidden="true"/> Overview</a>
          <a href="#evidence"><FaSlidersH aria-hidden="true"/> Data Studio</a>
          <a href="#forecast"><FaFlask aria-hidden="true"/> Forecast</a>
          <a href="#model"><FaBookOpen aria-hidden="true"/> Model & methods</a>
        </nav>
      </div>
      <div className="sidebar-foot"><FaShieldAlt aria-hidden="true"/><p>Runs locally in your browser. No network calls, account, or storage required.</p><span>STANFORD · PROBABILITY FOR AI</span></div>
    </aside>
    <main className="main" id="top">
      <header className="topbar"><span>Probability Lab <span className="sep">/</span> Lifecycle Intelligence</span><span className="status-dot"><i/> OFFLINE MODEL</span></header>
      <section className="hero" id="overview"><div className="hero-copy"><span className="hero-kicker">AGENT INVESTMENT RESEARCH LAB</span><h1>Keep investing,<br/><em>improve, or retire?</em></h1><p>Should your organization keep investing in its AI agent, improve it, or consider retirement? Enter weekly outcomes and economic assumptions to explore the forecast and its uncertainty.</p><div className="hero-tags"><span>MLE</span><span>MONTE CARLO</span><span>PEAK ANALYSIS</span></div></div><div className="hero-graphic" aria-hidden="true"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="orbit orbit-three"/><strong>P</strong><span>ROI &gt; 0</span></div></section>

      <div className="head-section"><div><span className="overline">01 / DECISION OUTLOOK</span><h2>From observations to a decision</h2></div><span className={`source-pill ${scenario==='own'?'is-own':''}`}>{statusText}</span></div>
      {!isDataValid && <div className="error-box" role="alert"><FaExclamationTriangle aria-hidden="true"/><div><strong>Fix your data before forecasting</strong><ul>{analyzed.errors.slice(0,5).map((e,i)=><li key={i}>{e}</li>)}</ul></div></div>}
      <div className="metric-grid">
        <Stat label="PROBABILITY OF POSITIVE ROI" value={result?percent(result.pROI,1):'—'} detail={`Net value across the next ${horizon} weeks`} tone="primary"/>
        <Stat label="EXPECTED FUTURE NET VALUE" value={result?currencyText(result.totalNet.mean):'—'} detail="Future benefit less avoidable costs" tone={result && result.totalNet.mean>=0?'positive':'normal'}/>
        <Stat label="OBSERVED VALUE PEAK" value={result?`Week ${result.observedValuePeak.week}`:'—'} detail={result?`${currencyText(result.observedValuePeak.net)} net value`:'Enter valid weekly observations'}/>
        <Stat label="CHANCE OBSERVED PEAK HOLDS" value={result?percent(result.holdPeakProbability,1):'—'} detail={`No higher-value week in next ${horizon} weeks`}/>
      </div>
      <div className="decision-layout"><article className={`decision-panel decision-${decision}`}><span className="decision-eyebrow"><span className="pulse"/> PROBABILITY-BASED INDICATION</span><div className="decision-icon">{decision==='continue'?<FaCheckCircle aria-hidden="true"/>:decision==='retire'?<FaExclamationTriangle aria-hidden="true"/>:<FaRegClock aria-hidden="true"/>}</div><h3>{copy[decision].title}</h3><p>{copy[decision].summary}</p><span className="decision-disclaimer">Conditional on data quality, forecast assumptions and the chosen risk policy.</span></article>
        <article className="insight-panel"><div className="insight-heading"><span className="eyebrow">WHAT THE MODEL IS TELLING YOU</span><h3>Three lenses on value</h3></div><div className="insight-row"><span className="insight-no">01</span><div><strong>Adoption is not ROI</strong><p>Retained users are useful only if their tasks generate incremental value after costs.</p></div></div><div className="insight-row"><span className="insight-no">02</span><div><strong>A peak is not proof of decline</strong><p>{result ? `Week ${result.observedValuePeak.week} has the highest measured net value. This is an observed peak, not a confirmed lifetime maximum.`:'A single high week cannot establish that the agent has permanently peaked.'}</p></div></div><div className="insight-row"><span className="insight-no">03</span><div><strong>Uncertainty changes decisions</strong><p>Forecasts include uncertainty in retention, reactivation, task volume, and success rates.</p></div></div></article></div>

      <section className="section" id="forecast"><div className="head-section"><div><span className="overline">02 / FORECAST</span><h2>See the likely paths ahead</h2><p>The shaded region covers the middle 80% of simulated weekly outcomes, conditional on the chosen model.</p></div><span className="soft-tag">{result?`${fmt(result.simulations)} SIMULATIONS`:'NO VALID FORECAST'}</span></div>
        <div className="chart-row"><div className="panel chart-panel"><div className="panel-heading"><div><strong>Net value trajectory</strong><p>Observed weekly net value vs forecast median</p></div><span className="legend"><i/> forecast</span></div><div className="chart-area" role="img" aria-label="Observed and forecast net value by week, including an 80 percent simulated range."><ResponsiveContainer width="100%" height="100%"><ComposedChart data={chartData} margin={{left:7,right:14,top:22,bottom:6}}><CartesianGrid vertical={false} stroke="#e9eff1"/><XAxis dataKey="week" tick={{fontSize:16,fill:'#657a89'}} axisLine={false} tickLine={false}/><YAxis tickFormatter={v=>`${Math.round(v/1000)}k`} tick={{fontSize:16,fill:'#657a89'}} axisLine={false} tickLine={false} width={55}/><Tooltip formatter={(value:any,name:string)=>name==='Forecast 80% range'?[Array.isArray(value)?value.map((x:number)=>currencyText(x)).join(' to '):value,name]:[currencyText(Number(value)),name]} contentStyle={{border:'1px solid #d8e4e8',borderRadius:12,fontSize:16}}/><ReferenceLine y={0} stroke="#8ea4ae" strokeDasharray="4 4"/><Area dataKey="netRange" name="Forecast 80% range" stroke="none" fill="#c3e7df" fillOpacity={.68} isAnimationActive={false}/><Line dataKey="net" name="Observed net value" stroke="#234f79" strokeWidth={3} dot={{r:3}} isAnimationActive={false}/><Line dataKey="forecastNet" name="Forecast median" stroke="#0a947c" strokeWidth={3} strokeDasharray="6 4" dot={false} isAnimationActive={false}/></ComposedChart></ResponsiveContainer></div></div>
          <div className="panel chart-panel"><div className="panel-heading"><div><strong>Active users</strong><p>Current users and estimated future activity</p></div></div><div className="chart-area" role="img" aria-label="Observed and forecast active users by week, including an 80 percent simulated range."><ResponsiveContainer width="100%" height="100%"><ComposedChart data={chartData} margin={{left:7,right:14,top:22,bottom:6}}><CartesianGrid vertical={false} stroke="#e9eff1"/><XAxis dataKey="week" tick={{fontSize:16,fill:'#657a89'}} axisLine={false} tickLine={false}/><YAxis tick={{fontSize:16,fill:'#657a89'}} axisLine={false} tickLine={false} width={45} domain={[0,'auto']}/><Tooltip contentStyle={{border:'1px solid #d8e4e8',borderRadius:12,fontSize:16}}/><Area dataKey="activeRange" name="Forecast 80% range" stroke="none" fill="#d3e4f4" fillOpacity={.8} isAnimationActive={false}/><Line dataKey="active" name="Observed users" stroke="#234f79" strokeWidth={3} dot={{r:3}} isAnimationActive={false}/><Line dataKey="forecastActive" name="Forecast median" stroke="#0a947c" strokeDasharray="6 4" strokeWidth={3} dot={false} isAnimationActive={false}/></ComposedChart></ResponsiveContainer></div></div></div>
        <div className="forecast-caption"><FaInfoCircle aria-hidden="true"/><span>The probability of positive ROI is <strong>estimated by simulation</strong>, not directly measured or guaranteed. Projected ROI values saved user time and subtracts future avoidable costs; sunk development costs are excluded.</span></div>
      </section>

      <section className="section" id="evidence"><div className="head-section"><div><span className="overline">03 / DATA STUDIO</span><h2>Build a model from your own data</h2><p>Switch examples or enter weekly figures. All computations run locally.</p></div><button type="button" className="outline-button" onClick={()=>loadExample('plateau')}><FaRedo aria-hidden="true"/> Reset demo</button></div>
        <div className="scenario-grid"><button type="button" aria-pressed={scenario==='plateau'} className={`scenario-card ${scenario==='plateau'?'active':''}`} onClick={()=>loadExample('plateau')}><span>01 · DEMO</span><strong>Peaked / declining</strong><small>Simulated activity begins to fall</small></button><button type="button" aria-pressed={scenario==='growing'} className={`scenario-card ${scenario==='growing'?'active':''}`} onClick={()=>loadExample('growing')}><span>02 · DEMO</span><strong>Growing adoption</strong><small>Simulated accelerating adoption</small></button><button type="button" aria-pressed={scenario==='specialist'} className={`scenario-card ${scenario==='specialist'?'active':''}`} onClick={()=>loadExample('specialist')}><span>03 · DEMO</span><strong>Specialist agent</strong><small>Small cohort and high task volume</small></button><button type="button" aria-pressed={scenario==='own'} className={`scenario-card ${scenario==='own'?'active':''}`} onClick={startOwn}><span>04 · YOUR DATA</span><strong>Start from empty</strong><small>Enter your own weekly observations</small></button></div>
        <div className="panel evidence-panel"><div className="panel-heading"><div><strong>User and task activity</strong><p>Each week uses the same population and the same definition of an active user.</p></div><span className={`data-chip ${isExample?'synthetic':''}`}>{statusText}</span></div><div className="population-row"><Amount id="population" label="Potential users" value={population} onChange={v=>{setPopulation(v);markEdited();}} min={1} max={5000} unit="people"/><div className="population-tip"><FaInfoCircle aria-hidden="true"/> Weekly retained means active this week <em>and</em> last week. New active users = current active − retained.</div></div>
          <div className="table-scroll"><table className="data-table"><thead><tr><th scope="col">Week</th><th scope="col">Active users</th><th scope="col">Retained from prior week</th><th scope="col">Tasks attempted</th><th scope="col">Successful tasks</th></tr></thead><tbody>{weeks.map((w,i)=><tr key={i}><th scope="row"><span className="week-label">W{i+1}</span></th>{(['active','retained','attempts','successes'] as (keyof Week)[]).map(field=><td key={field}>{field==='retained'&&i===0?<span className="not-applicable">—</span>:<input aria-label={`Week ${i+1} ${field==='active'?'active users':field==='retained'?'retained users':field==='attempts'?'attempted tasks':'successful tasks'}`} type="number" min={0} step={1} max={field==='active'?population:undefined} value={w[field]} onChange={e=>editRow(i,field,asNumber(e.target.value))}/>}</td>)}</tr>)}</tbody></table></div>
          <div className="data-actions"><button type="button" className="outline-button" onClick={()=>{setWeeks(w=>[...w,cleanRow()]);markEdited();}} disabled={weeks.length>=20}><FaPlus aria-hidden="true"/> Add week</button><button type="button" className="text-button" onClick={()=>{setWeeks(w=>w.slice(0,-1));markEdited();}} disabled={weeks.length<=2}><FaTrash aria-hidden="true"/> Remove last week</button><small>2–20 consecutive weekly checkpoints. Active-user totals alone cannot identify churn.</small></div><div className="source-note"><FaInfoCircle aria-hidden="true"/> {sourcesNote}</div></div>

        <div className="head-sub"><div><h3>Economic assumptions</h3><p>Estimate the user time saved compared with completing the same tasks without this agent. Enter a value for that time and the costs; these are assumptions, not verified savings.</p></div></div><div className="panel settings-panel"><div className="settings-grid"><Amount id="hourly" label="Value of one user hour" value={economics.hourlyValue} onChange={v=>updateEconomic('hourlyValue',v)} unit={currency} help="Estimated value of a user’s time in the selected currency"/><Amount id="saved" label="Minutes saved per successful task" value={economics.minutesSaved} onChange={v=>updateEconomic('minutesSaved',v)} unit="min"/><Amount id="realized" label="Share of saved time that creates value" value={Math.round(economics.realizedFraction*100)} onChange={v=>updateEconomic('realizedFraction',v/100)} unit="%" min={0} max={100} help="Some saved minutes may not create useful or paid time"/><Amount id="rework" label="Extra minutes after a failed task" value={economics.reworkMinutes} onChange={v=>updateEconomic('reworkMinutes',v)} unit="min"/><Amount id="variable" label="Variable cost per attempted task" value={economics.variableCost} onChange={v=>updateEconomic('variableCost',v)} unit={currency}/><Amount id="fixed" label="Avoidable operating cost per week" value={economics.fixedWeeklyCost} onChange={v=>updateEconomic('fixedWeeklyCost',v)} unit={currency}/></div><div className="settings-footer"><label className="select-label" htmlFor="currency">Currency <select id="currency" value={currency} onChange={e=>setCurrency(e.target.value)}>{['SAR','USD','EUR','EGP','AED'].map(c=><option key={c} value={c}>{c}</option>)}</select></label><span>Currency selection changes labels only; no exchange-rate conversion.</span></div></div>
        <div className="panel simulation-panel"><div className="panel-heading"><div><strong>Forecast configuration</strong><p>Recent behavior may be more useful than older pilot data.</p></div></div><div className="config-grid"><label htmlFor="lookback"><span>Recent transitions used for MLE</span><select id="lookback" value={chosenLookback} onChange={e=>setLookback(Number(e.target.value))}>{Array.from({length:Math.max(1,weeks.length-1)},(_,i)=>i+1).map(n=><option key={n} value={n}>Last {n} {n===1?'transition':'transitions'}</option>)}</select><small>A short lookback responds faster to changes but uses less evidence.</small></label><label htmlFor="horizon"><span>Forecast horizon</span><select id="horizon" value={horizon} onChange={e=>setHorizon(Number(e.target.value))}>{[2,4,6,8,12].map(n=><option value={n} key={n}>{n} weeks</option>)}</select><small>Longer forecasts accumulate more model uncertainty.</small></label></div></div>
      </section>

      <section className="section" id="model"><div className="head-section"><div><span className="overline">04 / STATISTICAL ENGINE</span><h2>Where maximum likelihood fits</h2><p>MLE estimates transition and task parameters; uncertainty sampling drives the ROI forecast.</p></div></div>
        <div className="model-grid"><div className="panel"><div className="panel-heading"><div><strong>MLE parameter estimates</strong><p>From the recent observational window</p></div></div><div className="param-list"><div><span>Stay active next week</span><strong>{result?percent(result.mle.stay,1):'—'}</strong><small>{result?`95% Wilson interval ${percent(result.intervals.stay.lo)}–${percent(result.intervals.stay.hi)}`:'Needs transition data'}</small></div><div><span>Join / return next week</span><strong>{result?percent(result.mle.join,1):'—'}</strong><small>{result && result.counts.joinTrials>0?`95% Wilson interval ${percent(result.intervals.join.lo)}–${percent(result.intervals.join.hi)}`:'No inactive-user exposure available'}</small></div><div><span>Task success probability</span><strong>{result?percent(result.mle.success,1):'—'}</strong><small>{result?`95% Wilson interval ${percent(result.intervals.success.lo)}–${percent(result.intervals.success.hi)}`:'Needs task data'}</small></div><div><span>Tasks per active user / week</span><strong>{result?fmt(result.mle.tasksPerActive,2):'—'}</strong><small>Poisson rate MLE = attempts / active-user weeks</small></div></div></div>
          <div className="panel"><div className="panel-heading"><div><strong>Likelihood explorer</strong><p>Binomial log₁₀ likelihood score for the stay-active parameter</p></div></div><div className="small-chart" role="img" aria-label="Binomial log₁₀ likelihood score across stay-active probabilities from zero to one hundred percent."><ResponsiveContainer width="100%" height="100%"><LineChart data={likelihoodPoints}><CartesianGrid vertical={false} stroke="#e9eff1"/><XAxis dataKey="p" type="number" domain={[0,1]} ticks={[0,.25,.5,.75,1]} tickFormatter={v=>percent(Number(v))} tick={{fontSize:16,fill:'#657a89'}}/><YAxis domain={[bestScore-12,bestScore]} allowDataOverflow tick={{fontSize:16,fill:'#657a89'}} width={55}/><Tooltip formatter={(v:any)=>[Number(v).toFixed(2),'log₁₀ likelihood score']} labelFormatter={(v:any)=>`Stay-active probability: ${percent(Number(v),1)}`} contentStyle={{fontSize:16}}/><Line type="monotone" dataKey="score" dot={false} stroke="#235a89" strokeWidth={3} isAnimationActive={false}/>{result&&<ReferenceLine x={result.mle.stay} stroke="#009b80" strokeDasharray="4 4"/>}<ReferenceLine x={likelihoodGuess/100} stroke="#b96712" strokeDasharray="3 3"/></LineChart></ResponsiveContainer></div><label className="slider-control" htmlFor="guess"><span>Try another stay-active parameter: <strong>{likelihoodGuess}%</strong></span><input id="guess" type="range" min={0} max={100} step={1} value={likelihoodGuess} onChange={e=>setLikelihoodGuess(Number(e.target.value))}/></label><p className="score-info">{result?`At ${likelihoodGuess}%, log₁₀ likelihood score = ${Number.isFinite(guessedScore)?fmt(guessedScore,2):'−∞'}. The MLE is ${percent(result.mle.stay,1)}.`:'Enter valid observations to compare candidate parameters.'}</p><p className="score-info">Green line: MLE. Brown line: your parameter. Scores more than 12 below the maximum are outside the displayed vertical range.</p></div></div>
        <div className="analysis-strip"><div><span>EXPECTED NET USER HOURS SAVED</span><strong>{result?`${fmt(result.timeSaved.mean,1)} h`:'—'}</strong></div><div><span>BREAK-EVEN ACTIVE USERS</span><strong>{result && Number.isFinite(result.breakEvenUsers)?`${fmt(Math.ceil(result.breakEvenUsers))} / ${fmt(population)}`:'Not reachable'}</strong></div><div><span>FUTURE ROI — MEDIAN</span><strong>{result?`${fmt(result.roi.median,1)}%`:'—'}</strong></div><div><span>FORECAST NET VALUE · 10TH–90TH</span><strong>{result?`${currencyText(result.totalNet.p10)} to ${currencyText(result.totalNet.p90)}`:'—'}</strong></div></div>
        <div className="panel test-summary"><div className="panel-heading"><div><strong>How did the decision rules do in a locked simulated test?</strong><p>100 separately simulated pooled services, with six observed and eight future weeks each.</p></div></div><p>Of 87 continue or retire recommendations, 73 matched the later simulated net-value outcome. Five retirement recommendations were wrong, giving up SAR 73,893 in positive future value under the illustrative cost assumptions. The calibration average gap was 12.4 percentage points; predicted positive-value chances were overconfident on average.</p><p>These figures describe the declared simulation, where behavior can change week to week. They do not establish accuracy for a real organization or make retirement automatic. The other 13 cases received “improve” recommendations and were not counted as correct or incorrect.</p><p>Data: simulated test cases created for this project; no workplace observations were included.</p></div>
        <button type="button" className="methods-toggle" aria-expanded={showMethods} onClick={()=>setShowMethods(s=>!s)}><span><FaBookOpen aria-hidden="true"/> Method, decision policy and limitations</span><FaChevronDown className={showMethods?'rotated':''} aria-hidden="true"/></button>
        {showMethods&&<article className="methods-content"><h3>Probability model</h3><p>For consecutive weeks, an active user stays active with probability p<sub>stay</sub>; an inactive user joins or returns with probability p<sub>join</sub>. Both parameters have Binomial MLEs: observed successes divided by eligible transitions. Attempts per active user-week use a Poisson model whose MLE is total attempts divided by active-user exposure. Task success uses a Binomial MLE.</p><p>Future simulations draw transition and task-success probabilities from Beta posteriors with uniform Beta(1,1) priors. These draws represent plausible values of each probability after seeing the counts. Task rate is sampled using a weak Gamma(0.5, 0.5) shape/rate prior, which represents plausible task volumes per active user-week. Each simulated week generates active users, attempted tasks, successes, and financial net value. The reported positive-ROI probability is the fraction of simulations with total future net value above zero.</p><h3>How saved time becomes value</h3><p>For each successful task, the model counts the entered minutes saved compared with completing the task without the agent. Failed tasks add the entered extra minutes. Net user hours saved equals successful-task minutes saved minus failed-task extra minutes, divided by 60. For the financial estimate, successful-task time is multiplied by the hourly time value and the chosen share that creates value; rework time and avoidable operating costs are then subtracted.</p><h3>Decision policy</h3><p><strong>Continue:</strong> at least 80% of simulations have positive total net value. <strong>Consider retirement:</strong> at most 20% are positive and average future net value is negative. <strong>Improve:</strong> all intermediate outcomes. <strong>Insufficient evidence:</strong> fewer than two transitions or fewer than 30 active transition trials, inactive transition trials, or attempted tasks. These are illustrative thresholds, not validated universal stopping rules.</p><h3>What does “peak” mean?</h3><p>An <em>observed value peak</em> is simply the largest historical weekly net value entered. The “chance peak holds” is the proportion of simulated futures in which no forecast week exceeds that observed maximum. It is <strong>not</strong> the probability that the agent has reached its permanent lifetime peak.</p><h3>Limitations and future testing</h3><p>Stable, homogeneous transition and success probabilities are assumed over the selected lookback window. Individual users are repeatedly observed, so independence is an approximation; seasonality, workflow changes, feature releases, and correlated task failures are not modeled. Small pilot groups may be unrepresentative. User-entered time savings require a credible estimate of how long the same tasks take without the agent. A locked simulated test measured calibration and false retirements under the declared test generator. No locked prospective evaluation with real organizations has been performed, and delayed shutdown costs were not tested.</p><p className="method-source">Data provenance: Simulated examples are original illustrations; user-entered data remains only in browser memory. Methodological background: Bernoulli/Binomial MLE, Poisson MLE, Beta-Binomial updating, Gamma-Poisson updating, and Monte Carlo simulation.</p></article>}
      </section>
      <footer className="footer"><div><strong>AgentWorth</strong><span>Research demonstration · Not validated financial or operational advice</span></div><a href="#top">Back to top <FaArrowRight aria-hidden="true"/></a></footer>
    </main>
  </div>;
}
