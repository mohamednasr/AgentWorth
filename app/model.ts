/** AgentWorth: transparent, offline probability calculations. No external data sources. */
export type Week = {active: number; retained: number; attempts: number; successes: number};
export type Economics = {
  hourlyValue: number; minutesSaved: number; realizedFraction: number;
  reworkMinutes: number; variableCost: number; fixedWeeklyCost: number;
};
export type ModelInputs = {
  population: number; weeks: Week[]; lookback: number; horizon: number;
  economics: Economics; simulations?: number; seed?: number;
};
export type Summary = {p10: number; median: number; p90: number; mean: number};

export function validateWeeks(population: number, weeks: Week[]): string[] {
  const problems: string[] = [];
  if (!Number.isInteger(population) || population < 1 || population > 5000) problems.push('Potential user population must be a whole number from 1 to 5,000.');
  if (weeks.length < 2) problems.push('Enter at least two consecutive weeks to estimate retention transitions.');
  weeks.forEach((w, i) => {
    if (![w.active, w.attempts, w.successes, w.retained].every(Number.isInteger)) problems.push(`Week ${i + 1}: all observations must be whole numbers.`);
    if (w.active < 0 || w.active > population) problems.push(`Week ${i + 1}: active users must be between 0 and the population.`);
    if (w.attempts < 0 || w.successes < 0 || w.successes > w.attempts) problems.push(`Week ${i + 1}: successful tasks cannot exceed attempted tasks.`);
    if (i > 0) {
      const prev = weeks[i - 1].active;
      if (w.retained < 0 || w.retained > Math.min(prev, w.active)) problems.push(`Week ${i + 1}: retained users cannot exceed either week's active population.`);
      if (w.active - w.retained > population - prev) problems.push(`Week ${i + 1}: newly active users exceed those previously inactive.`);
    }
  });
  return problems;
}

const cap = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const sum = (items: number[]) => items.reduce((a,b) => a + b, 0);
export const currencyValue = (x: number, econ: Economics) => x * econ.minutesSaved / 60 * econ.hourlyValue * econ.realizedFraction;
export function weeklyNet(w: Week, e: Economics) {
  const benefits = currencyValue(w.successes, e);
  const rework = (w.attempts - w.successes) * (e.reworkMinutes / 60) * e.hourlyValue;
  const costs = e.fixedWeeklyCost + w.attempts * e.variableCost + rework;
  return {benefits, costs, net: benefits - costs};
}

/** xorshift32 seeded pseudo-random draws for repeatable, local simulations. */
function makeRng(seed: number) {
  let state = seed | 0;
  if (!state) state = 123456789;
  return () => {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}
function normal(rng: () => number) {
  const u = Math.max(1e-12, rng());
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
/** Marsaglia-Tsang Gamma(shape, scale=1) sampler; works for positive shape. */
function gamma(shape: number, rng: () => number): number {
  if (shape <= 0) return 0;
  if (shape < 1) return gamma(shape + 1, rng) * Math.pow(Math.max(1e-12, rng()), 1 / shape);
  const d = shape - 1 / 3; const c = 1 / Math.sqrt(9 * d);
  for (;;) {
    const x = normal(rng); const t = 1 + c * x;
    if (t <= 0) continue;
    const v = t * t * t; const u = rng();
    if (u < 1 - 0.0331 * x * x * x * x) return d * v;
    if (Math.log(Math.max(1e-12, u)) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
  }
}
function beta(a: number, b: number, rng: () => number) {
  const x = gamma(a, rng); const y = gamma(b, rng);
  return x / (x + y);
}
function poisson(lambda: number, rng: () => number) {
  if (lambda <= 0) return 0;
  if (lambda > 40) return Math.max(0, Math.round(lambda + Math.sqrt(lambda) * normal(rng)));
  const limit = Math.exp(-lambda); let product = 1, count = 0;
  do {count++; product *= Math.max(1e-12, rng());} while (product > limit);
  return count - 1;
}
function binomial(n: number, p: number, rng: () => number) {
  if (n <= 0 || p <= 0) return 0;
  if (p >= 1) return n;
  if (n <= 500) {let successes = 0; for(let i=0;i<n;i++) if(rng()<p) successes++; return successes;}
  if (p < .03) return Math.min(n, poisson(n*p, rng));
  if (p > .97) return n - Math.min(n, poisson(n*(1-p), rng));
  return cap(Math.round(n*p + Math.sqrt(n*p*(1-p))*normal(rng)), 0, n);
}
function quantile(sorted: number[], p: number) {
  if (!sorted.length) return 0;
  const x = cap(p,0,1)*(sorted.length-1), a = Math.floor(x), b = Math.ceil(x);
  return sorted[a] + (sorted[b]-sorted[a])*(x-a);
}
function summarize(vals: number[]): Summary {
  const sorted = [...vals].sort((a,b)=>a-b);
  return {p10:quantile(sorted,.1), median:quantile(sorted,.5), p90:quantile(sorted,.9), mean:sum(vals)/Math.max(1,vals.length)};
}
export function wilson(successes: number, trials: number) {
  if (trials <= 0) return {lo:0,hi:1};
  const z = 1.959963984540054, p = successes / trials;
  const d = 1 + z*z/trials;
  const center = (p + z*z/(2*trials))/d;
  const spread = z/d * Math.sqrt(p*(1-p)/trials + z*z/(4*trials*trials));
  return {lo:cap(center-spread,0,1),hi:cap(center+spread,0,1)};
}
export function likelihoodScore(p: number, successes: number, trials: number) {
  if (trials <= 0) return 0;
  // log10 of the Binomial coefficient, computed without large factorials.
  const terms = Math.min(successes, trials - successes);
  let logChoose = 0;
  for (let i = 1; i <= terms; i++) logChoose += Math.log10((trials - terms + i) / i);
  if (p <= 0) return successes === 0 ? 0 : -Infinity;
  if (p >= 1) return successes === trials ? 0 : -Infinity;
  return logChoose + successes * Math.log10(p) + (trials-successes) * Math.log10(1-p);
}

export function runModel({population, weeks, lookback, horizon, economics, simulations=1300, seed=20261120}: ModelInputs) {
  const errors = validateWeeks(population, weeks);
  const numericEconomics = [economics.hourlyValue,economics.minutesSaved,economics.realizedFraction,economics.reworkMinutes,economics.variableCost,economics.fixedWeeklyCost];
  if (numericEconomics.some(x=>!Number.isFinite(x)||x<0) || economics.realizedFraction>1) errors.push('Economic inputs must be nonnegative, and value realization must be between 0 and 100%.');
  if (economics.fixedWeeklyCost===0 && economics.variableCost===0 && economics.reworkMinutes===0) errors.push('Enter at least one positive avoidable cost to calculate ROI.');
  if (!Number.isInteger(horizon)||horizon<1||horizon>24) errors.push('Forecast horizon must be between 1 and 24 weeks.');
  if (errors.length) return {errors, result:null};
  const recentTransitions = weeks.slice(Math.max(1,weeks.length-lookback));
  const startTransitionIndex = weeks.length-recentTransitions.length;
  const prevWeeks = recentTransitions.map((_,i)=>weeks[startTransitionIndex+i-1]);
  const stayed = sum(recentTransitions.map(w=>w.retained));
  const stayTrials = sum(prevWeeks.map(w=>w.active));
  const joins = sum(recentTransitions.map(w=>w.active-w.retained));
  const joinTrials = sum(prevWeeks.map(w=>population-w.active));
  const taskWeeks = weeks.slice(Math.max(0, weeks.length-lookback-1));
  const attempts = sum(taskWeeks.map(w=>w.attempts));
  const successes = sum(taskWeeks.map(w=>w.successes));
  const activeExposure = sum(taskWeeks.map(w=>w.active));
  if (!stayTrials || !attempts || !activeExposure) return {errors:['Not enough transitions and task observations for a fitted probabilistic forecast. Add data or use the example.'],result:null};

  const mle = {stay: stayed/stayTrials, join:joinTrials ? joins/joinTrials : null, success:successes/attempts, tasksPerActive:attempts/activeExposure};
  const intervals = {stay:wilson(stayed,stayTrials),join:wilson(joins,joinTrials),success:wilson(successes,attempts)};
  const historical = weeks.map((w,i)=>({week:i+1,active:w.active,...weeklyNet(w,economics)}));
  const observedUsagePeak = historical.reduce((best,w)=>w.active>best.active?w:best,historical[0]);
  const observedValuePeak = historical.reduce((best,w)=>w.net>best.net?w:best,historical[0]);
  const last = weeks[weeks.length-1];
  const activePaths: number[][] = Array.from({length:horizon},()=>[]);
  const netPaths: number[][] = Array.from({length:horizon},()=>[]);
  const totalNetPaths: number[] = [], roiPaths: number[] = [], timeSavedPaths: number[] = [];
  const rng = makeRng(seed);
  let roiPositive = 0, holdPeak = 0, finalNegative = 0;
  for (let run=0;run<simulations;run++) {
    // Beta(1,1) priors for transition and success probabilities; weak Gamma(0.5, rate=0.5) task-rate prior.
    const pStay = beta(1+stayed,1+stayTrials-stayed,rng);
    const pJoin = beta(1+joins,1+joinTrials-joins,rng);
    const pSuccess = beta(1+successes,1+attempts-successes,rng);
    const lambda = gamma(.5+attempts,rng)/(.5+activeExposure);
    let active = last.active, futureNet = 0, futureCost = 0, futureMinutesSaved = 0, greaterPeak = false;
    for (let w=0;w<horizon;w++) {
      active = binomial(active,pStay,rng)+binomial(population-active,pJoin,rng);
      const taskCount = poisson(active*lambda,rng);
      const successful = binomial(taskCount,pSuccess,rng);
      const econ = weeklyNet({active,retained:0,attempts:taskCount,successes:successful},economics);
      futureMinutesSaved += successful * economics.minutesSaved - (taskCount - successful) * economics.reworkMinutes;
      futureNet += econ.net; futureCost += econ.costs;
      if (econ.net > observedValuePeak.net) greaterPeak = true;
      activePaths[w].push(active); netPaths[w].push(econ.net);
      if (w===horizon-1 && econ.net<0) finalNegative++;
    }
    if(futureNet>0) roiPositive++;
    if(!greaterPeak) holdPeak++;
    totalNetPaths.push(futureNet);
    timeSavedPaths.push(futureMinutesSaved / 60);
    roiPaths.push(futureCost>0 ? futureNet/futureCost*100 : (futureNet>0 ? 100 : 0));
  }
  const projected = activePaths.map((active,i)=>({week:weeks.length+i+1,active:summarize(active),net:summarize(netPaths[i])}));
  const expectedPerActiveValue = mle.tasksPerActive * (mle.success*(economics.minutesSaved/60*economics.hourlyValue*economics.realizedFraction) -(1-mle.success)*(economics.reworkMinutes/60*economics.hourlyValue) -economics.variableCost);
  const breakEvenUsers = expectedPerActiveValue>0 ? economics.fixedWeeklyCost/expectedPerActiveValue : Infinity;
  const evidenceAdequate = stayTrials>=30 && joinTrials>=30 && attempts>=30 && recentTransitions.length>=2;
  const pROI = roiPositive/simulations;
  const expectedNet = summarize(totalNetPaths);
  const decision = !evidenceAdequate ? 'insufficient' : pROI>=0.80 ? 'continue' : (pROI<=0.20 && expectedNet.mean<0 ? 'retire' : 'improve');
  return {errors:[],result:{mle,intervals,counts:{stayed,stayTrials,joins,joinTrials,attempts,successes,activeExposure}, historical,projected,observedUsagePeak,observedValuePeak, breakEvenUsers, pROI, holdPeakProbability:holdPeak/simulations, negativeFinalWeekProbability:finalNegative/simulations, totalNet:summarize(totalNetPaths), timeSaved:summarize(timeSavedPaths), roi:summarize(roiPaths),decision, evidenceAdequate,simulations, lookbackTransitions:recentTransitions.length}};
}
