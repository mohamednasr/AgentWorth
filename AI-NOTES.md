# AI use notes — to disclose at submission

## Submission audit (2026-12-12)
- The student requested a generic agent simulator for users rather than developers, and chose to keep the economic story based on **time saved for users**. ChatGPT changed the public population labels, validation messages, README, and submission guide to say “users”; clarified the time-value inputs; and added an expected net user-hours-saved output. The financial calculation, locked simulated test, and student's PDF were left untouched.
- ChatGPT reran the local upload checker and production build, confirmed the new labels and saved-hours output in the rendered preview, and checked that an original frozen forecast and the financial arithmetic are unchanged.
- The student asked ChatGPT to validate the website against the local Stanford starter rules and explicitly reserved the PDF for their own review and editing. ChatGPT did not edit the PDF or writeup files.
- ChatGPT ran the starter checker and a Vite production build, rendered the desktop and narrow preview in Chrome, and reviewed the upload folder, data provenance, accessibility labels, and submission assets.
- ChatGPT darkened several low-contrast labels, marked the illustrative example data as simulated in code and on the page, clarified the methods text, and updated `SOURCES.md`.
- ChatGPT created a 1280 × 720 project thumbnail PNG and editable SVG using the website's visual style.
- The student chose a separately generated simulated locked test set with 100 pooled services, six observed weeks and eight future weeks; a balanced mix of improving, declining and stable cases; and decision accuracy plus cost of wrong retirement choices as primary results. Before seeing test outcomes, the student guessed that the calibration average gap would be under 10 percentage points.
- The student clarified that weekly behavior can vary and that the product goal is to support a user's keep/improve/retire decision. ChatGPT preregistered a test with varying weekly simulated parameters, used the app's fixed illustrative SAR economics, and kept the private workplace totals out of all test files.
- The student later supplied four weeks of real workplace aggregate developer and task counts for a pooled service of 10 AI agents. The student directed ChatGPT to keep those counts out of the public app and use them only as a starting point for a fully simulated six-week training set. No workplace counts have been added to the public app or test generator.
- For each simulated pooled service, the student chose 250 eligible developers and hypothetical weekly transition ranges of 75–95% stay-active and 5–20% join/return. The student chose the app's fixed illustrative SAR economic settings for the test.
- ChatGPT generated 100 simulated six-week training histories, locked the next eight weeks, froze predictions without reading future outcomes, and opened the locked futures once. The preregistered results are in `evaluation/RESULTS.md`: 73/87 definitive decisions correct, five wrong retirements with SAR 73,893 of simulated positive future value forgone, and a 12.4-percentage-point calibration average gap. The website reports these as simulated results without claiming real-world validation.
- The student chose to introduce the project with the question of whether to keep investing in, improve, or retire an AI agent. ChatGPT updated the website headline, README, and thumbnail to match, and added a factual, clearly labeled simulated-test summary on the website.
- ChatGPT replaced the outdated `PROJECT-GUIDE.md` with the current upload and submission guide.
- A local checker cannot certify the live Stanford upload test. The author still needs to run that test in the submission form, finish the PDF, and provide a qualifying video if required. The locked test was simulated; real-world prospective validation has not been performed.

## Likelihood chart correction (2026-12-12)
- The student asked ChatGPT to check the likelihood chart.
- ChatGPT found that the chart displayed a relative likelihood while the course defines score as log₁₀ likelihood. It corrected the Binomial score, made the chart cover 0–100%, and marked both the MLE and the chosen parameter.
- ChatGPT verified representative Binomial scores and boundary cases, built the app, and reran the course checker.

## Local preview permission fix (2026-12-12)
- ChatGPT diagnosed a root-owned `node_modules` folder that prevented Vite from creating its dependency cache.
- ChatGPT configured Vite's local preview cache in the writable project folder; this does not change the uploaded `app/` folder.
- ChatGPT ran the course check and a production build successfully, then started the local preview and received HTTP 200 from it.

## GitHub Pages preparation (2026-12-21)

- The student chose GitHub Pages for hosting the simulator.
- ChatGPT added a deployment workflow, Vite build and preview commands, and publishing instructions in the README.
- ChatGPT installed the locked dependencies in a clean directory, passed the course checker, and verified that the production site and its assets loaded in Chrome under `/AgentWorth/`.

## Decisions made by the student / project author
- Identified the real-world question: how enterprise AI-agent adoption relates to ROI and when declining adoption should trigger retirement.
- Chose the Maximum Likelihood Estimation (MLE) framing and the interactive React website format.


## Work completed with ChatGPT (GPT-6)
- Read the Stanford starter bundle and applied its offline, size, accessibility, and import restrictions.
- Designed the binomial retention model, score (log10 likelihood), MLE estimator, 95% Wilson interval, break-even model, and a three-outcome illustrative stopping rule.
- Implemented the React/TypeScript user interface, CSS, local JSON dataset, interactive charts, numeric controls, scenario presets, and limitations section.
- Added transparency labels for hypothetical economics and unknown Agent B observation duration.
- Executed the starter's `node tools/check.mjs`; it passed.
- Parsed/transpiled App.tsx with TypeScript to check syntax and independently checked the default scenario calculations.
- A full browser-rendered preview was not verified in this environment because installing the starter dependencies timed out.

## Still for the student to decide before Stanford submission
- Choose and record a prospective prediction **before** a new test period; historical observed figures cannot serve as a locked test set after they have been inspected.
- Validate agent evaluation periods and measure actual costs and incremental productivity.
- Run a local browser preview and Stanford's live submission checks; create the 16:9 thumbnail and 60-second video.

## Writeup/PDF preparation (2026-11-20)
- ChatGPT reviewed Stanford's `writeup/WRITEUP-TEMPLATE.md` and `AI-POLICY.md`, drafted a two-page, 11-point-or-larger PDF and editable Markdown writeup, and created/checked the likelihood figure and illustrative ROI sensitivity table.
- The author must add their own name, confirm permission to share workplace aggregates, review the draft and scientific claims, choose a prospective prediction and locked evaluation dataset if desired, and accurately disclose AI assistance when submitting.

## AgentWorth redesign (2026-12-12)
- The student identified that the earlier small workplace dataset was insufficient to support the original ROI/retirement claims, and proposed a general-purpose website where users supply their own data and receive estimated ROI probability, stopping guidance, and peak analysis.
- ChatGPT implemented a new React UI with synthetic example series, editable weekly developer/task observations, economic settings, and user-entered-data mode. It replaced the single-checkpoint model with per-week stay/return/task-success MLE and Poisson task intensity.
- ChatGPT implemented a seeded Monte Carlo forecast using posterior draws, 10th–90th percentile time-series trajectories, expected net value, a positive-ROI probability and an observed-peak-holds measure. Decision thresholds are explicitly labeled illustrative. It added model assumptions, caveats about representativeness and the absence of held-out validation.
- Removed the private workplace-observation JSON from the revised upload folder and marked the previous paper as superseded (it was removed from this new project package). The starter thumbnail/video/writeup guides remain.
- Checked the revised app with `node tools/check.mjs` (pass) and TypeScript transpilation (no syntax diagnostics). Executed direct model tests (including a 20/20 full-adoption case and an invalid-transition case). A full browser preview was **not** verified because `npm install` timed out in the execution environment.
- Before submission the student should review model assumptions, supply a locked future evaluation dataset or clearly label the deliverable exploratory, independently validate the proposed decision policy, prepare the thumbnail/video, run the live Stanford preview, and disclose AI assistance.
