# AP Care — Cloud Staging Terraform Variables (Platform-Neutral Skeleton)
# DEC-017 NOTICE: Region selection is strictly PROVISIONAL for 100% synthetic staging only.
# Production deployment requires written NDPA 2023 cross-border residency legal sign-off.

variable "environment" {
  description = "Deployment environment. Hard-locked to 'staging' until Gate B / DEC-017 clears."
  type        = string
  default     = "staging"

  validation {
    condition     = var.environment == "staging"
    error_message = "Production environment provisioning is blocked pending DEC-017 cloud residency opinion and Gate B GO."
  }
}

variable "cloud_region" {
  description = "Provisional cloud region for synthetic staging only (NOT production residency approval — DEC-017)."
  type        = string
  default     = "PROVISIONAL_STAGING_REGION"
}

variable "db_instance_class" {
  description = "Managed PostgreSQL 16 instance size for synthetic staging and k6 load testing."
  type        = string
  default     = "db.t4g.medium"
}

variable "redis_node_type" {
  description = "Managed Redis 7 node size for rate-limiting, TOTP replay guard, and async queues."
  type        = string
  default     = "cache.t4g.small"
}

variable "backup_retention_days" {
  description = "Automated encrypted PITR backup retention window in days (minimum 7 for staging)."
  type        = number
  default     = 35

  validation {
    condition     = var.backup_retention_days >= 7
    error_message = "Backup retention must be at least 7 days even in synthetic staging."
  }
}
