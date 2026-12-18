# KAVESO — Global Business Network

A responsive first-stage frontend for a global B2B discovery and trade platform.

## Implemented
- Responsive landing page and demonstration business directory
- Global language selector (language selection and RTL direction support; full translation catalog is still pending)
- Supabase email/password sign-up, sign-in and sign-out client
- Database schema for user profiles, companies, products and trade inquiries
- Row Level Security (RLS) policies for ownership and private user records

## Important status
The frontend and database integration scaffold are committed, but live authentication and database operations remain inactive until a Supabase project is created, the SQL schema is run, and the two public client environment variables are configured in Vercel. The current directory still contains demonstration listings. Do not add a Supabase service-role key to the browser or Vercel public environment variables.

## Supabase setup
1. Create a project at https://supabase.com/dashboard.
2. Open **SQL Editor** in that project and run the complete file `supabase/schema.sql`.
3. Open **Project Settings → API** (or the API keys section) and copy the Project URL and the publishable/anon public key.
4. In Vercel, open the KAVESO project → **Settings → Environment Variables**.
5. Add:
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase publishable/anon public key
6. Apply the variables to Production (and Preview if desired), save, then redeploy the latest deployment.
7. In Supabase **Authentication → URL Configuration**, set the Site URL to the deployed KAVESO domain and add the Vercel domain (and later the Pi domain) to Redirect URLs.

## Local development
```bash
npm install
npm run dev
``

## Production build
```bash
npm run build
``

Vercel is configured through `vercel.json` to build with `npm run build` and publish the `dist` directory.

## Database tables
- `profiles`: user profile and account type
- `companies`: company pages, ownership and verification status
- `products`: company products and service catalog entries
- `trade_inquiries`: buyer/supplier inquiry messages

The schema enables RLS. Company and product records are publicly readable for discovery; writes are restricted to authenticated owners. Inquiries are private to their sender by default. Admin verification and recipient-side inquiry workflows require a later trusted server/admin role.
