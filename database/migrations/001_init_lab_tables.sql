-- ==============================================================================
-- Migration: 001_init_lab_tables.sql
-- Tattvora Infrastructure Lab - PostgreSQL Schema
-- ==============================================================================

CREATE TABLE IF NOT EXISTS lab_test_records (
  id                  BIGSERIAL PRIMARY KEY,
  test_name           VARCHAR(120) NOT NULL,
  description         TEXT NOT NULL DEFAULT '',
  category            VARCHAR(60) NOT NULL,
  test_value          VARCHAR(255) NOT NULL,
  created_by_instance VARCHAR(120) NOT NULL DEFAULT 'unknown',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lab_test_records_created_at
  ON lab_test_records (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_lab_test_records_category
  ON lab_test_records (category);
