# Booking backend (Supabase)

Every booking request from the website is saved in a Supabase database, and the hotel gets an email alert. Guests still send the request on WhatsApp as before; this is a safety net so no request is lost.

```
Website (Vercel / Hostinger / any host)
   │  POST booking  (publishable key, safe to be public)
   ▼
Supabase Edge Function  create-booking
   │  checks the data, recalculates the price, blocks spam
   ├─► bookings table (Postgres, locked: only the function can write)
   └─► email alert via Resend  →  NOTIFY_EMAIL
```

The server code runs **inside Supabase**, not on Vercel, so moving the website to Hostinger later needs no changes. Just rebuild with the same two settings.

| What | Where |
|---|---|
| Table | `supabase/migrations/20261125000000_bookings.sql` |
| Server function | `supabase/functions/create-booking/index.ts` |
| Validation + pricing (tested) | `supabase/functions/_shared/booking.ts`, `booking.test.ts` |
| **Room prices + deposit %** | `supabase/functions/_shared/rates.json` (used by both the website and the server) |
| Website side | `src/site/bookingApi.js` |

---

## One-time setup (about 20 minutes)

### 1. Create the Supabase project
1. Sign up at **supabase.com** → **New project**.
2. Name: `hunza-orchard-heights`. Region: **Mumbai (ap-south-1)** or Singapore, whichever is closest to Pakistan. Choose a strong database password and save it.
3. Copy the **Project ref** (the `abcdefgh` in `https://abcdefgh.supabase.co`).

### 2. Connect this folder to it
Run these in the project folder. The first one opens your browser to log in.
```
npx supabase login
npx supabase link --project-ref YOUR-PROJECT-REF
```

### 3. Create the bookings table
```
npm run db:push
```

### 4. Set up email alerts (Resend, free: 3,000 emails/month)
1. Sign up at **resend.com** using **alimujtabagb04@gmail.com**. Until you verify a domain, Resend can only send to the email you signed up with, so use the alert address.
2. **API Keys → Create API key** (permission: *Sending access*). Copy it (`re_...`).
3. Save it in Supabase:
```
npx supabase secrets set RESEND_API_KEY=re_xxxxxxxx NOTIFY_EMAIL=alimujtabagb04@gmail.com
```
Several people can get the alerts: `NOTIFY_EMAIL=a@gmail.com,b@gmail.com` (only after the domain step below).

### 5. Deploy the server function
```
npm run api:deploy
```

### 6. Connect the website
Get the two values from Supabase → **Project Settings → API Keys**: the **Project URL** and the **Publishable key** (`sb_publishable_...`).

**Vercel (now):** Project → Settings → Environment Variables → add
- `VITE_SUPABASE_URL` = `https://YOUR-PROJECT-REF.supabase.co`
- `VITE_SUPABASE_PUBLISHABLE_KEY` = `sb_publishable_...`

Then **Redeploy**.

**Hostinger or any other host (later):** copy `.env.example` to `.env.production`, fill in the two values, run `npm run build`, and upload the contents of `dist/`.

**Local testing:** the same values in `.env.local`, then `npm run dev`.

### 7. Test it
Make a booking on the live site. You should see:
- the green "Your request is saved and our team has been notified" message on the confirmation screen,
- an email titled **New booking HOH-… · Room · Date**,
- a new row in Supabase → **Table Editor → bookings**.

---

## Day-to-day use
- New requests arrive by email. Click **Reply on WhatsApp** in the email to contact the guest.
- In **Table Editor → bookings**, change `status` as things progress: `new` → `confirmed` → `deposit_paid` (or `cancelled` / `declined`), and use `staff_notes` for anything else.
- Give staff access with Supabase → **Organization → Team → Invite**.

## When you have your domain
1. Verify it in Resend (**Domains → Add**, then add the DNS records it shows at your domain provider).
2. Send alerts from your own address, and lock the API to your site:
```
npx supabase secrets set EMAIL_FROM="Hunza Orchard Heights <bookings@yourdomain.com>" ALLOWED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com
npm run api:deploy
```

## Changing prices or the deposit
Edit `supabase/functions/_shared/rates.json`, then do **both**:
1. `npm run api:deploy` (server prices)
2. redeploy or rebuild the website (displayed prices)

## Checks
- `npm run api:test`: tests validation and pricing (no database needed).
- Logs: Supabase → **Edge Functions → create-booking → Logs**.

## Protection already built in
- The table is locked (Row Level Security on, no public access). Browsers can't read or change bookings.
- Prices are recalculated on the server, so a visitor can't change what's stored.
- Every field is checked and length-limited, and dates must be in the future.
- A hidden spam-trap field catches bots, and each phone number is limited to 3 requests per 10 minutes.
- If the server is down or not set up, the site still works through WhatsApp.
