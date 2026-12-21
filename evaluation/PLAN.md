# Locked simulated test plan — fixed before generation

## Student decisions

- Evaluate the existing AgentWorth website as a tool for a user to enter their own data and consider **continue investing**, **improve and reassess**, or **consider retirement**.
- Use a separately generated **simulated** locked test set. The student's real workplace aggregates are a private reference for the broad task-volume and success-rate ranges; no real counts are copied into the public app or this test set.
- Treat ten AI agents as one pooled service with 250 eligible developers. Use 100 independently simulated pooled services, six observed weeks per service, and eight locked future weeks.
- Include improving, declining, and stable cases. Week-to-week behavior varies; the size of future change is not known to the forecasting app.
- Use the app's fixed illustrative SAR economic settings for every service.
- Primary results: accuracy of definitive continue/retire recommendations and the simulated value forgone by wrong retirements. Before seeing outcomes, the student guessed the calibration average gap would be **under 10 percentage points**.

## Simulation story and parameters

The test generator is separate from `app/model.ts`. Each service begins with 250 active developers. For each simulated service, draw its underlying stay-active chance uniformly from 0.75–0.95, join/return chance from 0.05–0.20, task-success chance from 0.85–0.96, and attempted tasks per active developer-week from 1.8–4.2. These are hypothetical generator ranges, not estimates from the private counts.

For every week, add independent uniform noise of ±0.025 to stay-active chance, ±0.015 to join/return chance, ±0.012 to task-success chance, and ±0.30 to the task rate. Clamp probabilities to 0.01–0.99 and task rate to 0.1–6.0. Draw each developer's next active state with Bernoulli trials; draw each active developer's attempted tasks with a Poisson count; and draw each task's success with a Bernoulli trial. This generator uses direct trial draws and does not call the app's forecast simulator.

For weeks 7–14, one third of services improve, one third decline, and one third stay stable (34, 33 and 33 services). The group assignment is fixed from case number before generation. For an improving service, each future week adds a freshly drawn 0–0.020 to its underlying stay-active chance, 0–0.010 to its join/return chance, 0–0.008 to its task-success chance, and 0–0.15 to its task rate. Declining services subtract independent draws from those same ranges. Stable services have no directional drift. All groups retain the ordinary weekly noise. These numbers define a simulated stress test, not a claim about real workplace change.

Economic settings are SAR 180 per developer-hour, 18 saved minutes per successful task, 65% realized value, four rework minutes per failed task, SAR 2 variable cost per attempt, and SAR 7,500 avoidable fixed cost per week. These are the app's illustrative defaults, not measured workplace economics.

## Locked sequence

1. Generate the 100 six-week training histories and eight-week future outcomes with generator seed `20261212`. Write future outcomes only to `evaluation/locked/future.json`. Record its SHA-256 hash. Do not read or summarize future outcomes yet.
2. Run the existing `runModel` on each training history using the app's default two-transition lookback, eight-week horizon, 1,300 forecast simulations, seed, and decision thresholds. Save the 100 predictions and their SHA-256 hash before opening the locked outcomes.
3. Open `future.json` once, compute the planned results, and record the results and hashes. Do not tune the model or generator after seeing results. Any later changes require a new locked test and a clear revision record.

## Predefined results

- **Coverage:** number of `continue` or `retire` recommendations out of 100; report `improve` and `insufficient` separately.
- **Decision accuracy:** among covered cases, `continue` is correct when realized eight-week cumulative net value is positive; `retire` is correct when it is zero or negative. Report counts and the covered-case percentage. The `improve` and `insufficient` choices have no binary ground-truth label in this test, so they are not called correct or incorrect.
- **Wrong retirement cost:** for a `retire` recommendation with positive realized future net value, count one false retirement and add that positive net value as illustrative value forgone by stopping. Report the count, total SAR, and mean SAR per false retirement. Also report wrong-continue count and realized loss for context.
- **Calibration average gap:** sort the 100 predicted positive-ROI probabilities into ten groups of ten. In each group, take the absolute difference between mean predicted probability and the fraction with positive realized future net value. Average those ten gaps and report percentage points. Use *calibrated*, *overconfident*, and *underconfident* only with the corresponding evidence.
- **Group context:** report the realized positive-value frequency and definitive recommendation counts separately for improving, declining, and stable simulated services. This is descriptive context, not a separately optimized model.

This test can check the app under the declared simulation story. It cannot validate real-world ROI, cost assumptions, or a universal stopping policy.
