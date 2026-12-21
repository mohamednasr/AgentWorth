// Open the locked simulated futures once, after predictions have been frozen.
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const hash = text => createHash('sha256').update(text).digest('hex');
const expectedPredictionsHash = readFileSync(join(root, 'predictions.sha256'), 'utf8').split(' ')[0];
const predictionsText = readFileSync(join(root, 'predictions.json'), 'utf8');
if (hash(predictionsText) !== expectedPredictionsHash) throw new Error('Frozen predictions have changed.');
const predictions = JSON.parse(predictionsText).predictions;
if (predictions.length !== 100) throw new Error('Expected 100 frozen predictions.');

const expectedFutureHash = readFileSync(join(root, 'locked', 'future.sha256'), 'utf8').split(' ')[0];
const futureText = readFileSync(join(root, 'locked', 'future.json'), 'utf8'); // The single opening of the locked outcomes.
if (hash(futureText) !== expectedFutureHash) throw new Error('Locked future outcomes have changed.');
const future = JSON.parse(futureText).cases;
if (future.length !== 100) throw new Error('Expected 100 locked outcomes.');

const economics = {
  hourlyValue:180, minutesSaved:18, realizedFraction:.65,
  reworkMinutes:4, variableCost:2, fixedWeeklyCost:7500,
};
function weeklyNet({attempts,successes}) {
  const benefit = successes * economics.minutesSaved / 60 * economics.hourlyValue * economics.realizedFraction;
  const rework = (attempts-successes) * economics.reworkMinutes / 60 * economics.hourlyValue;
  return benefit - economics.fixedWeeklyCost - attempts * economics.variableCost - rework;
}
const outcomesById = new Map(future.map(item => [item.caseNumber,item]));
const scored = predictions.map(prediction => {
  const outcome = outcomesById.get(prediction.caseNumber);
  if (!outcome || outcome.weeks.length !== 8) throw new Error(`Missing future for case ${prediction.caseNumber}.`);
  const net = outcome.weeks.reduce((total,week) => total + weeklyNet(week), 0);
  return {...prediction, group:outcome.group, realizedNet:net, positive:net>0};
});
const count = (items, predicate) => items.filter(predicate).length;
const sum = items => items.reduce((a,b)=>a+b,0);
const mean = items => sum(items)/items.length;
const decisive = scored.filter(x => x.decision === 'continue' || x.decision === 'retire');
const correct = count(decisive, x => x.decision === (x.positive ? 'continue' : 'retire'));
const falseRetire = scored.filter(x => x.decision === 'retire' && x.positive);
const falseContinue = scored.filter(x => x.decision === 'continue' && !x.positive);
const sorted = [...scored].sort((a,b)=>a.positiveRoiProbability-b.positiveRoiProbability);
const bins = Array.from({length:10},(_,i)=>sorted.slice(i*10,(i+1)*10));
const averageGap = mean(bins.map(bin => Math.abs(mean(bin.map(x=>x.positiveRoiProbability))-count(bin,x=>x.positive)/10)));
const predictedFrequency = mean(scored.map(x=>x.positiveRoiProbability));
const observedFrequency = count(scored,x=>x.positive)/100;
const counts = Object.fromEntries(['continue','improve','retire','insufficient'].map(d=>[d,count(scored,x=>x.decision===d)]));
const groupRows = ['improving','declining','stable'].map(group=>{
  const cases = scored.filter(x=>x.group===group);
  return `| ${group} | ${cases.length} | ${count(cases,x=>x.positive)} | ${count(cases,x=>x.decision==='continue')} | ${count(cases,x=>x.decision==='retire')} |`;
});
const pct = value => `${(value*100).toFixed(1)}%`;
const sar = value => `SAR ${Math.round(value).toLocaleString('en-US')}`;
const overallBias = predictedFrequency > observedFrequency ? 'overconfident' : predictedFrequency < observedFrequency ? 'underconfident' : 'equal to the observed frequency';
const report = `# Locked simulated test results

The plan in [PLAN.md](PLAN.md) was written before outcomes were generated. These 100 simulated pooled services are **not** workplace evidence or a validation of real organizational ROI. The student's private aggregate counts were not copied into the test.

## Primary results

| Measure | Result |
| --- | ---: |
| Definitive recommendations (continue or retire) | ${decisive.length}/100 (${pct(decisive.length/100)} coverage) |
| Correct definitive recommendations | ${correct}/${decisive.length} (${decisive.length?pct(correct/decisive.length):'not defined'}) |
| Continue / improve / retire / insufficient | ${counts.continue} / ${counts.improve} / ${counts.retire} / ${counts.insufficient} |
| Wrong retirement recommendations | ${falseRetire.length} |
| Simulated positive future net value forgone by wrong retirements | ${sar(sum(falseRetire.map(x=>x.realizedNet)))} |
| Mean value forgone per wrong retirement | ${falseRetire.length?sar(mean(falseRetire.map(x=>x.realizedNet))):'not defined; no wrong retirements'} |
| Wrong continue recommendations | ${falseContinue.length} |
| Simulated future loss incurred by wrong continues | ${sar(sum(falseContinue.map(x=>-x.realizedNet)))} |

The value-forgone figure assumes retirement immediately avoids all future operating costs and also gives up all positive future net value. It is an illustrative consequence under the declared SAR assumptions, not a measured business loss. Improve and insufficient recommendations are shown as uncovered cases because this test has no direct correct/incorrect label for them.

## Calibration check

- Average gap across ten groups of ten: **${(averageGap*100).toFixed(1)} percentage points**.
- Mean predicted positive-value probability: ${pct(predictedFrequency)}; observed positive-value frequency: ${pct(observedFrequency)}. On this aggregate comparison, forecasts were ${overallBias}.
- The student guessed **under 10 percentage points** before opening outcomes. That guess was ${averageGap<.10?'within':'outside'} the recorded range.

## Group context

| Simulated future behavior | Services | Positive future value | Continue | Retire |
| --- | ---: | ---: | ---: | ---: |
${groupRows.join('\n')}

## Lock record

- Locked future SHA-256: \`${expectedFutureHash}\`
- Frozen predictions SHA-256: \`${expectedPredictionsHash}\`
- The locked futures were read once by \`evaluation/evaluate.mjs\` after predictions were saved. The forecast model and test generator were not tuned after opening them.
`;
writeFileSync(join(root, 'RESULTS.md'), report, {flag:'wx'});
console.log(`Evaluated 100 locked simulated futures once; report saved to evaluation/RESULTS.md.`);
