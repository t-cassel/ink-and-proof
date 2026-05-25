---
name: email-resend
description: Resend transactional email integration — templates, trigger points, and env var requirements
metadata:
  type: project
---

Resend + React Email added for transactional email. Three templates in `src/lib/email/templates/`.

**Trigger points:**
- **Welcome** — `src/app/auth/callback/route.ts`: fires when `email_confirmed_at` is within 30 s of now (fresh signup confirmation).
- **Proof created** — `src/app/api/proofs/create/route.ts`: fires after successful proof insert; non-blocking (`void`).
- **Password reset** — `src/app/api/auth/forgot-password/route.ts`: uses `supabase.auth.admin.generateLink()` to generate a one-time link, sends via Resend. Forgot-password page now calls this route instead of Supabase's `resetPasswordForEmail`.

**Env vars required (local + Vercel):**
- `RESEND_API_KEY` — from resend.com/api-keys
- `RESEND_FROM` — must use a domain verified in Resend (default: `tristan@inkandproof.com`)

**Why:** `admin.generateLink()` generates the recovery link without Supabase sending its own email, giving full control over the password reset template.
