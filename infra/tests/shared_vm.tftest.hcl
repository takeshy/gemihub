mock_provider "google" {}
mock_provider "google" { alias = "shared" }
mock_provider "random" {}

variables {
  custom_domains = {}
  dns_project_id = "example-dns"
  dns_zone       = "gemihub-net"
  vertex_model   = "configured-text-model"
  image_model    = "configured-image-model"
  repository     = ""
}

run "custom_storefront_domain" {
  command = plan
  variables {
    manage_app_domain_dns_certificate = false
    custom_domains = {
      "reserve.example.org" = { dns_project_id = "other-dns", dns_zone = "example-org" }
    }
  }
  assert {
    condition = (
      google_dns_record_set.custom["reserve.example.org"].project == "other-dns" &&
      google_dns_record_set.custom["reserve.example.org"].managed_zone == "example-org" &&
      google_dns_record_set.custom_validation["reserve.example.org"].project == "other-dns" &&
      google_certificate_manager_certificate.custom["reserve.example.org"].managed[0].domains == tolist(["reserve.example.org"]) &&
      google_certificate_manager_certificate_map_entry.custom["reserve.example.org"].hostname == "reserve.example.org" &&
      keys(google_dns_record_set.app) == ["*.shops.gemihub.net"]
    )
    error_message = "Custom domains need independent DNS/TLS in their own DNS zone without changing existing records."
  }
  assert {
    condition = (
      contains(output.shared_vm_registration.additional_apps.gemihub-web.hosts, "reserve.example.org") &&
      contains(output.shared_lb_registration.shared_vm_hosts.gemihub-web, "reserve.example.org")
    )
    error_message = "Custom domains must reach the booking runtime through both the LB and Nginx."
  }
}

run "isolated_runtime" {
  command = plan
  assert {
    condition     = keys(output.shared_vm_registration.additional_apps) == ["gemihub-web"] && !contains(keys(output.shared_lb_registration.shared_vm_backends), "gemihub")
    error_message = "The web builder must not take over kiokuflow's legacy gemihub runtime or default backend."
  }
  assert {
    condition     = output.oauth_redirect_uri == "https://gemihub.net/auth/google/callback" && output.shared_vm_registration.additional_apps.gemihub-web.env.APP_ORIGIN == "https://gemihub.net"
    error_message = "The public origin and OAuth callback must match the registered gemihub.net client."
  }
  assert {
    condition     = google_firestore_database.app.name == "gemihub" && google_firestore_database.app.delete_protection_state == "DELETE_PROTECTION_ENABLED"
    error_message = "Existing databases must remain separate and the new DB must be protected."
  }
  assert {
    condition     = length(google_cloudbuild_trigger.deploy) == 0
    error_message = "Automatic deployment needs an explicitly connected repository."
  }
  assert {
    condition = (
      google_storage_bucket.storefront.public_access_prevention == "enforced" &&
      google_storage_bucket.storefront.uniform_bucket_level_access &&
      output.shared_vm_registration.additional_apps.gemihub-web.env.STOREFRONT_BUCKET == google_storage_bucket.storefront.name &&
      toset([for binding in google_storage_bucket_iam_member.storefront : binding.role]) == toset(["roles/storage.objectUser"])
    )
    error_message = "Published and provisional HTML must stay private and use bucket-scoped creator/viewer access."
  }
  assert {
    condition     = output.shared_vm_registration.additional_apps.gemihub-web.env.PORT == "8080" && output.shared_vm_registration.additional_apps.gemihub-web.port == 8105
    error_message = "Container and host port registration must match the shared deployment contract."
  }
  assert {
    condition     = !contains(keys(output.shared_vm_registration.additional_apps.gemihub-web.env), "SESSION_SECRET") && output.shared_vm_registration.additional_apps.gemihub-web.secrets.SESSION_SECRET.version == "1"
    error_message = "Runtime registration must use versioned secret references."
  }
  assert {
    condition     = toset(output.shared_lb_registration.shared_vm_hosts.gemihub-web) == toset(["gemihub.net", "*.shops.gemihub.net"])
    error_message = "Both management and wildcard storefront traffic need explicit host routing."
  }
}

run "existing_oauth_secrets" {
  command = plan
  assert {
    condition = (
      output.shared_vm_registration.additional_apps.gemihub-web.secrets.GOOGLE_CLIENT_ID.project == "495062043717" &&
      output.shared_vm_registration.additional_apps.gemihub-web.secrets.GOOGLE_CLIENT_ID.name == "google-client-id" &&
      output.shared_vm_registration.additional_apps.gemihub-web.secrets.GOOGLE_CLIENT_ID.version == "1" &&
      output.shared_vm_registration.additional_apps.gemihub-web.secrets.GOOGLE_CLIENT_SECRET.name == "google-client-secret" &&
      !contains(keys(output.shared_vm_registration.additional_apps.gemihub-web.env), "GOOGLE_CLIENT_ID")
    )
    error_message = "Use the existing versioned OAuth secret references, not literal credentials."
  }
}

run "explicit_oauth_credentials" {
  command = plan
  variables {
    google_client_id_secret_ref = null
    google_client_secret_ref    = null
    google_client_id            = "configured.apps.googleusercontent.com"
  }
  assert {
    condition = (
      output.shared_vm_registration.additional_apps.gemihub-web.env.GOOGLE_CLIENT_ID == "configured.apps.googleusercontent.com" &&
      output.shared_vm_registration.additional_apps.gemihub-web.secrets.GOOGLE_CLIENT_SECRET.name == "gemihub-web-google-client-secret"
    )
    error_message = "Explicit OAuth credentials must be supported when references are disabled."
  }
}

run "reuse_existing_apex" {
  command = plan
  variables { manage_app_domain_dns_certificate = false }
  assert {
    condition     = keys(google_certificate_manager_dns_authorization.app) == ["shops.gemihub.net"] && keys(google_certificate_manager_certificate_map_entry.app) == ["*.shops.gemihub.net"] && keys(google_dns_record_set.app) == ["*.shops.gemihub.net"]
    error_message = "Never duplicate gemihub.net DNS or certificate-map entries already managed by kiokuflow."
  }
}

run "judge_access_and_admin" {
  command = plan
  variables {
    admin_emails          = ["admin@example.com"]
    openai_model          = "configured-openai-model"
    openai_live_model     = "configured-openai-live-model"
    openai_design_model   = "configured-openai-design-model"
    openai_review_model   = "configured-openai-review-model"
    openai_image_model    = "configured-openai-image-model"
    judge_phone_number    = "+12025550120"
    judge_phone_number_ja = "+815012345678"
  }
  assert {
    condition = (
      output.shared_vm_registration.additional_apps.gemihub-web.env.OPENAI_LIVE_MODEL == var.openai_live_model &&
      output.shared_vm_registration.additional_apps.gemihub-web.env.OPENAI_MODEL == var.openai_model &&
      output.shared_vm_registration.additional_apps.gemihub-web.env.OPENAI_REVIEW_MODEL == var.openai_review_model &&
      output.shared_vm_registration.additional_apps.gemihub-web.env.OPENAI_DESIGN_MODEL == var.openai_design_model &&
      output.shared_vm_registration.additional_apps.gemihub-web.env.OPENAI_IMAGE_MODEL == var.openai_image_model
    )
    error_message = "The runtime must receive separate OpenAI text, voice, design, review and image model IDs."
  }
  assert {
    condition = (
      output.shared_vm_registration.additional_apps.gemihub-web.env.JUDGE_UNTIL == "2027-01-31T15:00:00Z" &&
      output.shared_vm_registration.additional_apps.gemihub-web.env.JUDGE_AI_LIMIT == "200" &&
      output.shared_vm_registration.additional_apps.gemihub-web.env.JUDGE_PHONE_NUMBER == "+12025550120" &&
      output.shared_vm_registration.additional_apps.gemihub-web.env.JUDGE_PHONE_NUMBER_JA == "+815012345678" &&
      output.shared_vm_registration.additional_apps.gemihub-web.env.ADMIN_EMAILS == "admin@example.com" &&
      output.shared_vm_registration.additional_apps.gemihub-web.secrets.JUDGE_INVITE.name == "gemihub-web-judge-invite" &&
      output.shared_vm_registration.additional_apps.gemihub-web.secrets.ACCESS_PASSWORD.name == "gemihub-web-access-password" &&
      output.shared_vm_registration.additional_apps.gemihub-web.secrets.OPENAI_API_KEY.name == "gemihub-web-openai-api-key" &&
      !contains(keys(output.shared_vm_registration.additional_apps.gemihub-web.env), "JUDGE_INVITE") &&
      !contains(keys(output.shared_vm_registration.additional_apps.gemihub-web.env), "OPENAI_API_KEY")
    )
    error_message = "Judge access, the invitation password and the OpenAI key must arrive as versioned secrets."
  }
}

run "judge_access_disabled" {
  command = plan
  variables {
    enable_judge_access    = false
    enable_access_password = false
    openai_model           = ""
    judge_phone_number     = "+12025550120"
    judge_phone_number_ja  = "+815012345678"
  }
  assert {
    condition = (
      !contains(keys(output.shared_vm_registration.additional_apps.gemihub-web.secrets), "JUDGE_INVITE") &&
      !contains(keys(output.shared_vm_registration.additional_apps.gemihub-web.secrets), "ACCESS_PASSWORD") &&
      !contains(keys(output.shared_vm_registration.additional_apps.gemihub-web.secrets), "OPENAI_API_KEY") &&
      !contains(keys(output.shared_vm_registration.additional_apps.gemihub-web.env), "JUDGE_UNTIL") &&
      !contains(keys(output.shared_vm_registration.additional_apps.gemihub-web.env), "JUDGE_PHONE_NUMBER") &&
      !contains(keys(output.shared_vm_registration.additional_apps.gemihub-web.env), "JUDGE_PHONE_NUMBER_JA") &&
      length(random_id.judge_invite) == 0
    )
    error_message = "Disabled judge access and sign-up gating must not inject their settings."
  }
}
