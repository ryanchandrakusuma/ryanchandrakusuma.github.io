---
title: "Bringing 5 markets back onto one regional data platform"
short: "5 markets onto a regional platform"
company: "Philip Morris International"
order: 2
date: "2024-03"
before: "6 months of missing data"
after: "5 markets, one pipeline"
resultLabel: "data flowing again for 5 markets into one regional warehouse; adding a market is one config entry"
status: "shipped"
role: "Data Engineer · all development and the format discussions with the regional manager"
scope: "5 markets · ~15 tables each · 500 MB–1 GB a day"
stack: ["AWS Glue", "Amazon S3", "Python", "pandas"]
summary: "A legacy Matillion pipeline had silently stopped delivering for 6 months. I replaced it with one cross-account AWS pipeline that extracts each market at 7 a.m. its local time, where adding a market is a config entry instead of new code."
diagram:
  caption: "One pipeline serves every market. An hourly dispatcher checks each market's local time and extracts the ones that have just reached 7 a.m."
  lanes:
    - label: "Before"
      muted: true
      stages:
        - nodes:
            - { t: "Legacy Matillion pipeline", s: "no clear owner, unmaintained for over a year" }
        - nodes:
            - { t: "Regional reports", s: "last data 6 months old, and nobody noticed" }
    - label: "After · runs in my team's AWS account"
      stages:
        - label: "Config"
          nodes:
            - { t: "One entry per market", s: "country + timezone" }
        - label: "Every hour"
          nodes:
            - { t: "Glue dispatcher", s: "which markets are between 7 and 8 a.m. local time?" }
        - label: "Extract"
          note: "previous full day, in the market's local time"
          nodes:
            - { t: "Glue extraction", s: "~15 tables, written in chunks" }
        - label: "Write"
          nodes:
            - { t: "Regional account S3", s: "pipe-separated, quote-all csv.gz, per market and date", hi: true }
  band: "Re-runs clear that market's folder for that date first, so they overwrite instead of appending"
---

## Context

PMI's regional team needed the same datasets from **5 markets**, including Indonesia, the Philippines and Jordan, in one regional warehouse for regional reports.

That data came through a **legacy Matillion pipeline with no clear owner**. Nobody had maintained it for over a year, and it had been failing without anyone noticing. When we checked thoroughly, **the last data had arrived 6 months earlier.**

The transactional database sat with our market, and our codebase already ran on AWS, so my team lead proposed a new AWS pipeline. Not every market had its own AWS account, so the regional team set up **one AWS account to hold all 5 markets' data**.

## Task

Replace Matillion with a **cross-account AWS pipeline**: it runs in my team's AWS account, reads the transactional database, and writes each market's data into the regional account's S3.

My team lead chose the overall design, our team's standard pattern of writing output to S3 as CSV. I did all of the development and led the strategy discussions with the regional manager.

## Decisions

### One pipeline, one config entry per market

The regional team wanted each market extracted at **7 a.m. in that country's local time**. A separate schedule per market would mean changing several layers for every new market, including the schedules defined in Terraform.

Instead, I designed **one AWS Glue dispatcher that runs every hour**. It checks which markets' local time is between 7 and 8 a.m. and runs the extraction for them, pulling the previous full day in the market's local time. That's the same pattern the existing Indonesia extraction used.

Each market's config entry only sets its **country and timezone**. Adding a market means adding a config entry, not new code or infrastructure, and an hourly check costs almost nothing.

### A file format that survives messy text

The main thing to agree with the regional manager was the file format: which separator to use, and how to handle text values that contain double quotation marks. We settled on a **pipe (`|`) separator with every field quoted**, so pipes and quotation marks inside values are both captured safely.

```python
df.to_csv(path, sep="|", quoting=csv.QUOTE_ALL, encoding="utf-8")
# pandas' default doublequote=True escapes a quote inside a value as ""
```

### Safe re-runs and memory

- **Re-runs overwrite instead of appending.** Each extraction first removes the existing files in its S3 target (only that market's folder for that date), then writes fresh ones.
- **Chunked writes by default.** A few tables made the job run out of memory, so writing in chunks became the default for every table.

## Result

> **Data flowing again for all 5 markets into one regional warehouse, ending the 6-month gap.**

- The regional manager and regional data analysts used it for regional reports.
- **~15 tables per market**, about **500 MB to 1 GB a day** in total as gzipped CSV. The longest run, on the largest volume, took about **20 minutes**.
- Stable after launch.
- **No backfill.** The project was treated as a restart, so data starts from the go-live date. That was the regional manager's decision: the regional team hadn't been reading the reports during those 6 months, which is also why nobody noticed the missing data.

## What I'd do differently

- **Monitoring.** The regional extraction wasn't added to the team's Airflow monitoring, which covered the Indonesia pipelines, so a teammate checked it manually. I'd add it to the same alerting so a missing day is flagged automatically.
- **State instead of the clock.** A run that starts late can miss the 7–8 a.m. window and skip a day. I'd keep a **last-extracted date per market** and, each hour, extract any finished local day that isn't done yet, updating the date only after success. A late run would still catch its day, and after an outage it would catch up automatically.
