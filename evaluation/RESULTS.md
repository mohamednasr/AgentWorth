# Locked simulated test results

The plan in [PLAN.md](PLAN.md) was written before outcomes were generated. These 100 simulated pooled services are **not** workplace evidence or a validation of real organizational ROI. The student's private aggregate counts were not copied into the test.

## Primary results

| Measure | Result |
| --- | ---: |
| Definitive recommendations (continue or retire) | 87/100 (87.0% coverage) |
| Correct definitive recommendations | 73/87 (83.9%) |
| Continue / improve / retire / insufficient | 63 / 13 / 24 / 0 |
| Wrong retirement recommendations | 5 |
| Simulated positive future net value forgone by wrong retirements | SAR 73,893 |
| Mean value forgone per wrong retirement | SAR 14,779 |
| Wrong continue recommendations | 9 |
| Simulated future loss incurred by wrong continues | SAR 56,425 |

The value-forgone figure assumes retirement immediately avoids all future operating costs and also gives up all positive future net value. It is an illustrative consequence under the declared SAR assumptions, not a measured business loss. Improve and insufficient recommendations are shown as uncovered cases because this test has no direct correct/incorrect label for them.

## Calibration check

- Average gap across ten groups of ten: **12.4 percentage points**.
- Mean predicted positive-value probability: 68.6%; observed positive-value frequency: 62.0%. On this aggregate comparison, forecasts were overconfident.
- The student guessed **under 10 percentage points** before opening outcomes. That guess was outside the recorded range.

## Group context

| Simulated future behavior | Services | Positive future value | Continue | Retire |
| --- | ---: | ---: | ---: | ---: |
| improving | 34 | 32 | 26 | 6 |
| declining | 33 | 8 | 17 | 10 |
| stable | 33 | 22 | 20 | 8 |

## Lock record

- Locked future SHA-256: `99093d7b79f80b0f9aacf9065375101393cbc076385738dd273a3b3195c42580`
- Frozen predictions SHA-256: `c7bb7c8603912667efbc6941fc292f550cd157d7aad11dad7d2c3ccdf3954cd5`
- The locked futures were read once by `evaluation/evaluate.mjs` after predictions were saved. The forecast model and test generator were not tuned after opening them.
