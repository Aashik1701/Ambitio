# Ops Desk for Ambitio

One page with four working tools for a small business team. Built for the Ambitio AI Automation Intern application.

| Tool | You give it | You get |
| --- | --- | --- |
| Marketing | A short brand brief | 30 content ideas across proof, education, money, community and conversion, with CSV export |
| Sales | A leads CSV or Excel file | Leads ranked by stage, recency, budget and engagement, each with a draft follow-up. Nothing is sent. |
| HR | A job description and resumes (text or PDF) | Each resume scored with reasons, a decision, and unclear cases flagged for a human |
| Finance | A ledger CSV or Excel file | Totals, categories, monthly trend, outliers and duplicate entries |

## How it works
- Parsing, scoring, ranking and summaries run in the browser (see `lib/`). Uploaded files are not sent anywhere.
- Column mapping is auto-detected and can be changed, so files with different headers still work.
- Optional AI button on Marketing, Sales and Finance sends only text the user typed or Finance totals to Google Gemini. HR has no AI. Resumes, lead rows and ledger rows are never sent. Each AI button has a note saying so.
- Optional sign-in (Supabase) keeps saved runs per user. Without it, runs stay in the browser (guest mode).
- Light and dark themes, usable on a phone.

## Limits
- Scoring is keyword and synonym matching, not a language model. A human should review HR results.
- PDFs must contain text. Scanned images are flagged, not read.
- The free Gemini key allows about 20 AI calls per day. The tools work without it.

## Run locally
```
npm install
npm run dev
```

## Environment variables (all optional)
`GEMINI_API_KEY`, `GEMINI_MODEL` (default `gemini-flash-latest`), `SUPABASE_URL`, `SUPABASE_ANON_KEY`. See `.env.example`.

Deploys on any host that runs Next.js (Vercel, Netlify).
