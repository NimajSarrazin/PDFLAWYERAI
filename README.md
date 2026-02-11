This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Supabase & PostgreSQL setup (required)

This app uses Supabase (PostgreSQL) with Prisma.

1. **Create a Supabase project**
   - Go to [Supabase](https://supabase.com) and sign up.
   - Create a new project and wait for the database to be ready.

2. **Get connection strings**
   - In Supabase: **Project Settings** → **Database**.
   - **Connection string** → **URI**: copy the URI (use the password you set for the project).
   - **Connection pooling** → **Transaction** (port 6543): use this for `DATABASE_URL`.
   - **Direct connection** (port 5432): use this for `DIRECT_URL`.

3. **Add `.env` in the project root**:
   ```env
   DATABASE_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true"
   DIRECT_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres"
   ```
   Or use the exact strings from the Supabase **Database** settings (Connection string → URI for direct, and Connection pooling for pooled).

   For Supabase client (Storage, Auth):
   ```env
   NEXT_PUBLIC_SUPABASE_URL="https://[PROJECT-REF].supabase.co"
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY="your-publishable-key"
   # or: NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"
   SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
   ```

   **Create the Storage bucket for PDF uploads:** In Supabase go to **Storage** → **New bucket** → name: `files` → turn **Public bucket** ON → Create. (Or run the Supabase migrations; one of them creates this bucket.)

   For PDF AI chat and RAG (Pinecone + Anthropic):
   ```env
   PINECONE_API_KEY="your-pinecone-api-key"
   PINECONE_INDEX="pdflawyerai"
   ANTHROPIC_API_KEY="sk-ant-..."
   ```
   Get Pinecone API key from [app.pinecone.io](https://app.pinecone.io). Create a Pinecone index with **integrated embeddings** (e.g. via [Pinecone CLI](https://docs.pinecone.io/guides/get-started/install-cli)):
   ```bash
   pc index create -n pdflawyerai -m cosine -c aws -r us-east-1 --model llama-text-embed-v2 --field_map text=content
   ```
   Use the same index name in `PINECONE_INDEX` (default is `pdflawyerai`).

4. **Create the database schema** (stop the dev server first):
   ```bash
   npm run db:generate
   npm run db:push
   ```
   RAG uses Pinecone for vector search (no pgvector required for embeddings). Then start the app again with `npm run dev`.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

**Kinde sign-in callback (production):** In your Vercel project, set these environment variables so sign-in redirects correctly to the dashboard:

- `KINDE_SITE_URL` = `https://pdflawyerai.vercel.app`
- `KINDE_POST_LOGOUT_REDIRECT_URL` = `https://pdflawyerai.vercel.app`
- `KINDE_POST_LOGIN_REDIRECT_URL` = `https://pdflawyerai.vercel.app/auth-callback?origin=dashboard`

Post-login must go to `/auth-callback?origin=dashboard` (not directly to `/dashboard`) so the app can sync the user to the database before loading the dashboard.

In the [Kinde dashboard](https://app.kinde.com), open your application → **Settings** → **Allowed callback URLs** and add `https://pdflawyerai.vercel.app/api/auth/kinde_callback`. Under **Allowed logout redirect URLs** add `https://pdflawyerai.vercel.app`. If your Kinde app has **Allowed redirect URLs**, add `https://pdflawyerai.vercel.app/auth-callback`. Then redeploy.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
