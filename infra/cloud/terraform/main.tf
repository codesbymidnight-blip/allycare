# AP Care — Platform-Neutral Cloud Synthetic Staging Blueprint (Terraform 1.6+)
# Modular Monolith Architecture (ADR-001 / ADR-012):
#   - NO Kubernetes, NO microservices, NO Kafka, NO data warehouse.
#   - Single API container + single Worker container + single Next.js Web container.
#   - Managed PostgreSQL 16 (PITR + KMS encryption + 4 NOBYPASSRLS roles).
#   - Managed Redis 7 (TLS + AUTH).
#   - Private encrypted object storage bucket (zero public ACLs + ClamAV quarantine prefix).
#   - KMS envelope key for MFA/TOTP secret encryption (R-02).
#
# Replace `terraform_data` blueprint blocks with your approved provider resources
# (AWS, GCP, Azure, or Nigerian Tier-3 cloud) only AFTER DEC-017 residency opinion clears.

terraform {
  required_version = ">= 1.6.0"
}

locals {
  project_name = "ap-care"
  common_tags = {
    Project     = local.project_name
    Environment = var.environment
    DataClass   = "SYNTHETIC_ONLY"
    GateBStatus = "NO_GO_BLOCKED"
    Residency   = "PENDING_DEC_017"
  }
}

resource "terraform_data" "network_blueprint" {
  input = {
    name               = "${local.project_name}-${var.environment}-vpc"
    public_subnets     = ["tls-proxy-ingress"]
    private_subnets    = ["app-api", "app-worker", "app-web"]
    isolated_subnets   = ["managed-postgres-16", "managed-redis-7"]
    inbound_ports_open = [80, 443]
    tags               = local.common_tags
  }
}

resource "terraform_data" "postgres16_blueprint" {
  input = {
    engine                = "postgres"
    engine_version        = "16"
    instance_class        = var.db_instance_class
    encrypted_at_rest     = true
    tls_required          = true
    publicly_accessible   = false
    backup_retention_days = var.backup_retention_days
    bootstrap_script      = "infra/docker/postgres/init-roles.sql"
    roles                 = ["ally_migrator", "ally_app_rw", "ally_auth_svc", "ally_worker"]
    tags                  = local.common_tags
  }
}

resource "terraform_data" "redis7_blueprint" {
  input = {
    engine            = "redis"
    engine_version    = "7"
    node_type         = var.redis_node_type
    tls_in_transit    = true
    auth_required     = true
    publicly_exposed  = false
    tags              = local.common_tags
  }
}

resource "terraform_data" "private_object_storage_blueprint" {
  input = {
    bucket_name              = "${local.project_name}-${var.environment}-private-quarantine"
    block_public_acls        = true
    block_public_policy      = true
    ignore_public_acls       = true
    restrict_public_buckets  = true
    kms_encrypted_at_rest    = true
    quarantine_prefix        = "quarantine/"
    clean_prefix             = "verified/"
    signed_url_ttl_seconds   = 300
    tags                     = local.common_tags
  }
}

resource "terraform_data" "container_services_blueprint" {
  input = {
    services = {
      api = {
        dockerfile = "infra/docker/api.Dockerfile"
        target     = "api"
        port       = 3001
        non_root   = true
      }
      worker = {
        dockerfile = "infra/docker/api.Dockerfile"
        target     = "worker"
        non_root   = true
      }
      web = {
        dockerfile = "infra/docker/web.Dockerfile"
        port       = 3000
        non_root   = true
        env_banner = "NEXT_PUBLIC_APP_ENV=staging"
      }
    }
    unapproved_flags_locked_false = [
      "INT_NDLEA_ENABLED",
      "INT_SIS_ENABLED",
      "INT_IDV_NIN_ENABLED",
      "INT_LIS_ENABLED",
      "INT_PSP_LIVE",
      "INT_SMS_LIVE",
      "INT_EMAIL_LIVE"
    ]
    tags = local.common_tags
  }
}
