# Research notes: AgentWorth

**Proposed question:** Given weekly observations, how reliably can a simple probabilistic model forecast an agent's future incremental net value and avoid premature/late retirement?

**Parameter story:** Markov active/inactive transitions using Binomial probabilities; weekly attempted tasks with a Poisson rate; independent Binomial task success; incremental financial value from completed successful tasks, adjusted for variable, rework, and avoidable fixed costs.

**Estimation:** Binomial and Poisson MLE; Bayesian Beta and Gamma distributions express parameter uncertainty; Monte Carlo generates forecast outcomes.

**Primary target:** P(future cumulative incremental net value > 0) over the chosen horizon. **Secondary:** Probability forecast weekly value never exceeds the highest observed weekly value, which is not a lifetime peak statement.

**Pre-registered hypothesis and test:** Still required. Before evaluation, choose a forecast horizon, loss function and fixed stopping threshold, lock synthetic test-generation seeds or a real later-period dataset, and compare against naive adoption-threshold stopping, reporting calibration and expected decision loss. The current dashboard is an *exploratory tool*; it has not been shown to predict a real company's ROI.

**Two-page PDF:** The previous PDF explains a different model and has been intentionally excluded from the revised package. A new research paper should be prepared only after the evaluation design/results are finalized.
