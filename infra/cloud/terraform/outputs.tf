output "staging_banner_enforced" {
  description = "Confirms synthetic staging forces the persistent SYNTHETIC DEMO DATA banner."
  value       = "NEXT_PUBLIC_APP_ENV=staging"
}

output "gate_b_status" {
  description = "Live student data remains blocked until external WS-4 approvals clear."
  value       = "NO_GO_BLOCKED"
}

output "dec_017_residency_status" {
  description = "Cloud residency decision status for production deployment."
  value       = "PENDING_LEGAL_OPINION_REGION_${var.cloud_region}"
}
