# Two projects from the same repository. Build settings live in each app's vercel.json;
# Terraform owns the project, its Git connection and its environment variables.
# Preview deployments are off: they would share the production database and API.

locals {
  git_repository = {
    type              = "github"
    repo              = "${var.github_owner}/${var.github_repository}"
    production_branch = var.production_branch
  }
  production = ["production"]
}

resource "vercel_project" "web" {
  name                                 = "${var.project_name}-web"
  framework                            = "vite"
  root_directory                       = "apps/web"
  git_repository                       = local.git_repository
  preview_deployments_disabled         = true
  enable_affected_projects_deployments = true
}

resource "vercel_project" "api" {
  name           = "${var.project_name}-api"
  root_directory = "apps/api"
  git_repository = local.git_repository
  resource_config = {
    function_default_regions = [var.vercel_function_region]
  }
  preview_deployments_disabled         = true
  enable_affected_projects_deployments = true
}

resource "vercel_project_environment_variables" "web" {
  project_id = vercel_project.web.id
  variables = [
    for key, value in {
      # The browser calls the API at /api on the web app's own origin (rewrite in
      # apps/web/vercel.json).
      VITE_API_URL                            = "/api"
      VITE_GOOGLE_MAPS_MAP_ID                 = var.google_maps_map_id
      VITE_SENTRY_DSN                         = data.sentry_key.web.dsn["public"]
      VITE_SENTRY_ENVIRONMENT                 = "production"
      VITE_SENTRY_TRACES_SAMPLE_RATE          = tostring(var.sentry_traces_sample_rate)
      VITE_SENTRY_REPLAY_ON_ERROR_SAMPLE_RATE = "1.0"
      VITE_SENTRY_REPLAY_SESSION_SAMPLE_RATE  = "0"
      # Source map upload during the build (the token itself is set below).
      SENTRY_ORG     = var.sentry_organization
      SENTRY_PROJECT = sentry_project.web.slug
    } : { key = key, value = value, target = local.production, sensitive = false }
  ]
}

resource "vercel_project_environment_variables" "api" {
  project_id = vercel_project.api.id
  variables = [
    # No sign-in (WorkOS) settings: the app is public. See apps/api/src/config.ts.
    for key, value in {
      CORS_ORIGINS              = local.web_url
      WEB_URL                   = local.web_url
      LOG_LEVEL                 = "info"
      SENTRY_DSN                = data.sentry_key.api.dsn["public"]
      SENTRY_ENVIRONMENT        = "production"
      SENTRY_TRACES_SAMPLE_RATE = tostring(var.sentry_traces_sample_rate)
    } : { key = key, value = value, target = local.production, sensitive = false }
  ]
}

# Secrets use write-only values: sent to Vercel, never stored in the Terraform state.
resource "vercel_project_environment_variable" "database_url" {
  project_id       = vercel_project.api.id
  key              = "DATABASE_URL"
  comment          = "Neon pooled connection (managed by Terraform)"
  value_wo         = ephemeral.neon_connection_uri.app.uri_pooler
  value_wo_version = var.database_url_version
  target           = local.production
  sensitive        = true
}

resource "vercel_project_environment_variable" "sentry_sourcemaps_token" {
  count = var.sentry_sourcemaps_token_version > 0 ? 1 : 0

  project_id       = vercel_project.web.id
  key              = "SENTRY_AUTH_TOKEN"
  comment          = "Uploads source maps to Sentry during builds (managed by Terraform)"
  value_wo         = var.sentry_sourcemaps_token
  value_wo_version = var.sentry_sourcemaps_token_version
  target           = local.production
  sensitive        = true
}

# The browser sees this key (it's built into the web app), so Google Cloud restricts it to
# the site's address. It's still kept out of the repository and the Terraform state.
resource "vercel_project_environment_variable" "google_maps_api_key" {
  project_id       = vercel_project.web.id
  key              = "VITE_GOOGLE_MAPS_API_KEY"
  comment          = "Google Maps browser key (managed by Terraform)"
  value_wo         = var.google_maps_api_key
  value_wo_version = var.google_maps_api_key_version
  target           = local.production
  sensitive        = true
}
