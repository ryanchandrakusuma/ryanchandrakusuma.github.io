---
title: "Stopping one failed table from failing a 150GB nightly ELT pipeline"
short: "Failure isolation for a 150GB nightly ELT pipeline"
company: "Philip Morris International"
order: 1
date: "2024-03"
before: "1 failure stops all"
after: "each table fails alone"
resultLabel: "easy to see and rerun what broke; bonus: 7h → ~3.5h per run at the same cost"
status: "shipped"
role: "Data Engineer"
scope: "~150GB per run"
stack: ["AWS Glue", "AWS Lambda", "Amazon S3", "MySQL", "Snowflake", "Python", "Terraform"]
summary: "The nightly extraction was one sequential chain, so one bad table stopped every table after it. I split it into isolated per-table jobs that fail on their own and show exactly what broke. A faster run came as a bonus."
diagram:
  caption: "Each table now runs as its own job with its own status, logs and retries, capped at 10 connections per source database."
  lanes:
    - label: "Before · one chain"
      muted: true
      stages:
        - nodes:
            - { t: "6 MySQL databases", s: "RDBMS, ~150GB, 300+ tables in total" }
        - nodes:
            - { t: "Sequential Lambda chain", s: "one failed table stops every table after it" }
        - nodes:
            - { t: "Snowflake", s: "hard to tell which table broke" }
    - label: "After · isolated per-table jobs (bonus: ~3.5 hours instead of ~7, same cost)"
      stages:
        - label: "Source"
          nodes:
            - { t: "6 MySQL databases", s: "RDBMS, ~150GB, 300+ tables in total" }
        - label: "Dispatch"
          nodes:
            - { t: "Glue job dispatcher", s: "starts one Glue job per table" }
        - label: "Extract"
          note: "max 10 connections per database · up to 3 retries"
          nodes:
            - { t: "Glue job · table 1" }
            - { t: "Glue job · table 2" }
            - { t: "… table N" }
        - label: "Land"
          nodes:
            - { t: "S3", s: "each table's extract" }
        - label: "Check"
          note: "fail → that table is held back, not loaded"
          nodes:
            - { t: "Listener Lambda", s: "S3 event → schema checks" }
            - { t: "Airflow sensors", s: "wait for every table's schema JSON" }
        - label: "Load"
          nodes:
            - { t: "Snowflake", s: "upsert in one transaction", hi: true }
---

## Context

PMI's regional data platform is **ELT**. Data is extracted from **6 MySQL databases**, loaded into Snowflake, then transformed through three layers using stored procedures. The ~12-person team was split between a SQL team that owned transformations and a data engineering team that owned the pipeline.

## Problem

The legacy extraction was a **sequential, self-invoking Lambda chain** that processed one table after another. When one table failed, **every table after it failed too**, and it was hard to see which table had broken and why. Recovering meant rerunning the chain, and a full run took about **7 hours**.

## Decision

Give every table its own isolated extraction job, so a failure stays with that table and is easy to find, debug and rerun. Cap how many run at once, and make every load safe to retry.

- **Glue job dispatcher.** A dispatcher starts one AWS Glue job per table, and each job extracts its table from one of the 6 MySQL databases into S3.
- **Bounded concurrency.** Each of the 6 source databases gets at most **10 connections** at once, so no source database is overloaded.
- **Event-driven load with schema checks.** When a table lands in S3, an S3 event triggers a **listener Lambda** that runs schema checks. Only a table that passes is loaded into Snowflake, so a bad table is held back on its own instead of breaking the load. Alongside it, **Airflow sensors** check that every table's schema JSON exists, so a table that never arrived is caught too.
- **Transactional upserts.** The load into Snowflake is a PK-keyed upsert in one transaction, so a partial failure never leaves half-loaded data.
- **Retries.** Up to 3 retries, each with a fresh connection, for intermittent stale or stuck MySQL connections.

I owned this end to end: the design was mine, and I was the person in charge whenever it broke in production.

## How a failure gets noticed and fixed

Nobody has to watch logs overnight:

| Time | What happens |
| --- | --- |
| 12:15 a.m. | Extraction starts. Each table writes a **schema JSON** to S3 as its completion marker. |
| 1:30 a.m. | The Airflow DAG starts, when most tables are done. Each table's **sensor** waits up to 30 minutes for its data. |
| 2:30, 3:30, 4:30 a.m. | A sensor that failed retries every hour, up to 3 times. |
| ~5:00 a.m. | Still missing? Airflow **emails the team, then alerts our phones**. |

Recovery is targeted. Manual extraction is config-driven, so after a failure we list just the failed tables and re-extract those, instead of re-running all 300+.

## Alternatives considered

| Option | Why not |
|---|---|
| AWS Lambda per table | 15-minute execution limit, too short for the biggest tables |
| Keep the chain, just tune queries | One failed table would still stop every table after it |

## Trade-offs

The speed-up was a bonus, and smaller than the extra concurrency suggests: about **2×**. Knowing why matters for the next round:

- **Long tail.** Table sizes are very uneven, so a few huge tables set the total runtime. The fix is to start the biggest tables first.
- **Shared source I/O.** Concurrent reads compete for the same database. The fix is to read from a replica.
- **Glue startup overhead** adds a fixed cost to every job.
- **Huge tables** can be split further with Spark JDBC partitioned reads.

Incremental loads use `updated_at`, and soft deletes use `deleted_at`. A window from "yesterday 00:00 to now" can miss rows stamped just before midnight that commit after the run starts. You either widen the window or accept the gap as a documented trade-off. The long-term fix upstream is `ON UPDATE CURRENT_TIMESTAMP`, with hash-based chunk reconciliation to catch drift.

## Result

> **One failed table no longer fails the rest.** Each table has its own job status and logs, so a failure points straight at the table that broke, and only that table needs a rerun.
>
> Bonus: the run also dropped from **7 hours to ~3.5 hours, at the same cost.**

## What I'd do today

- Replace the custom dispatcher with a **Step Functions Map state** using `MaxConcurrency`, or Glue's built-in max concurrent runs.
- Schedule the largest tables first to shorten the long tail.
