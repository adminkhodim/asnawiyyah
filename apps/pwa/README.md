# @asnawiyyah/pwa — Aplikasi Mobile Web (PWA)

Kerangka Next.js 16 (App Router) + Tailwind CSS v4 untuk **Fase 3** migrasi dari `app/index.html` ke subdomain **`https://app.asnawiyyah.or.id`**.

Setelah `apps/pwa` stabil dan seluruh modul terhubung ke `packages/`, **Fase 4** akan membangun aplikasi native Android & iOS (React Native + Expo) di `apps/mobile`.

## Script Lokal

```bash
npm run dev     # http://localhost:3002
npm run build
```

## Environment Variables (`.env.local`)

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
