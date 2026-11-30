# BUILD 2036 · Frontier 01

## Problem statement

Decision owners can assess a proposal against its immediate objective and miss how consequences propagate across other teams or systems. A utility facing lower water supply may need to reason about reserve drawdown, distributed service disruptions and continuity at essential facilities. These dependencies are often owned by different teams and are difficult to compare in a single review.

AEGIS 2036 gives decision owners a structured way to identify those dependencies, record uncertain assumptions and compare proposed interventions before committing resources.

## Innovation

Five specialized agents share validated intermediate outputs. The Critic names an earlier claim, the evidence missing from it and the revision requested. The Simulation agent reruns once with that critique, and the interface shows the original and revised narratives. An interactive causal graph traces downstream effects. A deterministic stress index lets reviewers compare action and no action under identical inputs. A review checkpoint records a human decision on each proposed intervention.

## Intended impact and validation

Start with business continuity and city service planning. Evaluate pilot runs for time to first actionable risk, previously missed dependencies surfaced, evidence requests owners can verify and corrective actions accepted. Compare these measures with teams' existing pre-mortem or continuity review processes. The prototype uses illustrative scenarios, and outcome improvements remain hypotheses for pilot evaluation.

## Business model and scalability

Pilot with municipal utilities, operations teams and mid-sized manufacturers. Sell recurring team access for shared review history and scenario libraries, with usage allowances for live simulations. Offer enterprise plans for private deployments, data retention controls and integration with existing risk registers.

The hackathon build uses one FastAPI instance and SQLite. A later multi-tenant version would add identity and organization-level access, move records to a managed database, and queue long-running analyses with worker concurrency and spending controls. Versioned templates and report schemas would support audits and comparisons across teams.
