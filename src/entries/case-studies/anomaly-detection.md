---
title: "Daily anomaly reporting for a large Indonesian bank"
short: "Anomaly reporting for a large Indonesian bank"
company: "PwC Indonesia"
order: 2
date: "2025-09"
before: "full table scans"
after: "40% faster"
resultLabel: "data retrieval in the Spark pipelines, with ~20 use-case reports ready by 7 a.m. every day"
status: "shipped"
role: "Senior Associate, Risk Assurance (Data Engineer) · led 6 engineers"
scope: "~20 use cases"
stack: ["PySpark", "Python", "Hive", "FastAPI"]
summary: "The daily ETL behind a bank's irregular-transaction reports: ~20 use cases ready by 7 a.m., 40% faster data retrieval, and a metadata orchestrator for jobs with several prerequisites."
diagram:
  caption: "Daily batch flow, from raw staging tables to the 7 a.m. reports."
  lanes:
    - stages:
        - label: "Ingest"
          nodes:
            - { t: "Raw staging tables", s: "in Hive" }
        - label: "Transform"
          nodes:
            - { t: "PySpark on Cloudera", s: "use-case tables, Hive partitioning" }
        - label: "Detect"
          nodes:
            - { t: "Use-case checks", s: "~20 irregular-transaction use cases" }
        - label: "Serve"
          nodes:
            - { t: "SQL Server", s: "reporting web app + Tableau" }
            - { t: "FastAPI service", s: "LLM summary per use case" }
        - label: "Output"
          nodes:
            - { t: "Daily reports", s: "~20 use cases, ready by 7 a.m.", hi: true }
  band: "Metadata-driven orchestration resolves job dependencies · freshness checks flag any date with no output"
---

*The client, its figures and its business rules are generalised on this page to protect client confidentiality.*

## Context

At PwC Risk Assurance, I worked on data platforms for banking clients. The main one was the data behind daily irregular-transaction reports for **a large Indonesian bank**: **~20 use cases** across thousands of business units, ready by **7 a.m.**

The project ran as four teams in a chain:

| Team | Job |
| --- | --- |
| Accounting | Defines the business cases (the anomaly use cases) |
| Ingestion | Brings the bank's raw data into the warehouse (Hive) |
| **ETL (my workstream, 6 engineers)** | Turns raw data into ready-to-use use-case tables with PySpark on Cloudera, loaded into SQL Server |
| Dashboards | Builds the Tableau dashboards for the reporting web app |

## What a use case looks like

Each use case compares a change in a record with the transactions that should explain it. A typical pattern: a customer's status improves, but their transaction history shows nothing that would justify it. The check flags the record when the two don't agree, so the people reviewing it only look at what needs a second look.

## How data retrieval got 40% faster

While reviewing the existing codebase for production readiness, I checked how each job's extraction filters selected its data. They filtered on an extract-date column. That column isn't a partition key, so Spark had to scan the **whole table** to find the matching rows.

Most of those tables also had a partition-date column, the actual partition key, holding the same value as the extract date for every row. I switched the filters to the partition column. Spark could then skip every partition outside the date range (partition pruning) and read only the data it needed.

```sql
-- before: full table scan
WHERE extract_date BETWEEN :start AND :end
-- after: reads only the matching partitions
WHERE partition_date BETWEEN :start AND :end
```

## A metadata orchestrator for tasks with several prerequisites

All PySpark development ran on **Cloudera Workbench**. Its job scheduler supports only one prerequisite per task. Task A can be the prerequisite of several tasks, but a task can't wait for more than one.

That became a problem for one heavy use case. The cluster was shared with other teams and had fixed capacity, so adding resources wasn't an option. Instead, I split the process from national level into business-unit level and moved some calculations into their own intermediate tables. Their results feed the next calculations until the final table is built. The final table can only run once **all** of those calculations are done.

To handle this, I built a metadata orchestrator:

- **A metadata table records finished tasks.** When a task completes, it writes a row with the task name and the data date it processed.
- **Data date, not run date.** Source data lands a few days after its business date, so each run processes an earlier data date. Keying on the data date also keeps backfills correct. I partitioned the metadata table by data date too, since it gains rows for every task every day and would otherwise grow very large.
- **Triggered by prerequisites, not cron.** When task A finishes, the orchestrator checks each task that depends on it (say B, C and D). A task starts only when every one of its prerequisites for that date is recorded as complete and still unprocessed (`is_processed = false`). Once the task is triggered, those rows flip to `is_processed = true`, so later checks don't trigger it again.
- **Idempotent writes.** Results are upserted into HDFS, so rerunning a task doesn't duplicate data. Duplicate metadata rows for unprocessed tasks are harmless.

<figure class="diagram">
<div class="d-lane muted">
<p class="d-lane-label">The problem</p>
<div class="d-row">
<div class="d-stage"><p class="d-stage-label">Prerequisites</p><div class="d-nodes">
<div class="d-node"><strong>Calculation 1</strong><span>business unit A</span></div>
<div class="d-node"><strong>Calculation 2</strong><span>business unit B</span></div>
<div class="d-node"><strong>Calculation 3</strong><span>intermediate table</span></div>
</div></div>
<span class="d-arrow" aria-hidden="true"></span>
<div class="d-stage"><p class="d-stage-label">Final table</p><div class="d-nodes">
<div class="d-node"><strong>Final calculation</strong><span>needs all three</span></div>
</div><p class="d-note">Workbench allows only one prerequisite per task</p></div>
</div>
</div>
<div class="d-lane">
<p class="d-lane-label">The metadata orchestrator</p>
<div class="d-row">
<div class="d-stage"><p class="d-stage-label">Task finishes</p><div class="d-nodes">
<div class="d-node"><strong>Task A done</strong><span>results upserted into HDFS</span></div>
</div></div>
<span class="d-arrow" aria-hidden="true"></span>
<div class="d-stage"><p class="d-stage-label">Record</p><div class="d-nodes">
<div class="d-node"><strong>Metadata table</strong><span>task A · data date D · is_processed = false</span></div>
</div></div>
<span class="d-arrow" aria-hidden="true"></span>
<div class="d-stage"><p class="d-stage-label">Check dependents</p><div class="d-nodes">
<div class="d-node"><strong>Task B</strong><span>all prerequisites done</span></div>
<div class="d-node"><strong>Task C</strong><span>still waiting, check again later</span></div>
</div></div>
<span class="d-arrow" aria-hidden="true"></span>
<div class="d-stage"><p class="d-stage-label">Trigger</p><div class="d-nodes">
<div class="d-node hi"><strong>Task B starts</strong><span>its prerequisite rows flip to is_processed = true</span></div>
</div></div>
</div>
</div>
<p class="d-band">Keyed by data date, so backfills work · upserts make reruns safe</p>
<figcaption>Tasks start when their prerequisites are complete, not on a cron schedule.</figcaption>
</figure>

Cron wasn't a good fit: each task starts a new JVM and Spark session, and run times had no fixed pattern. A fixed schedule would either start a task before its inputs were ready or leave it waiting idle.

## Keeping the 7 a.m. reports complete and correct

Two problems made report users double-check every number.

**Missing reports.** Some source data arrived late, but the pipeline still ran for that date, so its report came out empty. I changed the pipeline so a date is processed only once its source data has landed, and added **freshness checks** that flag any date with no output. The team then told report users in advance when a report would be late, and re-ran the held-back date once its data arrived.

**Duplicated records.** Joins on the GL key fanned out: many transactions share one GL, and one GL can map to several business-unit rows, a many-to-many join. I reordered the joins:

1. Inner-join the descriptive tables (GL, address, branch and so on) into **one combined lookup**.
2. **Left-join the transactions onto it as the last step**, so a transaction is never dropped, even if its GL is later changed or removed from the reference data, and never counted twice.

Report users came to trust the numbers and stopped double-checking them. The pipeline was stable enough to hand over to the client's team, who kept running it from my handover documentation, and the freshness checks told them exactly which date to re-run.

## Leading the last release on a shared cluster

The last release added **5 new business cases** and backfilled their history, about **10 backfill pipelines**. The cluster was shared, and running every backfill at once would have taken all the remaining resources and stalled everyone else's jobs.

- **Ran 2–3 backfills at a time**, especially the heavy ones, accepting that history would land later.
- **Benchmarked each pipeline** over a few date ranges, with my team helping run them while I reviewed the results, to estimate how long each would take.
- **Asked the bank to rank the business cases**, and built a timeline from that ranking and the benchmarks showing when each pipeline would finish.
- **Reported directly** during deployments to every level at PwC, up to Partners and Directors, and to the bank's stakeholders: progress, any errors, and the trade-offs of each option.

The bank accepted the plan: with no extra capacity available, a slower backfill on a clear timeline was the workable option. **Every backfill finished on the timeline, and a few finished early.**

## Result

> **~20 use-case reports ready by 7 a.m. every day**, **40% faster data retrieval** in the Spark pipelines, and **every backfill on or ahead of its timeline**.
