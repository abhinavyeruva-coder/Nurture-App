# Nurture

A habit tracker where consistency grows a living thing. You pick one habit and one plant, then check in each day with two short answers. Showing up grows the plant. Reflecting deepens its color and roots. A fully grown plant moves to your greenhouse and makes room for the next one.

Live: https://nurture-app-eight.vercel.app

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # growth, patterns, greenhouse, backups, reminders, crisis check, AI endpoint (mocked)
npm run lint
npm run build    # typecheck + production build
npm run preview  # serve that build, with offline support
```

`/api` only runs on Vercel, so in local dev every reply is a built-in fallback line.

## Environment variables (set in Vercel, never in the code)

| Name | Needed? | What it does |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | Yes, for AI replies | Read only on the server, in `api/reflect.ts` |
| `REFLECT_MODEL` | No | Tries a different Claude model |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | No, but recommended | Shares rate limits across all server instances |

## How it's built

React, Vite, TypeScript, Tailwind and shadcn/ui, with one Vercel function that calls Claude. Everything a person writes is saved in their own browser (`localStorage`); there are no accounts. It installs to a phone's Home Screen and works offline, except for the AI replies.

Design rules, safety rules and a map of the code are in [CLAUDE.md](CLAUDE.md).
