---
title: "Fixing the release workflow for a 12-person data team"
short: "Release workflow for a 12-person team"
company: "Philip Morris International"
order: 4
date: "2024-03"
before: "100+ stale branches"
after: "ticket-based"
resultLabel: "traceable branches, and releases no longer blocked by one failing feature"
status: "proposed & adopted"
role: "Data Engineer"
scope: "~12 people (SQL + data engineering)"
stack: ["Git", "Jira", "Atlassian"]
summary: "Ticket-based branches, delete-on-merge, and cherry-pick releases so QA-passed work ships on time."
diagram:
  caption: "Every branch traces back to a ticket, and only QA-passed work is picked into a release."
  lanes:
    - label: "Before"
      muted: true
      stages:
        - nodes:
            - { t: "Personal branch off dev", s: "named after people, never deleted" }
        - nodes:
            - { t: "QA", s: "dummy data, data types" }
        - nodes:
            - { t: "All-or-nothing release", s: "one failing feature blocks the rest" }
    - label: "Feature"
      stages:
        - nodes:
            - { t: "Jira ticket", s: "one piece of work" }
        - nodes:
            - { t: "Ticket branch", s: "created from the ticket" }
        - nodes:
            - { t: "QA", s: "dummy data, data types" }
        - nodes:
            - { t: "Cherry-pick release", s: "only features that passed QA", hi: true }
        - nodes:
            - { t: "Production", s: "lead approval, branch deleted on merge" }
    - label: "Hotfix"
      stages:
        - nodes:
            - { t: "Branch from production" }
        - nodes:
            - { t: "Revert or fix" }
        - nodes:
            - { t: "Review" }
        - nodes:
            - { t: "Production" }
---

## Context

The team had about **12 people**, split into a SQL team (transformation layer) and a data engineering team (ELT pipeline).

## Problem

- Branches were named after people rather than work, and were never cleaned up. There were **more than a hundred stale branches** when I joined.
- Releases were all-or-nothing. If one feature failed QA, everything that passed waited with it.

## Decision

- **Branches created from Jira tickets**, so every branch traces back to a piece of work.
- **Delete-on-merge**, so the branch list shows only work in progress.
- **Cherry-pick releases**, so features that passed QA ship even when others fail.
- A clear **hotfix path**: branch from production, revert or fix, and ship after review.

## Result

> A traceable, clean repo, and releases no longer blocked by a single failing feature.
