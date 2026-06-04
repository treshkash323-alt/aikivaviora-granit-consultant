# AIKIVAVIORA · Гранит и Память

Реплика чат-консультанта для линейки **AIKIVAVIORA** (отдельно от Bolt и от `granit-i-pamyat-consultant` в Cursor).

## Свои ключи (не от Bolt)

| Где | Что |
|-----|-----|
| **Новый проект Supabase** | свой URL + anon key |
| **Supabase Secrets** | `DEEPSEEK_API_KEY` (новый или тот же аккаунт — отдельно в проекте), `PRODUCT_KB` |
| **Vercel** | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` |

Старый Bolt / `xxviohxksgnmyhfrbtk` — не использовать для этой ветки.

## Локально

```powershell
npm install
npm run dev
```

`.env` из `.env.example`.

## GitHub + Vercel

См. `VERCEL_ПРОСТО.md`. Репозиторий, например: `aikivaviora-granit-chat`.
