# RAVS — Rainy AI Video Studio

**RAVS** is a production-oriented, Mongolian-first AI creative studio powered by the Higgsfield API.

## Included

- Next.js 16 App Router + TypeScript
- Premium responsive Mongolian Studio UI
- PostgreSQL + Prisma user, wallet, generation and payment data
- Server-side session cookies + scrypt password hashing
- Higgsfield async submit / status / cancel lifecycle
- Higgsfield signed uploads for image/video references
- Kling 3, Seedance 2.5, Wan 3 Prime, Motion Control, Cinema Studio, Genjutsu, Marketing Studio, Soul 2 and Ideogram registry
- Credit reservation + automatic refund on failed/NSFW/canceled generation
- **Wire.mn PaymentIntent → hosted checkout → signed webhook → wallet credit**
- Wire server-side payment status fallback and exact MNT amount/currency verification
- Admin operational stats
- Railway Docker deployment, healthcheck and pre-deploy migrations
- GitHub Actions security/type/schema/build/Docker verification

## No-extra-API-cost storyboard drafting (October 2026)

The existing `/director` page now defaults to **Үнэгүй template (0 API calls)** for any signed-in user. It uses deterministic local templates with exactly 6–120 seconds of scenes, and makes **no** LLM, ElevenLabs, or Higgsfield calls. The user can edit shot prompts, narration, and subtitles in the existing page, export planned SRT, and hand approved text to the existing Video/Voice workflows.

This is **not** AI-authored dialogue or rendered media: the template deliberately leaves narration and captions empty until the user writes them. The storyboard is a draft; actual speech/video generation uses the existing separate quote/approval/credit path. External GPT/Claude/Gemini Director remains gated behind the existing admin beta flags and configured provider keys. The local template is rate-limited to 30 requests/hour/account, and no new public menu or provider subscription is added.

Tests: `node --test tests/local-director.test.mjs tests/director-timeline.test.mjs` on CI Node 22; full suite: `npm test`.

## Local development

```bash
cp .env.example .env.local
npm install
npx prisma migrate deploy
npm run dev
```

## Required production variables

```env
APP_URL=https://your-domain
DATABASE_URL=...
SESSION_SECRET=<32+ random chars>
HF_CREDENTIALS=KEY_ID:KEY_SECRET
# Provision an existing verified owner with scripts/grant-admin.mjs

WIRE_MN_API_URL=https://api.wire.mn/v1
WIRE_MN_API_KEY=sk_live_...
WIRE_MN_WEBHOOK_SECRET=whsec_...
# Live: active Wire operator IDs, or empty to let Wire use connected operators.
WIRE_MN_ALLOWED_OPERATORS=
WIRE_MN_WEBHOOK_ALLOWED_IPS=65.109.117.186
```

Wire webhook URL:

```
https://YOUR_DOMAIN/api/billing/wire/webhook
```

Wire signs webhooks using `WirePayment-Signature: t=<unix>,v1=<hex>`. RAVS verifies HMAC-SHA256 over `t + "." + rawBody` and rejects deliveries older/newer than 5 minutes. Only a verified successful PaymentIntent with the exact expected MNT amount can add credit. The hosted checkout redirect alone never marks a payment paid.

For test mode use a test API key and:

```env
WIRE_MN_ALLOWED_OPERATORS=sandbox
```

For a live key, do **not** leave `sandbox` in the operator list. Use the exact active Wire operator ID or leave the variable empty.

## Railway

1. **New Project → Deploy from GitHub** → `ssboroo/rainyaivideostudio`.
2. Add **PostgreSQL** in the same Railway project.
3. Set `DATABASE_URL=${{Postgres.DATABASE_URL}}`.
4. Add the required variables above.
5. Railway uses the root `Dockerfile` and `railway.json`.
6. Pre-deploy runs `npx prisma migrate deploy`.
7. Health check is `/api/health`.
8. Generate the public domain, set the exact HTTPS URL as `APP_URL`, then redeploy.
9. In Wire.mn dashboard configure the webhook URL above and copy the endpoint signing secret to `WIRE_MN_WEBHOOK_SECRET`.

## Security

- Never expose `HF_CREDENTIALS`, `WIRE_MN_API_KEY`, `WIRE_MN_WEBHOOK_SECRET` or `SESSION_SECRET` in the browser.
- Higgsfield file upload uses server-created signed upload URLs.
- Wire credit granting is idempotent and verified server-side.
- Production cookies are HttpOnly, Secure and SameSite=Lax.

## Notes

RAVS is an independent product and is not an official Higgsfield product.

## Монгол холболтын заавар

[Higgsfield API холбох, Railway variables, админ эрх, тест болон хязгаарлалтууд](docs/HIGGSFIELD_SETUP_MN.md). Public registration always creates USER; ADMIN_EMAILS no longer elevates signups.

## Generation safeguards

The web Studio and MCP share the same generation service. Web requests require an idempotency key and an approved maximum credit cost. An ambiguous provider submission keeps its reservation and must be reconciled by an administrator; retrying the same request does not submit or charge again. Cancellation acknowledgement alone does not refund credits: the provider must report a terminal failure, moderation, or cancellation status. Only completed generations expose media, and provider internals stay server-side.

`WELCOME_CREDITS` defaults to `0`. Enable a funded signup promotion explicitly. Set `EMAIL_VERIFICATION_REQUIRED=true`, `RESEND_API_KEY`, `EMAIL_FROM` and an HTTPS `EMAIL_PUBLIC_URL` to require verified email ownership. Invalid or negative welcome-credit values grant no trial credits. Existing wallets are unaffected.

Password resets consume the reset token and update the password atomically, invalidate previous browser sessions, and revoke the user's previous MCP access/refresh grants and unused authorization codes. Email verification updates are atomic with token consumption as well.

The production container supervises both the web process and movie worker. An unexpected exit of either shuts down the sibling and exits unsuccessfully so the platform can restart the entire service. Keep movie-generation feature flags disabled until their provider and final-media paths have been validated.

Before paid launch, configure Wire credentials and the signed webhook, then verify one paid checkout and one failed-generation refund end to end. Configuration presence alone is not proof of provider availability.

### December 2026 provider update

The existing Higgsfield model catalog now includes Happy Wan (text/image), MiniMax H3 Highspeed (text/image), MAGI-2, Kling 4.0 and Kling 4.0 Flash. Documented endpoint schemas and list-rate credit quotes use the existing generation, status and refund flow. Model access still depends on the connected API account.

ElevenLabs Audio Studio is available to admins at `/audio`. Set `ELEVENLABS_API_KEY` and `ELEVENLABS_AUDIO_ENABLED=true` in Railway server variables, then redeploy. It supports available account voices, Eleven v4/v4 Turbo/v3, Multilingual/Flash, SFX v3 and Music v2.5/v2, with playback and MP3 download. This opt-in admin-only feature charges the ElevenLabs provider balance directly; it does not charge RAVS customer credits or automatically merge audio into video. Do not enable it on a shared account until the provider budget and access limits are set. Keys must never be committed.
