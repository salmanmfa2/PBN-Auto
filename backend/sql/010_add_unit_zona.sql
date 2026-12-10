-- Add zona classification column to ref_abk_unit for Insight Hub Unit Zona mode.

USE pbncleaner;

ALTER TABLE ref_abk_unit
  ADD COLUMN IF NOT EXISTS zona VARCHAR(32) NULL;
