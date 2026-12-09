# Manual setup

This file records every step that happens outside the code, such as dashboards, accounts and
tokens. Terraform (`infra/`) handles everything else.

**Keep it current:**

- Tick a box when a step is done, and commit the change.
- Add a row whenever a token is created or rotated, or a dashboard setting changes.
- **Never write a secret value here**, even partly. Record only its name, where it lives, its
  scopes and its expiry. The values live in GitHub Actions secrets (you can't read them back
  once they're saved) and, if you want a copy, in your password manager.

## 1. Accounts and one-time setup

- [ ] **`main` branch** exists. Terraform makes it the
      default branch and protects it.
- [ ] **Cloudflare R2** (state storage, free tier): [sign up](https://dash.cloudflare.com/sign-up),
      then open [R2](https://dash.cloudflare.com/?to=/:account/r2/overview) and enable it (it asks
      for a payment method even on the free tier). Create a bucket named `terraform-state`; one
      bucket can hold every project's state, each under its own key (this one:
      `coyote-tracker/terraform.tfstate`). Copy your **Account ID** from the R2 overview page.
- [ ] **Vercel**: [sign up](https://vercel.com/signup) with GitHub, then
      [install the Vercel GitHub app](https://github.com/apps/vercel/installations/new) on
      `jrubins/coyote-tracker` only.
- [ ] **API address in `apps/web/vercel.json`**: the `/api/:path*` rewrite points at
      `https://coyote-tracker-api.vercel.app`. If the first apply prints a different `api_url`
      (Vercel adds a suffix when the plain name is taken), put that address there instead, and
      set `web_url` and `api_url` in `infra/terraform.tfvars`.
- [ ] **Neon**: [sign up](https://console.neon.tech/signup). Terraform creates the project.
- [ ] **Sentry**: [sign up](https://sentry.io/signup/), then copy the **Organization Slug** from
      [Settings → General Settings](https://sentry.io/settings/) into `sentry_organization` in
      `infra/terraform.tfvars`.
- [ ] **Google Maps** ([Google Cloud console](https://console.cloud.google.com/)): create a
      project and link a billing account. Enable the **Maps JavaScript API**. Under
      **Google Maps Platform → Keys & Credentials**, create an API key restricted to
      **Websites** `https://coyote-tracker-web.vercel.app/*` and to the Maps JavaScript API
      only; save it as the `GOOGLE_MAPS_API_KEY` secret. Under **Map Management**, create a
      Map ID (JavaScript, Vector) and put it in `google_maps_map_id` in
      `infra/terraform.tfvars`. Under **Quotas**, cap Maps JavaScript API map loads per day
      so usage can't pass the free monthly allowance.
- [ ] **Credentials**: create each one in section 2 and save it as a
      [repository secret](https://github.com/jrubins/coyote-tracker/settings/secrets/actions).
- [ ] **Repository variables**
      ([Actions variables](https://github.com/jrubins/coyote-tracker/settings/variables/actions)):
      `TF_STATE_BUCKET` = `terraform-state`, `CLOUDFLARE_ACCOUNT_ID` = your Cloudflare
      account ID.
- [ ] **First apply**: [Actions → Infrastructure](https://github.com/jrubins/coyote-tracker/actions/workflows/infra.yml)
      → **Run workflow** on `main`. Then redeploy both Vercel projects once.

## 2. Credentials

All of these are GitHub Actions secrets on this repository, used only by
`.github/workflows/infra.yml`. Prefer an expiry, and note it here so rotation isn't a surprise.

| Secret                    | What it is                                                           | Create it at                                                                                               | Permissions                                                                                                | Expires | Last set |
| ------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------- | -------- |
| `R2_ACCESS_KEY_ID`        | R2 API token: Access Key ID                                          | [R2 → Manage API tokens](https://dash.cloudflare.com/?to=/:account/r2/api-tokens)                          | Object Read & Write, only the `terraform-state` bucket; **no IP filter** (GitHub runners use changing IPs) |         |          |
| `R2_SECRET_ACCESS_KEY`    | R2 API token: Secret Access Key (same token)                         | Shown once when you create the token above                                                                 | (same token)                                                                                               |         |          |
| `VERCEL_API_TOKEN`        | Vercel access token                                                  | [Vercel → Account settings → Tokens](https://vercel.com/account/settings/tokens)                           | Scope: your personal account (or the team)                                                                 |         |          |
| `NEON_API_KEY`            | Neon API key                                                         | [Neon → Account settings → API keys](https://console.neon.tech/app/settings/api-keys)                      | Personal key (the whole account)                                                                           |         |          |
| `SENTRY_AUTH_TOKEN`       | Sentry personal token for Terraform                                  | [Sentry → User settings → Personal Tokens](https://sentry.io/settings/account/api/auth-tokens/)            | `org:read`, `project:admin`, `team:admin`                                                                  |         |          |
| `INFRA_GITHUB_TOKEN`      | Fine-grained personal access token                                   | [GitHub → Fine-grained tokens → New](https://github.com/settings/personal-access-tokens/new)               | Only `jrubins/coyote-tracker`; Administration: RW                                                          |         |          |
| `GOOGLE_MAPS_API_KEY`     | Google Maps browser key (public in the page; restricted to the site) | [Google Maps Platform → Keys & Credentials](https://console.cloud.google.com/google/maps-apis/credentials) | Websites: `https://coyote-tracker-web.vercel.app/*`; APIs: Maps JavaScript API only                        |         |          |
| `SENTRY_SOURCEMAPS_TOKEN` | Optional: Sentry organization token (uploads)                        | [Sentry → Settings → Auth Tokens](https://sentry.io/settings/auth-tokens/)                                 | Created with the default organization token scopes                                                         |         |          |

Also set `sentry_sourcemaps_token_version = 1` in `infra/terraform.tfvars` if you add
`SENTRY_SOURCEMAPS_TOKEN`.

**To rotate a credential:** create a new one, overwrite the secret in GitHub, revoke the old
one, and update the "Expires" and "Last set" columns. For `SENTRY_SOURCEMAPS_TOKEN`, also
bump `sentry_sourcemaps_token_version`. For the database password, see `infra/README.md`.

## 3. Live URLs

Fill these in after the first apply.

| What            | URL                            |
| --------------- | ------------------------------ |
| Web app         |                                |
| API             |                                |
| Neon project    |                                |
| Sentry projects |                                |
| Terraform state | `terraform-state` bucket in R2 |
