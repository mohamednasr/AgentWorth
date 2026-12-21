# AgentWorth — Keep Investing, Improve, or Retire?

An offline interactive website for Stanford's *Probability for AI* final project. It asks whether an organization should keep investing in an AI agent, improve it, or consider retirement. Visitors enter weekly adoption and task outcomes plus incremental value and cost assumptions.

## What this revision implements

- Editable weekly observations: active users, users retained from the previous week, task attempts, and task successes.
- Three clearly labeled **simulated** examples (declining, growing and specialist agents) and an empty user-data mode.
- Binomial maximum-likelihood estimates for the weekly stay-active, join/return and task-success probabilities.
- Poisson MLE for attempts per active user-week.
- A deterministic seeded Monte Carlo forecast based on posterior parameter sampling, showing active-user and net-value trajectories.
- Estimated probability of positive **future** net value (`P(future ROI > 0)`) under user-supplied assumptions.
- Observed usage/value peaks and a model-dependent chance that no future week exceeds the observed *value* peak.
- A four-outcome **illustrative** policy: Continue, Improve, Consider retirement, or Insufficient evidence.
- Offline operation, no network access, no account, no local browser storage.

## Running locally

```sh
npm install
npm run dev
```

To check Stanford's offline-app rules:

```sh
npm run check
```

For Stanford, upload **only the contents of `app/`**: `App.tsx`, `App.css`, and `model.ts`.

## Deploying to GitHub Pages

1. In the repository's **Settings → Pages**, select **GitHub Actions** as the deployment source. [GitHub Pages setup guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
2. Commit and push the workflow and site changes to `main`. The **Deploy AgentWorth to GitHub Pages** workflow installs the locked dependencies, runs the course checker, and publishes `dist/`.
3. Open the deployment URL shown in the **Actions** run. For this repository, the default URL is [mohamednasr.github.io/AgentWorth/](https://mohamednasr.github.io/AgentWorth/).

To preview the production build locally, use Node.js 22.12 or newer on the 22.x line and run:

```sh
npm ci
npm run build
npm run preview
```

## Definitions

A weekly *active* user used this particular agent during that week. A weekly *retained* user was active in both this week and the preceding week. This requires user-level transitions in aggregate form; weekly active totals alone cannot determine the retention and reactivation probabilities. User inputs must refer to a stable eligible population, comparable intervals, and consistent definitions. Task successes should be measured against pre-agreed completion criteria.

The user enters minutes saved on each successful task compared with doing it without the agent, plus extra minutes after each failed task. The forecast shows expected **net user hours saved**: successful-task time saved minus failed-task extra time. The financial estimate values successful-task time using the entered hourly time value and share that creates value, then subtracts rework and avoidable costs. These are *incremental* assumptions relative to a no-agent baseline; avoidable costs exclude sunk development costs. Currency switching changes notation only, with no FX conversion.

The financial and activity examples are fabricated to illustrate the modeling method. They are not workplace observations or independently validated ROI estimates.

## Method and limitations

With observed transitions `S` of `A` active-user trials, `p_stay_MLE = S/A`. With observed new/returning users `J` of `I` inactive-user trials, `p_join_MLE = J/I`. Task success uses `successful / attempted`; task intensity uses `attempts / active-user weeks`. Monte Carlo draws `p_stay`, `p_join` and `p_success` from Beta(1,1)-updated posterior distributions and the task intensity from a Gamma(0.5, 0.5)-updated posterior. These distributions add parameter uncertainty; they are **not** an MLE-only probability calculation.

Each simulated weekly net value is successful tasks × realized value per successful task − avoidable fixed weekly cost − variable per-attempt costs − failure rework cost. The positive-ROI percentage is the fraction of simulated paths whose future cumulative net value is positive. Future costs and time-value assumptions must be credible; time saved does not automatically imply realized savings.

The chance that the observed value peak holds is the fraction of simulated paths with no future week above the highest observed weekly net value. This is not the probability of a *permanent* lifetime peak. The approach assumes constant homogeneous transition probabilities over the selected recent window and does not model correlations, seasonality, or system changes. A separately generated locked **simulated** test is documented in `evaluation/PLAN.md` and `evaluation/RESULTS.md`; it does not validate real-world forecasts. The default stopping thresholds are research placeholders, not validated shutdown criteria.

## Submission

Stanford separately requires a 16:9 thumbnail and a video no longer than 60 seconds. This revision **supersedes the earlier PDF draft**, which describes the previous single-checkpoint retention model. Do not submit that earlier paper as documentation for this website.
