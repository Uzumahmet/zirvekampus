# FOR AGENTS

Instructions for AI coding agents (Claude Code, Cursor, Gemini, etc.) working in this repository. Read this before touching any code.

Human-facing docs: `TANITIM.md` (pitch/overview), `proje.md` (deep technical reference). This file is commands and rules only — no vision, no marketing language.

---

## 1. Project Identity

- **Name:** ideora (package name: `ideora`, domain: `ideora.com.tr`)
- **What it is:** All-in-one social platform for university students — social feed + LinkedIn-style profiles + article publishing + forum + short video (Kampüs Spot) + student clubs & projects. Initially targeting Erciyes University.
- **Stack:** Next.js 14 (App Router) · TypeScript · Supabase (Postgres) · Firebase Auth · Cloudflare R2 (S3-compatible) · TipTap · Gemini API (`gemini-2.5-flash-lite`) · nsfwjs/TensorFlow.js (Server Dual Moderation) · Nodemailer · Tailwind CSS · Framer Motion · Lenis · HLS.js

## 2. Commands

```bash
npm install           # install dependencies
npm run dev            # start dev server (localhost:3000)
npm run build            # production build
npm run start              # run production build
npm run lint                 # ESLint
npm run type-check              # tsc --noEmit, run this after any non-trivial change
```

Node version: `22` (see `package.json` → `engines`).

No test runner is configured. If you add tests, use Vitest and add the script to `package.json` yourself — don't assume one exists.

## 3. Hard Rules — Do Not Violate

### Veritabanı İsimlendirme Kuralı (ZORUNLU)

- Yeni açılacak her Supabase tablosu ve kolonu **İngilizce, snake_case** olmalı.
  Türkçe tablo/kolon adı asla kullanılmaz.
- Tablo adları çoğul (`users`, `project_comments`), FK kolonları `<varlık>_id`,
  boolean kolonlar `is_`/`has_` önekli, enum alanlar Postgres ENUM tipiyle tanımlanır.
- Yeni tablo eklerken `src/types/database.types.ts` elle düzenlenmez;
  `npx supabase gen types typescript --project-id <id>` ile yeniden üretilir.
- Migration'lar `supabase/migrations/` altında numaralı dosyalar olarak tutulur,
  Dashboard'da elle "yapıştır-çalıştır" ile şema değişikliği yapılmaz.
- Yeni bir tablo/kolon eklerken bu dosyadaki (`FOR_AGENTS.md`) ve `proje.md`'deki
  ilgili bölüm aynı PR içinde güncellenir.

1. **Never call Supabase directly from a Client Component.** All database access goes through API routes (`src/app/api/**/route.ts`) or server-side code. If you're tempted to import `supabase/client.ts` and query a table from a `'use client'` file, stop — write an API route instead.
2. **Never skip Firebase token verification on a protected route.** Any route that reads/writes user-specific or privileged data must verify `Authorization: Bearer <idToken>` via `lib/firebase/admin.ts` (`verifyFirebaseToken`), then check `role` server-side (`admin`, `editor`, `yazar`, `kullanici`, `anonim`). Client-side route guards are not sufficient by themselves — this codebase does both, keep doing both.
3. **Never introduce `any`.** This is a TypeScript-strict codebase. If a type is missing (see §5 on `database.types.ts`), define it properly rather than casting to `any`.
4. **Never commit `.env.local` or print secret values.** `SUPABASE_SERVICE_ROLE_KEY`, `FIREBASE_PRIVATE_KEY`, `CLOUDFLARE_R2_SECRET_ACCESS_KEY`, `GEMINI_API_KEY`, `EMAIL_PASS` are server-only. Never move a `NEXT_PUBLIC_*`-less variable into client code.
5. **Never hardcode user-facing strings.** Pull UI text from `src/lib/i18n/dictionaries.ts` (TR/EN) and use the translation hook. Existing violations of this rule are not a license to add more.
6. **Sanitize any user-supplied HTML** (TipTap output, forum entries, etc.) through `lib/sanitize.ts` before storing or rendering.
7. **Rate-limit sensitive endpoints** (`auth/send-code`, `auth/send-reset-link`, `article/save`, `ai-summary`, `admin/email`, `user/update`, and any new endpoint of similar sensitivity) using `lib/rate-limit.ts`.
8. **Uploads go through Cloudflare R2 presigned URLs** (`lib/storage/r2.ts`). Never upload files directly through a server route without presigning.
9. **Don't touch `src/app/editor-demo/`** unless asked — it's intentionally gated to dev-only via `notFound()` in production.
10. **Read-only directories:** don't attempt to modify anything that isn't part of `src/`, `public/`, `dev-tools/`, `scripts/`, or root config files without being asked.

## 4. Page Routes (src/app/)

| Route | Description |
|---|---|
| `/` | Ana sosyal akış (feed) — gönderiler, beğeni, yorum, repost, video kartları |
| `/(auth)/` | Giriş, kayıt, şifre sıfırlama |
| `/[username]/` | Kullanıcı/yazar profili — deneyim, eğitim, sertifika, beceri |
| `/admin-paneli/` | Admin yönetim paneli (rol: `admin`) |
| `/editor-paneli/` | Editör onay paneli (rol: `editor`) |
| `/yazar-paneli/` | Makale yazma, taslak yönetimi (rol: `yazar`) |
| `/editor-demo/` | ⚠️ Dev-only — production'da `notFound()` döner |
| `/makale/[slug]/` | Makale okuma (ISR) |
| `/forum/` | Forum başlık listesi |
| `/forum/[topic-slug]/` | Forum başlık + entry listesi |
| `/forum/yeni/` | Yeni forum başlığı oluşturma |
| `/projeler/` | Proje listesi |
| `/gonderi/[id]/` | Gönderi detay sayfası |
| `/kulupler/` | Kulüp listesi |
| `/kulup/[slug]/` | Kulüp detay — üyeler, etkinlikler, projeler, alım |
| `/kesfet/` | Filtrelenmiş içerik keşfet |
| `/yazarlar/` | Yazar listesi |
| `/koleksiyon/[id]/` | Koleksiyon detay |
| `/bildirimler/` | Bildirim merkezi |
| `/ayarlar/` | Profil & hesap ayarları |
| `/ayarlar/hesaplar/` | Hesap bağlama (Google + email) |
| `/basvuru/` | Yazarlık başvurusu formu |
| `/onboarding/` | Zorunlu yazar kurulum akışı |
| `/cv/` | CV sayfası |
| `/hakkimizda/`, `/iletisim/`, `/sss/` | Statik sayfalar |
| `/gizlilik-ve-kvkk/`, `/sozlesmeler/` | Hukuki sayfalar |
| `/nasil-uye-olunur/`, `/zirve-kampus-nedir/` | Tanıtım sayfaları |

## 5. API Routes (src/app/api/)

### Auth (`/api/auth/`)
| Route | Description |
|---|---|
| `me` | Oturum kullanıcısı profili (GET) |
| `register` | Yeni kayıt (POST) |
| `register-check` | Username/email müsaitlik (GET) |
| `send-code` | E-posta doğrulama kodu gönder (**rate-limited**) |
| `verify-code` | Kodu doğrula |
| `send-reset-link` | Şifre sıfırlama linki (**rate-limited**) |
| `reset-password-token` | Token ile şifre sıfırlama |
| `link` | Hesap bağlama (Google ↔ email) |
| `resolve` | Username → UID çözümleme |
| `switch` | Hesap geçişi |

### User (`/api/user/`)
`update`, `notifications`, `saved`, `clubs`, `posts`, `onboarding`, `connections`, `suggestions`, `topics`, `repost`, `report`

### Content
| Endpoint | Description |
|---|---|
| `article` + `article/save` | Makale CRUD + kaydetme |
| `articles` | Makale liste/filtreleme |
| `forum` | Forum başlık & entry CRUD |
| `post` + `post/save` | Gönderi CRUD + kaydetme |
| `projects` + `projects/[id]` + `projects/like` | Proje CRUD + beğeni |
| `video` + `video/[id]` + `video/presign` | Video CRUD + R2 presign |
| `upload` | Görsel yükleme |
| `collection` | Koleksiyon yönetimi |
| `topics` | Konu listesi |
| `author` | Yazar profil |
| `search` | OmniSearch (Supabase full-text) |
| `users/kesfet` + `users/search` | Kullanıcı keşfet ve ara |
| `clubs` + `clubs/[slug]` | Kulüp CRUD |
| `ai-summary` | Gemini 2.5 Flash günlük özet (**rate-limited**) |
| `init-home` | Anasayfa ilk yükleme verisi |

### Admin (`/api/admin/`)
`applications`, `email`, `reports`, `stats`, `users`

## 6. Key Components

| Path | Key Files |
|---|---|
| `components/layout/` | `navbar.tsx`, `navbar-wrapper.tsx`, `footer.tsx`, `sidebar-forum.tsx`, `lenis-provider.tsx` |
| `components/shared/` | `post-create-form.tsx`, `post-detail-modal.tsx`, `global-create-modals.tsx`, `omni-search.tsx`, `ai-summary-card.tsx`, `mention-textarea.tsx`, `koleksiyona-ekle-butonu.tsx`, `follow-suggestions.tsx`, `report-modal.tsx`, `repost-modal.tsx`, `post-options-menu.tsx`, `author-required-modal.tsx`, `about-account-modal.tsx`, `media-protection.tsx` |
| `components/article/` | `article-card.tsx`, `editor-tiptap.tsx`, `reading-progress-bar.tsx`, `topic-chips.tsx`, `makale-kaydet-butonu.tsx` |
| `components/editor/` | `RichTextEditor` + `RibbonToolbar` + özel node'lar (Mermaid, CodeCanvas, Image, PageBreak) |
| `components/forum/` | `entry-form.tsx`, `entry-list.tsx`, `forum-kaydet-butonu.tsx` |
| `components/video/` | `hls-player.tsx`, `feed-video.tsx`, `main-feed-video-card.tsx`, `video-comments-modal.tsx` |
| `components/author/` | `yazar-kart.tsx` |
| `components/auth/` | `google-set-password-modal.tsx` |

## 7. lib/ — Key Libraries

| File/Dir | Description |
|---|---|
| `firebase/clientApp.ts` | Firebase Auth client |
| `firebase/admin.ts` | Token doğrulama (`verifyFirebaseToken`) |
| `supabase/client.ts` | Anon key — client-side (dikkatli kullan) |
| `supabase/server.ts` | Service role key — **sadece server** |
| `storage/r2.ts` | Cloudflare R2 S3 istemcisi + presign |
| `moderation/nsfw-checker.ts` | CDN'den dinamik TF.js/nsfwjs yükleme |
| `mail.ts` | Nodemailer (Gmail SMTP) |
| `sanitize.ts` | DOMPurify tabanlı HTML temizleme |
| `rate-limit.ts` | In-memory rate limiter |
| `i18n/` | `LanguageContext.tsx` + `dictionaries.ts` (TR/EN) |
| `utils.ts` | `cn()`, `slugify()`, yardımcılar |
| `upload-helper.ts` | Görsel yükleme yardımcısı |
| `video-feed-manager.ts` | Video feed yönetimi |
| `video-thumbnail.ts` | Thumbnail üretimi |

## 8. Before You Start Any Task

1. Run `npm run type-check` to confirm the baseline is clean before you start — if it's already broken, don't assume your change caused it.
2. Grep for existing patterns before inventing a new one. This codebase is consistent about API route shape, error responses, and Supabase query style — match it.
3. Check `proje.md` §3 for the verified real table list before writing any Supabase query — don't trust `database.types.ts` blindly (it was manually written, not CLI-generated).

## 9. Known Codebase Gaps — Don't Assume These Are Fixed

- **`src/types/database.types.ts` was manually completed (not CLI-generated).** All tables used in `src/app/api/` are now typed, but the column lists were inferred from actual `.select()`/`.insert()`/`.update()` usage — so a table may be missing a column that exists in the database but is never referenced in code. Treat as "good enough for type-checking," not as source of truth for the full schema.
- **There is no dedicated `bildirimler` (notifications) table.** `/api/user/notifications` computes notifications on the fly from multiple tables (`user_follows`, `user_likes`, `project_likes`, `post_likes`, etc.). Don't write code assuming a notifications table exists.
- **No automated tests exist.** Don't claim something is "tested" — it's been manually checked at best.
- **Empty states are common** — a screen showing "0 posts" or "no notifications" is a seed-data issue, not necessarily a bug.

## 10. When You Finish a Task

- Run `npm run type-check` and `npm run lint` again.
- State plainly which files you changed and why — one or two sentences per file, not a wall of text.
- If you touched an API route, state whether you added/kept the server-side auth check. This is the one thing that must never silently regress.
- If you're not sure whether a change is safe (e.g. touches auth, payments-equivalent flows, or role logic), say so explicitly instead of proceeding confidently.

## 11. Scope Discipline

- Do exactly what was asked. If you notice an unrelated issue while working, mention it at the end of your response — don't fix it inline unless asked.
- Don't refactor working code "while you're in there." Bundle-of-changes diffs are harder to review and harder to revert.
- If a task is ambiguous, state your assumption in one line and proceed — don't block on a clarifying question unless the ambiguity would send you in a materially wrong direction.

## 12. AI & LLM Readability Architecture (for Web Crawlers & LLMs)

ideora is fully optimized for AI models, autonomous agents, and web crawlers (ChatGPT, Claude, Gemini, Perplexity, etc.) to read every contract, article, project update, time capsule post, forum thread, post description, and user profile word-for-word.

Key Endpoints & AI Features:
- **`https://ideora.com.tr/sozlesmeler`**: Root Server Component hub serving full word-for-word legal terms (Kullanıcı Sözleşmesi, Gizlilik Politikası, KVKK Aydınlatma Metni).
- **`https://ideora.com.tr/llms.txt` & `/.well-known/llms.txt`**: Standard [llms.txt](https://llmstxt.org/) Markdown index.
- **`https://ideora.com.tr/llms-full.txt`**: Dynamic plain text endpoint serving the complete, unformatted, word-for-word text of all contracts, SSS Q&As, platform guidelines, and articles for LLM parsing.
- **`https://ideora.com.tr/foragents` & `/api/foragents`**: AI documentation hub and JSON API route map for AI agents.
- **`https://ideora.com.tr/sss`**: FAQ page with all answers present in `<article>` DOM nodes (even when visually collapsed) and JSON-LD `FAQPage` schema.
- **Server Components & JSON-LD**: All dynamic detail pages (`/projeler/[id]`, `/gonderi/[id]`, `/[username]`, `/makale/[slug]`, `/forum/[topic-slug]`, `/kulup/[slug]`) include initial server-rendered HTML fallback text and rich JSON-LD Schema.org metadata (`SoftwareApplication`, `SocialMediaPosting`, `ProfilePage`/`Person`, `Article`, `DiscussionForumPosting`, `Organization`).

## 13. Agent Logging & Local Audit Trail System (YEREL DENETİM SİSTEMİ)

Tüm AI agent'lar (Claude Code, Cursor, Gemini, Antigravity vb.) bu depoda yaptıkları her türlü değişiklik, hata düzeltmesi veya yeni özellik eklentisi sonrasında **ZORUNLU** olarak yerel denetim günlüğü tutmalıdır.

- **Dizin:** `_agent_logs/` (Bu dizin `.gitignore` içinde tanımlıdır; **asla Git'e veya canlı sunucuya gönderilmez**, sadece yerel cihazda saklanır).
- **Dosya Adı Formatı:** `_agent_logs/YYYY-MM-DD_HH-mm-ss_islem_adi.md` (Örn: `_agent_logs/2026-08-14_20-35-00_kulupler_feature.md`).
- **Rapor İçeriği:**
  1. İşlemin kısa özeti ve amacı.
  2. Değiştirilen, eklenen veya silinen dosyaların tam listesi.
  3. Uygulanan testler ve derleme doğrulama sonucu (`npm run type-check` ve `npm run build`).
  4. Dokunulmayan/korunan mevcut yapılar.