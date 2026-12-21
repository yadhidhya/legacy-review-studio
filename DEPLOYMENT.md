# Legacy Review Studio public hosting

Run the Docker service with one replica, a writable persistent volume at
`/data` and an HTTPS address. FastAPI serves the Vite build and the API from
the same origin. Configure the host health check to use `/api/health`.
Deploy from a private source copy containing the files allowed by
`.dockerignore`. A hosting CLI may upload more than Docker uses, so review
the source archive before uploading it.

## Account service

1. Use the dedicated Legacy Review Studio Supabase project. Enable email signup
   and email confirmation. Set the Auth Site URL to the final HTTPS address.
   Add the exact local URL to your test configuration if testing email links
   locally.
2. Configure [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)
   for confirmation emails to people outside your Supabase workspace. Use a
   verified sender. Match the signup volume to your email provider limit.
3. Configure these variables privately on the web service.

| Name | Setting |
|---|---|
| `PUBLIC_ORIGIN` | Exact public HTTPS origin, without a path |
| `SESSION_SECURE` | `true` |
| `SUPABASE_URL` | Dedicated project URL |
| `SUPABASE_PUBLISHABLE_KEY` | Publishable project key |
| `GOOGLE_SIGN_IN_ENABLED` | Set to `true` after enabling Google in Supabase |
| `REVIEW_DB_PATH` | `/data/reviews.sqlite3` on the persistent volume |
| `GEMINI_API_KEY` | A newly rotated key in the hosting secret settings |
| `GEMINI_MODEL` | A model available to that key |
| `GEMINI_REVIEWERS` | Verified reviewer emails permitted to use Gemini. Required for a private free-tier rollout. |
| `SONARQUBE_ENABLED` | `false` for this public image, which includes its own static analyzers |
| `REVIEWS_PER_ACCOUNT_HOUR` | Defaults to 10 |
| `REVIEWS_TOTAL_HOUR` | Defaults to 30 |

The [Railway volume guide](https://docs.railway.com/volumes) describes attaching
a persistent volume to a Docker service. Render supports the same setup using
a [persistent disk](https://render.com/docs/disks) on a paid service.

## Static analysis

The Linux x86-64 image installs PMD, Ruff, Biome, Revive, and ast-grep at build
time. They scan within the running service without a SonarQube or Gemini key.
Check `/api/health` for the number of languages with an installed scanner.
The scanners process a single file of up to 200 KB and return at most 100
findings per review. Live reports keep the engine name and findings in the
review owner's saved snapshot.

## Continue with Google

1. Create a Google OAuth web client for this application. Add the callback URL
   displayed in the Supabase Google provider settings (ending in
   `/auth/v1/callback`) to the client's Authorized redirect URIs.
2. Enable Google in Supabase and enter the OAuth client ID and secret there.
   The browser and this repository need neither credential.
3. In Supabase Authentication URL Configuration, add the application's exact
   HTTPS URL followed by `/api/auth/google/callback` to Redirect URLs. For local
   testing, also allow the exact local address and port followed by
   `/api/auth/google/callback`. Use the same hostname when starting and
   completing the flow.
4. Set `GOOGLE_SIGN_IN_ENABLED=true` on FastAPI and restart it. Test a
   permitted Google account. For general access, publish the Google OAuth
   consent configuration as required for your Google Cloud project.

See the [Supabase Google setup guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).

## Verify before sharing

- In a private browser window, open the public URL and inspect Benchmark Demo
  without an account. Live API should open the sign-in screen.
- Sign up with two separate test emails, confirm each message and sign in.
  Run a review in each account. Each History and Audit Report should reflect
  only that account's review. Verify the history endpoint rejects a request
  for the other account's ID.
- Restart the service and reopen a saved review. Check that no previous local
  review or development SQLite file is present in the hosted environment.
- Test the intended Gemini key with synthetic code. Check the model and
  latency on the result. Java ML and SHAP run locally in the service.

The sample demo does not call the analysis API. A live signup needs a verified
email. The browser session lasts up to one hour, after which the visitor signs
in again. Reviews written before accounts were added remain on disk and have
no account owner. The service excludes them from every public account.
