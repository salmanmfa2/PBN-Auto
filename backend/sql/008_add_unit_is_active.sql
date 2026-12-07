-- Add is_active flag to ref_unit_kerja and ref_abk_unit for unit delayering.

USE pbncleaner;

ALTER TABLE ref_unit_kerja
  ADD COLUMN IF NOT EXISTS is_active TINYINT(1) NOT NULL DEFAULT 1;

ALTER TABLE ref_abk_unit
  ADD COLUMN IF NOT EXISTS is_active TINYINT(1) NOT NULL DEFAULT 1;
