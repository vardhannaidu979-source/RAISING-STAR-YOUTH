# Deploy Raising Star Youth to Vercel

Use the folder containing package.json. If you downloaded the ZIP, extract it first. The site needs the Next.js runtime for POST /api. Leave the output directory at its default.

## 1. Check the services

If your local site already reads live data and saves admin changes, reuse those services and skip to step 2. The ZIP excludes your private .env.local file.

- **Firebase** — In [Firebase Console](https://console.firebase.google.com/), register a web app and enable Authentication → Sign-in method → Email/Password. Create each trusted account under Users before adding its email to ADMIN_EMAILS. Use the same Firebase project for all six web settings. Remove an address from ADMIN_EMAILS and redeploy to revoke approval.
- **Supabase** — For a fresh [Supabase project](https://supabase.com/dashboard), open SQL Editor, paste the full contents of schema.sql and run once. This creates the tables, supporters view, three templates and public festival bucket. On an existing database, check that content.sort_order and the festival bucket exist. Do not rerun the entire script. If the service role lacks table permissions, review the last two GRANT statements separately.
- Firebase handles login. Leave the legacy Supabase admins table empty for this setup. Only upload images intended for public viewing.

## 2. Configure Vercel

Use Node.js 24 and PowerShell in the project folder. No Git repository is required for the [Vercel CLI](https://vercel.com/docs/cli/deploy) route.

```powershell
npx.cmd vercel@latest login
npx.cmd vercel@latest link
```

Select your team, create or link the project and use ./ as the root. In the Vercel dashboard open that project's Settings → Environment Variables. Add the following values for **Production** using your original .env.local or the sources below. Enter each value without surrounding quotes. Use separate test services for previews.

| Variable | Where to get the value |
| --- | --- |
| NEXT_PUBLIC_FIREBASE_API_KEY | Firebase web config apiKey |
| NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN | authDomain, usually project-id.firebaseapp.com |
| NEXT_PUBLIC_FIREBASE_PROJECT_ID | projectId |
| NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET | storageBucket |
| NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID | messagingSenderId |
| NEXT_PUBLIC_FIREBASE_APP_ID | appId |
| ADMIN_EMAILS | Comma-separated Firebase admin email addresses |
| NEXT_PUBLIC_SUPABASE_URL | Supabase project URL without a trailing slash |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Supabase publishable key |
| SUPABASE_SERVICE_ROLE_KEY | Supabase API Keys → legacy service_role JWT |

Keep SUPABASE_SERVICE_ROLE_KEY and ADMIN_EMAILS server-only. Never put either value in a NEXT_PUBLIC_ variable. Keep .env.local out of Git and shared files. [Environment changes](https://vercel.com/docs/environment-variables) require a new deployment.

## 3. Publish

From the linked folder run the following command and copy the production URL.

```powershell
npx.cmd vercel@latest deploy --prod
```

**GitHub alternative** — Instead of the CLI, publish the extracted source to a private repository, including package-lock.json. [Import it into Vercel](https://vercel.com/new), choose [Next.js](https://vercel.com/docs/frameworks/full-stack/nextjs), add the variables above before clicking Deploy, and keep the default install, build and output settings. The build script runs next build --webpack.

## 4. Verify the live site

1. In Firebase Authentication → Settings → Authorized domains, add your production hostname without https:// or a path. Repeat for any custom domain. Keep the original Firebase authDomain setting.
2. Open the HTTPS URL in a private window. If examples appear, check both public Supabase variables and redeploy.
3. Visit /#admin, sign in and test password reset. A 403 usually means the signed-in email is missing from ADMIN_EMAILS. A 401 calls for a fresh login and a check of the Firebase project settings.
4. Save a temporary gallery image, reload the public gallery and delete the test entry. If saves fail, check the server key, database permissions and Vercel function logs. Uploads must fit 2 MiB after WebP conversion.
5. Check donor visibility with fictional data and test poster downloads on a phone. See README.md for the full checklist.

## Local checks

In a fresh copy, run npm.cmd ci, npm.cmd test, npm.cmd run build and npm.cmd start in order. Open http://localhost:3000. Copy .env.example to .env.local and fill it before building if you want live data. The tests mock external services.
