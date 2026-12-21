// Freeze AgentWorth predictions from simulated training histories only.
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {transformSync} from 'esbuild';

const root = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(root, '..', 'app', 'model.ts'), 'utf8');
const javascript = transformSync(source, {loader:'ts', format:'esm'}).code;
const {runModel} = await import(`data:text/javascript;base64,${Buffer.from(javascript).toString('base64')}`);
const training = JSON.parse(readFileSync(join(root, 'training.json'), 'utf8'));
const economics = {
  hourlyValue:180, minutesSaved:18, realizedFraction:.65,
  reworkMinutes:4, variableCost:2, fixedWeeklyCost:7500,
};
const predictions = training.cases.map(({caseNumber,population,weeks}) => {
  const {errors,result} = runModel({population,weeks,lookback:2,horizon:8,economics,simulations:1300,seed:20261120});
  if (errors.length || !result) throw new Error(`Case ${caseNumber} could not be forecast: ${errors.join('; ')}`);
  return {caseNumber, positiveRoiProbability:result.pROI, decision:result.decision};
});
const content = JSON.stringify({simulated:true, trainingWeeks:6, futureWeeks:8, predictions}, null, 2) + '\n';
const hash = createHash('sha256').update(content).digest('hex');
writeFileSync(join(root, 'predictions.json'), content, {flag:'wx'});
writeFileSync(join(root, 'predictions.sha256'), hash + '  predictions.json\n', {flag:'wx'});
console.log(`Froze ${predictions.length} predictions without reading future outcomes. SHA-256: ${hash}`);
