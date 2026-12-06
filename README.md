# Ops Desk for Ambitio

Dashboard with four tabs: marketing content ideas, sales lead follow-up, HR resume screening, finance spreadsheet summary.

- Logic (scoring, ranking, outliers, duplicates) runs in the browser, see `lib/`.
- Sample data is synthetic.
- Optional AI polish: set `GEMINI_API_KEY` (Vercel env var). Server route `app/api/ai/route.js`. Without it the app uses rules and says so in the UI.

```
npm install
npm run dev
```
Deploy: import the repo on vercel.com/new. No config needed.
