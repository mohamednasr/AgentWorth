# AgentWorth — submission guide

**Question:** Given weekly activity, task outcomes, and stated economic assumptions, should an organization keep investing in its AI agent, improve it, or consider retirement?

## Website upload

Upload only the three files in `app/`: `App.tsx`, `App.css`, and `model.ts`. The examples in the app are **simulated** demonstration values; there are no workplace observations in the upload.

The app estimates stay-active, join/return, and task-success probabilities from Binomial counts, and task attempts per active user-week from a Poisson rate. It simulates eight future weeks by default to estimate the chance of positive cumulative net value. The likelihood explorer's score is the Binomial log₁₀ likelihood. The stopping thresholds are illustrative and have not been validated as a real business policy.

The value model is based on **user time saved**. A visitor enters minutes saved per successful task, extra minutes after a failed task, an estimated value for one user hour, and operating costs. The forecast shows net user hours saved as well as financial outcomes. Its default values are simulated assumptions, not measured savings.

Run the local checker and preview from the project root:

```sh
node tools/check.mjs
npm run dev
```

The local checker is a preview of the upload rules. Run the live website check in Stanford's submit form before submitting.

## Other submission materials

- Thumbnail: `thumbnail/agentworth-thumbnail.png` is a 1280 × 720 project image. Its SVG source is beside it.
- Video: no finished video file is in this project folder. Follow `video/VIDEO-SCRIPT.md` and the submit form's requirements.
- PDF: the student is reviewing and finishing it separately. No PDF is bundled here.
- Sources and disclosure: review `SOURCES.md` and `AI-NOTES.md` before submission.
- Test: the locked simulated test design and results are in `evaluation/PLAN.md` and `evaluation/RESULTS.md`. The test does not establish real-world predictive accuracy.

The website remains an exploratory teaching model. Simulated test results assess behavior under the declared simulation assumptions; they cannot establish accuracy for real organizations.
