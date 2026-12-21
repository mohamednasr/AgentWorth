// Simulated locked test generator. Never copies real workplace observations.
import {createHash} from 'node:crypto';
import {mkdirSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const seed = 20261212;
let state = seed >>> 0;
function random() {
  state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
  return (state >>> 0) / 4294967296;
}
const uniform = (lo, hi) => lo + (hi - lo) * random();
const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));
const trial = p => random() < p;
function poisson(rate) {
  const limit = Math.exp(-rate);
  let product = 1, count = 0;
  do {count++; product *= random();} while (product > limit);
  return count - 1;
}
function writeJson(path, value) {
  const content = JSON.stringify(value, null, 2) + '\n';
  mkdirSync(dirname(path), {recursive:true});
  writeFileSync(path, content, {flag:'wx'});
  return createHash('sha256').update(content).digest('hex');
}

const training = [];
const future = [];
for (let caseNumber = 1; caseNumber <= 100; caseNumber++) {
  const group = caseNumber % 3 === 1 ? 'improving' : caseNumber % 3 === 2 ? 'declining' : 'stable';
  const direction = group === 'improving' ? 1 : group === 'declining' ? -1 : 0;
  let stay = uniform(.75, .95);
  let join = uniform(.05, .20);
  let success = uniform(.85, .96);
  let taskRate = uniform(1.8, 4.2);
  let active = 250;
  const rows = [];
  for (let week = 1; week <= 14; week++) {
    if (week >= 7 && direction !== 0) {
      stay += direction * uniform(0, .020);
      join += direction * uniform(0, .010);
      success += direction * uniform(0, .008);
      taskRate += direction * uniform(0, .15);
    }
    const weeklyStay = clamp(stay + uniform(-.025, .025), .01, .99);
    const weeklyJoin = clamp(join + uniform(-.015, .015), .01, .99);
    const weeklySuccess = clamp(success + uniform(-.012, .012), .01, .99);
    const weeklyRate = clamp(taskRate + uniform(-.30, .30), .1, 6);
    let retained = 0;
    if (week > 1) {
      const priorActive = active;
      for (let developer = 0; developer < priorActive; developer++) if (trial(weeklyStay)) retained++;
      let arrivals = 0;
      for (let developer = priorActive; developer < 250; developer++) if (trial(weeklyJoin)) arrivals++;
      active = retained + arrivals;
    }
    let attempts = 0;
    for (let developer = 0; developer < active; developer++) attempts += poisson(weeklyRate);
    let successes = 0;
    for (let task = 0; task < attempts; task++) if (trial(weeklySuccess)) successes++;
    rows.push({active, retained, attempts, successes});
  }
  training.push({caseNumber, simulated:true, pooledAiAgents:10, population:250, weeks:rows.slice(0,6)});
  future.push({caseNumber, simulated:true, group, weeks:rows.slice(6)});
}

const trainingHash = writeJson(join(root, 'training.json'), {simulated:true, seed, cases:training});
const futureHash = writeJson(join(root, 'locked', 'future.json'), {simulated:true, seed, cases:future});
writeFileSync(join(root, 'locked', 'future.sha256'), futureHash + '  future.json\n', {flag:'wx'});
console.log(`Generated 100 simulated training histories. SHA-256: ${trainingHash}`);
console.log(`Locked eight-week future outcomes without reading them. SHA-256: ${futureHash}`);
