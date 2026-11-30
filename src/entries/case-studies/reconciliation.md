---
title: "Making data reconciliation observable: FastAPI monolith → Airflow + ECS"
short: "Reconciliation platform on Airflow + ECS"
company: "Philip Morris International"
order: 3
date: "2024-03"
before: "1 run for everything"
after: "1 task per process"
resultLabel: "every daily and weekly reconciliation process has its own task, logs and retries"
status: "shipped"
role: "Data Engineer"
scope: "~50 tables"
stack: ["Apache Airflow", "EcsRunTaskOperator", "DAG Factory", "AWS ECS", "SQL Server", "Snowflake", "Terraform"]
summary: "Turned one FastAPI run that did every reconciliation into one task per process, so each can be traced, retried and added on its own."
diagram:
  caption: "Extraction into Snowflake is done by a separate pipeline. Each reconciliation process checks its sources are there, fetches from them, and reconciles against Snowflake."
  lanes:
    - label: "Before · 1 run for everything"
      muted: true
      stages:
        - label: "Trigger"
          nodes:
            - { t: "One FastAPI run" }
        - label: "Inside that one run"
          note: "one failure stops the run, and it's hard to see which process broke"
          nodes:
            - { t: "Process A", s: "daily" }
            - { t: "Process B", s: "weekly" }
            - { t: "… process N" }
    - label: "After · 1 task per process"
      stages:
        - label: "Config"
          nodes:
            - { t: "DAG Factory", s: "builds the DAG from config, one task per process", hi: true }
        - label: "Own task each · on ECS"
          note: "each with its own logs, status and retries"
          nodes:
            - { t: "Process A task", s: "check sources → fetch → reconcile" }
            - { t: "Process B task", s: "check sources → fetch → reconcile" }
            - { t: "… process N task", s: "check sources → fetch → reconcile" }
        - label: "Compared against"
          nodes:
            - { t: "Snowflake", s: "loaded by the separate ELT pipeline" }
  band: "Airflow EcsRunTaskOperator · a failed process is retried on its own, the others keep running"
---

## Context

Data is extracted into Snowflake by a **separate ELT pipeline**. The reconciliation platform verifies that load: it checks **SQL Server source data against Snowflake** and emails the results to the team.

## Problem

Every daily and weekly reconciliation process ran inside **one FastAPI run**. Each process checked that its source data was there, fetched from the source, and reconciled against Snowflake. When the run failed, it was hard to tell which process broke, and you couldn't rerun just that one.

## Decision

- **One task per process.** Each reconciliation process runs as its own isolated task on ECS, orchestrated by Airflow's `EcsRunTaskOperator`, with its own logs, status, and retries.
- **DAG Factory** builds the DAG and its tasks from config, so adding a reconciliation is a config change instead of new code.

## Alternatives considered

| Option | Why not |
|---|---|
| Keep the single FastAPI run, add more logging | Still one unit of failure, so no per-process retries or status |

## Result

> Covers **~50 tables**. A failure points to a single process, and a rerun only touches that process.

## Lessons

- Giving each process its own task is often worth more than making the whole thing faster.
- For large tables, hash-based chunk comparison scales much better than comparing every row.
