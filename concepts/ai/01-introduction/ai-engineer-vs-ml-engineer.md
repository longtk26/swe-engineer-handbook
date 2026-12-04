---
title: AI engineer vs ML engineer
track: ai
section: 01-introduction
group: Introduction
roadmap: https://roadmap.sh/ai-engineer
status: draft
last_reviewed:
---

# AI engineer vs ML engineer

> **TL;DR:** An ML engineer starts from data and builds, trains and runs models. An AI engineer starts from a model that already exists and builds a product with it. The line is blurry: both write production code, many AI engineers learn fine-tuning and evaluation, and many ML engineers now build LLM applications.

## Why it matters

The two job titles are often mixed up, and so are the skills people expect from them. Knowing the difference helps you see which problems call for which approach, what to learn next, and when an LLM is the wrong tool and a classic ML model would do better.

## How it works

| | ML engineer | AI engineer |
|---|---|---|
| Starts from | Data | A pre-trained model |
| Main output | A trained model and the pipeline that feeds and serves it | A product feature or application |
| Typical tools | PyTorch, scikit-learn, feature stores, training clusters, MLOps tools (experiment tracking, model registries) | Model APIs and SDKs, vector databases, agent frameworks, evaluation and tracing tools |
| Key skills | Statistics, ML algorithms, feature engineering, training and tuning, model serving | Software engineering, prompting and context, RAG, agents, evaluation, product sense |
| Typical problems | Fraud detection, recommendations, demand forecasting, mostly from structured data | Assistants, document Q&A, extraction from unstructured text, coding and workflow agents |
| How quality is measured | Metrics on a held-out test set (accuracy, precision and recall, error) | Evaluations over example tasks, scored by code, another model or people |
| Time to a first version | Weeks to months: collect data, train, tune | Hours to days: a model is already available |

### Nearby roles

- **AI or ML researcher:** invents new model architectures and training methods, and publishes results.
- **Data scientist:** analyses data to answer business questions, and often builds models for analysis rather than for production.
- **ML engineer:** turns models into reliable production systems and trains them on company data.
- **AI engineer:** turns existing models into products.

### Where the roles overlap

- **Fine-tuning** an open model on company data.
- **Evaluation:** both need test sets and metrics.
- **Serving open models** on your own servers, where speed and GPU cost matter.
- **Data pipelines:** an ML engineer feeds training; an AI engineer feeds retrieval.

## In practice

Which approach fits depends on the problem, not the job title:

| Problem | Better fit | Why |
|---|---|---|
| Predict which customers will cancel, from account data | Classic ML (e.g. gradient-boosted trees) | Structured data, a clear label, and cheap, fast, explainable predictions |
| Answer employee questions from internal documents | LLM with RAG | Unstructured text, open-ended questions, no labelled data needed |
| Sort support emails into 12 categories | Either | An LLM works on day one; a small trained classifier is cheaper at high volume once you have labelled examples |

## My experience

> _For the owner to fill in: where I've used this, what surprised me, what I'd do differently._

## Pitfalls

- **"AI engineering is just prompts."** Most of the work is software engineering, data and evaluation around the prompt.
- **"You need a PhD to build with AI."** Building products on existing models needs strong engineering, not research maths.
- **Using an LLM for everything.** For prediction from structured data, a classic model is often more accurate, faster and far cheaper.
- **Ignoring ML basics.** Ideas like train and test splits, overfitting and metrics matter for evaluation and fine-tuning too.

## Self-check

1. What does each role start from, and what does each produce?
2. Give one problem where a classic ML model is a better choice than an LLM, and say why.
3. Name two areas where the two roles overlap.

<details>
<summary>Answers</summary>

1. The ML engineer starts from data and produces a trained model with its pipeline. The AI engineer starts from a pre-trained model and produces a product feature.
2. For example, predicting customer cancellations from account data: it's structured data with a clear label, and a trained model is cheaper, faster and easier to explain.
3. Any two of: fine-tuning, evaluation, serving open models, data pipelines.

</details>

## Related

- [What is an AI engineer](what-is-an-ai-engineer.md): the role in detail.
- [Training and inference](../02-how-llms-work/training-and-inference.md): the ML engineer's world (training) and the AI engineer's (inference).
- [Fine-tuning](../02-how-llms-work/fine-tuning.md): where the two roles meet.

## References

- [AI Engineer roadmap](https://roadmap.sh/ai-engineer): includes the roadmap's own comparison of the two roles.
- [The Rise of the AI Engineer](https://www.latent.space/p/ai-engineer): describes the range of roles from ML researcher to AI engineer.
