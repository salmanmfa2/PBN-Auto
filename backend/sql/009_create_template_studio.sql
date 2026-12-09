-- Persistent versioned OOXML templates for No-Code Template Studio.
-- Run against the same MySQL database used by PBN Cleaner.
-- Fresh installs and upgrades are also reconciled by init_history_db() on startup.

CREATE DATABASE IF NOT EXISTS pbncleaner
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE pbncleaner;

CREATE TABLE IF NOT EXISTS template_versions (
  id INT NOT NULL AUTO_INCREMENT,
  slot_key VARCHAR(64) NOT NULL,
  version_number INT NOT NULL,
  original_filename VARCHAR(255) NOT NULL,
  stored_path VARCHAR(1024) NOT NULL,
  file_size_bytes BIGINT NOT NULL DEFAULT 0,
  sha256 CHAR(64) NOT NULL,
  detected_placeholders_json LONGTEXT NOT NULL,
  validation_report_json LONGTEXT NULL,
  validation_status VARCHAR(24) NOT NULL DEFAULT 'valid',
  is_active TINYINT(1) NOT NULL DEFAULT 0,
  active_slot_key VARCHAR(64) NULL,
  notes TEXT NULL,
  uploaded_by VARCHAR(80) NULL,
  activated_by VARCHAR(80) NULL,
  activated_at TIMESTAMP NULL DEFAULT NULL,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_template_versions_slot_version (slot_key, version_number),
  UNIQUE KEY uq_template_versions_active_slot (active_slot_key),
  INDEX ix_template_versions_slot_active (slot_key, is_active, is_deleted),
  INDEX ix_template_versions_sha256 (slot_key, sha256),
  INDEX ix_template_versions_created_at (created_at),
  CONSTRAINT chk_template_versions_validation_status
    CHECK (validation_status IN ('valid', 'warning', 'invalid')),
  CONSTRAINT fk_template_versions_uploaded_by
    FOREIGN KEY (uploaded_by) REFERENCES users (`user`) ON DELETE SET NULL,
  CONSTRAINT fk_template_versions_activated_by
    FOREIGN KEY (activated_by) REFERENCES users (`user`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS template_version_audit_logs (
  id INT NOT NULL AUTO_INCREMENT,
  slot_key VARCHAR(64) NOT NULL,
  version_id INT NULL,
  action VARCHAR(32) NOT NULL,
  actor_user VARCHAR(80) NULL,
  detail TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX ix_template_audit_slot_created (slot_key, created_at),
  CONSTRAINT fk_template_audit_version
    FOREIGN KEY (version_id) REFERENCES template_versions (id) ON DELETE SET NULL,
  CONSTRAINT fk_template_audit_actor
    FOREIGN KEY (actor_user) REFERENCES users (`user`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
