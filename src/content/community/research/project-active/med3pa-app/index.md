---
title: "Project: MED3pa-app – No-code confidence-aware model evaluation"

type: book

authors:
  - Thanh-Tri Nguyen
  - Olivier Lefebvre
  - Martin Vallières
---

## Status

In progress (June 2026 - today)

## Type

General · MEDomics Ecosystem

## Description

[MED3pa-app](https://www.med3pa.app) is an _open-source_ desktop application for Windows, macOS and Linux that makes the [MED3pa method](/research/med3pa) usable without writing code. A model that reports a single AUC on a test set is often excellent for some patients and unreliable for others; MED3pa estimates, for each patient and for each patient profile, how much a trained model can be trusted. The application brings that analysis to clinicians and clinical researchers who do not program, so they can audit a model before relying on it.

The application is a graphical interface to the [MED3pa Python package](https://github.com/MEDomicsLab/MED3pa): every result it shows is computed by the package, and every run is stored in a local database so it can be revisited, compared and applied to new patients. Its [documentation](https://github.com/MEDomicsLab/MED3pa-app-docs) covers installation, the interface and each page.

The work is organized in three steps, _Configure → Analyse → Deploy_. With MED3pa-app, users can:

- open a workspace and import their cohorts as CSV files;
- import a model trained anywhere (ONNX, pickle or joblib) with the feature order it expects, or only a column of predicted probabilities when the model lives elsewhere;
- configure how confidence is estimated (IPC, APC and MPC models, confidence formulation, profile tree depth), with an explanation for every field;
- read the Metrics by Declaration Rate (MDR) curve to see which accuracy, sensitivity or AUC the model reaches when it abstains on its least confident predictions, and on how many patients;
- explore the interactive profile tree to find the patient profiles where the model consistently underperforms;
- freeze a declaration rate into a deployed model, apply it to new patients one at a time or in batch, and route low-confidence cases to a clinician instead of answering them;
- look up any patient and read why their prediction was accepted or withheld.

## Recent Advances

- **First pre-releases (August 2026)**: installers for Windows, macOS and Linux are available on the [releases page](https://github.com/MEDomicsLab/MED3pa-app/releases), the most recent being v0.1.0-alpha.5. They run the whole pipeline, but interfaces and file formats may still change between builds.
- **Standalone application (August 2026)**: the MED3pa module first built inside the [MEDomics platform](/research/medomics-platform) was extracted into its own application, with its own website, [documentation](https://github.com/MEDomicsLab/MED3pa-app-docs) and a complete proof of concept.
- **Integration into MEDomics (summer 2026)**: the interface was first developed as a module of the MEDomics platform and presented as a poster at the [RI-MUHC Summer Student Research Day](/community/events/2026-08-13-ri-muhc-summer-student-research-day).

## Proof of Concept: One-Year Mortality

The [first proof of concept](https://github.com/MEDomicsLab/MED3pa-app-docs/tree/main/demonstration) walks through a full MED3pa study in MED3pa-app: auditing and deploying a random forest that predicts one-year mortality after a hospital stay. It uses a prepared slice of 2,473 stays and 244 features from the synthetic version of the Hospital One-year Mortality Risk (HOMR) dataset, published on [Zenodo](https://doi.org/10.5281/zenodo.12954673) by Laribi et al. (2024). Because the dataset is synthetic, the model, the cohort and three unseen stays are shipped with the guide, so anyone can reproduce the run without a data use agreement.

![Metrics by declaration rate and the APC profile tree from the first MED3pa-app proof of concept, at a declaration rate of 60%](/images/albums/research-med3pa-app/poc1-mdr-and-tree.webp "Metrics by declaration rate and profile tree, first proof of concept")

The guide covers five stages: workspace and inputs, configuring the run, reading the results, deploying and applying, and one patient in detail. At a declaration rate of 60%, where the model only answers for its most confident predictions, its AUC rose from 0.887 to 0.919. The profile tree showed what the curve alone hides: the retained patients were mostly younger stays without a lung cancer or metastasis flag, and in the largest profile the model reached a specificity of 1.00 but a sensitivity of only 0.09, meaning it almost never predicted death for these patients.

## Next Proof of Concept: Goals-of-Care Screening Across Hospital Services (in preparation)

The second proof of concept stays on the same synthetic HOMR data as the first, but asks the question MED3pa was designed for: what happens when a model is used on patients it was not built for. The HOMR model predicts one-year mortality so that patients who could benefit from a goals-of-care discussion are flagged during their hospital stay ([Laribi et al., 2024](https://doi.org/10.1007/s13755-024-00332-4)). Here, the model is developed on patients admitted to medical services and then applied to patients admitted to surgical and procedural services. The question is for which of these new patients the model can still be trusted, and whether MED3pa-app flags the others before the model is used on them.

**Predictive modeling objective.** Predict one-year mortality at admission, then use MED3pa-app to investigate:

- how the MDR curve and the profile tree change between held-out medical patients (the population the model was built for) and surgical patients (a population it was not);
- which of the two predictor sets of the original study the model can be trusted with, and for whom: demographics and admission characteristics only (AdmDemo), or the same plus admission diagnoses and comorbidities (AdmDemoDx, the 244 HOMR predictors);
- which declaration rate to deploy at, and how many surgical patients would then be routed to a clinician instead of being answered;
- how the findings compare with the performance reported by Laribi et al. (2024) on the synthetic data, an AUROC of 0.880 with AdmDemo and 0.907 with AdmDemoDx.

**About the data.** The [dataset](https://doi.org/10.5281/zenodo.12954673) holds 248,485 synthetic visits from 123,646 synthetic patients, generated with the AVATAR method from admissions to the Centre hospitalier universitaire de Sherbrooke, and is published under CC BY 4.0. As in the original study, visits to obstetrics and palliative care are excluded, since they are not concerned by goals-of-care screening. This leaves 215,250 visits from 105,764 patients, 16.5% of whom died within a year. The two populations differ markedly:

|                    | Medical services (development) | Surgical and procedural services |
| ------------------ | ------------------------------ | -------------------------------- |
| Visits             | 122,901                        | 92,349                           |
| One-year mortality | 22.2%                          | 9.1%                             |
| Mean age           | 69.6                           | 60.8                             |
| Urgent admissions  | 91%                            | 50%                              |

The service group defines the two populations, so it is not used as a predictor. Patients are split into development and evaluation sets as a whole, so that no patient’s visits end up on both sides. The dataset has no admission dates, so a temporal split as in the original study is not possible.

**Light or full version.** Like the [MEDiml proof of concept](/research/mediml), the guide will come in two sizes of the same study. The **light version** uses a 10% sample of patients (about 21,000 eligible visits) and runs in minutes, for learning the workflow and for demonstrations. The **full version** uses every eligible visit, for results that can be compared with the original study. Because the dataset is published under CC BY 4.0, both versions can be shipped with the guide, together with the preparation script and the two trained models.

**Planned stages.** As in the first guide: (1) workspace and inputs, with the medical and surgical cohorts and the AdmDemo and AdmDemoDx models; (2) configuring one session per model on held-out medical patients; (3) reading the results, choosing a model and a declaration rate; (4) moving to surgical services: running the chosen model on surgical patients, comparing the profile trees, deploying at the chosen rate and applying it to new patients; (5) results and discussion, including the comparison with Laribi et al. (2024) and what the low-confidence profiles mean for goals-of-care screening.

## Related Events

- [RI-MUHC 2026 Summer Student Research Day](/community/events/2026-08-13-ri-muhc-summer-student-research-day) (poster on integrating MED3pa into MEDomics, Montreal General Hospital, August 2026)

## Links

- [Official website](https://www.med3pa.app)
- [MED3pa-app documentation](https://github.com/MEDomicsLab/MED3pa-app-docs)
- [MED3pa-app repository](https://github.com/MEDomicsLab/MED3pa-app)
- [Releases and installers](https://github.com/MEDomicsLab/MED3pa-app/releases)
- [MED3pa method project](/research/med3pa)
- [MED3pa package repository](https://github.com/MEDomicsLab/MED3pa)
- [MEDomics Discord](https://discord.com/invite/ZbaGj8E6mP)
