# Atalase Landing

Astro static site and Node.js production server for [atalase.tech](https://atalase.tech). The application source lives in [`landing/`](landing/README.md).

## Local development

```sh
cd landing
npm ci
npm run dev
```

## Run with Docker locally

```sh
docker compose up --build
```

The production container listens on `0.0.0.0:3000` (configurable via `PORT`) and exposes `/healthz` for health checks.

## Deploy on Coolify

1. Create a new **Application** in Coolify connected to this GitHub repository (`main` branch).
2. Configure **General**:
   - **Build Pack**: `Dockerfile`
   - **Base Directory**: `/` (or `/landing` — both have a matching `Dockerfile` and `.dockerignore`)
   - **Dockerfile Location**: `/Dockerfile`
   - **Domains**: `https://atalase.tech,https://www.atalase.tech` (the server redirects `www.atalase.tech` to `https://atalase.tech` with `308`)
3. Configure **Network**:
   - **Ports Exposes**: `3000`
4. Configure **Healthcheck** (optional — a native `HEALTHCHECK` is already built into the image):
   - **Path**: `/healthz`
   - **Port**: `3000`
   - **Return Code**: `200`

### Continuous Deployment pipeline

Every push and pull request to `main` runs [`.github/workflows/ci.yml`](.github/workflows/ci.yml), which typechecks (`astro check`), builds the site, builds the production Docker image, and smoke-tests the container.

Choose one of two ways to trigger Coolify deploys on push to `main`:

- **Option A — Coolify Auto Deploy (simplest):** Enable **Auto Deploy** in Coolify via your GitHub App or GitHub webhook.
- **Option B — Deploy only after GitHub Actions CI passes:** Disable Coolify Auto Deploy and add two repository secrets in GitHub (**Settings → Secrets and variables → Actions**):
  - `COOLIFY_WEBHOOK_URL`: Your Coolify application's Deploy Webhook URL (e.g. `https://<coolify-host>/api/v1/deploy?uuid=<app-uuid>&force=false`)
  - `COOLIFY_API_TOKEN`: A Coolify API token with `deploy` permission
