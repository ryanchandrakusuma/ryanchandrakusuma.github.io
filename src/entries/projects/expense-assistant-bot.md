---
title: "Expense and life-admin assistant"
summary: "A Discord bot that turns payment-receipt emails into a live spending dashboard, with a Claude agent I can ask in plain words. Built with Claude Code."
type: "personal"
date: "2026"
status: "live"
order: -1
stack: ["Python", "Gmail API", "Google Sheets API", "Claude API", "discord.py", "Docker", "pytest"]
diagram:
  caption: "One bot, two paths: a scheduled pipeline that keeps the expense data current, and a Claude agent that reads and acts on it when I ask."
  lanes:
    - label: "Receipt pipeline · runs every morning and at startup"
      stages:
        - label: "Source"
          nodes:
            - { t: "Gmail", s: "payment receipt emails, read-only API access" }
        - label: "Parse"
          note: "dedicated parsers for the main senders, a fallback for the rest"
          nodes:
            - { t: "Receipt parsers", s: "amount, merchant, date, category" }
        - label: "Load"
          nodes:
            - { t: "Google Sheets", s: "Expenses tab, one row per receipt, keyed by email ID", hi: true }
        - label: "Serve"
          nodes:
            - { t: "Dashboard tab", s: "totals, categories, top shops, monthly history" }
            - { t: "Discord DM", s: "daily log + monthly summary" }
    - label: "Assistant · when I message it"
      stages:
        - label: "Ask"
          nodes:
            - { t: "Discord message", s: "plain words, no commands" }
        - label: "Decide"
          nodes:
            - { t: "Claude agent", s: "picks a tool; asks before anything destructive", hi: true }
        - label: "Act"
          nodes:
            - { t: "Sheet tools", s: "search, sum, rebuild a date range" }
            - { t: "Life admin", s: "to-do lists, diary, reminders, calendar" }
            - { t: "Mac alarm", s: "rings the Mac through a local helper" }
  band: "Runs in Docker on my Mac · tested without touching real accounts · every change is logged to an Activity tab"
---

## Context

My payments are spread across e-wallets, a bank app, ride-hailing and app stores, and every one of them sends its receipt by email. Tracking spending meant copying amounts out of my inbox into a spreadsheet by hand, so I usually didn't, and I had no clear picture of where the month's money went.

I wanted the same thing I build at work: a pipeline that loads the data on a schedule, checks it, and puts it in front of the person who needs it, with no manual steps. Then, because the data was finally in one place, I wanted to ask questions about it in plain words instead of writing formulas.

## What it does

- **Logs every receipt automatically.** Each morning it reads the previous day's receipt emails, parses them, and appends them to a Google Sheet. A live **Dashboard** tab shows the month's total, spending by category, top shops and the monthly history.
- **Answers questions.** "How much did I spend on rides last week?" goes to a Claude agent that searches the sheet and adds it up.
- **Fixes its own data on request.** If a parser changes, it can reload just a date range from Gmail. It previews what it will replace and waits for a yes before touching the sheet.
- **Handles life admin.** Work and personal to-do lists, a diary, reminders, and Google Calendar, all in the same sheet and chat.

## How it works

- **Ingestion:** the Gmail API with read-only access. The main senders get dedicated parsers, every other receipt falls back to a generic amount parser, and category rules map merchants to categories.
- **Idempotent loads:** each row is keyed by the email's ID, so re-running a day or rebuilding a range never creates duplicates. A range rebuild writes the new rows first and only then deletes the old ones, so a failure halfway never leaves a gap.
- **Agent:** Claude (via the Anthropic API) with a fixed set of tools. Anything that erases data needs an explicit confirmation in the chat.
- **Observability:** daily logs, an error DM that says what failed and what to do, and an **Activity** tab listing everything the bot changed or sent on its own.
- **Running it:** Docker on my Mac, with secrets kept outside the image. The container can't ring the Mac itself, so a small helper runs on the Mac, listens only locally, and requires a token.

## How I built it

I built it with **Claude Code**: I set the requirements and the design, reviewed every change, and kept an automated test suite that runs without ever touching the real Gmail, Sheets or Discord accounts. The code stays private because it is wired to my own accounts; I'm happy to walk through it in an interview.
