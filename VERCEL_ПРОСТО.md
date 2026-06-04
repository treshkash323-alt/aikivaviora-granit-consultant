# AIKIVAVIORA — деплой Гранита

## GitHub

Новый репозиторий, например: **`aikivaviora-granit-chat`** (пустой, без README).

```powershell
cd C:\Users\kash-\Python_kash\Cursor\Projects\aikivaviora-granit-consultant
git init
git add .
git commit -m "AIKIVAVIORA: Гранит и Память — чат"
git branch -M main
git remote add origin https://github.com/ВАШ_ЛОГИН/aikivaviora-granit-chat.git
git push -u origin main
```

## Vercel

Import этого репо → Deploy → Environment:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

→ Redeploy.

## Supabase (новый проект)

1. [supabase.com](https://supabase.com) → **New project** (не Bolt).
2. Edge Function **chat** — `supabase/functions/chat/index.ts`.
3. Secrets: `DEEPSEEK_API_KEY`, `PRODUCT_KB` (`src/data/01_kb_product.txt`).
4. API keys → в Vercel.

## Bolt

Старый Bolt-реплика / `granit-i-pamyat-consultant` на GitHub — отдельно, можно не трогать.
