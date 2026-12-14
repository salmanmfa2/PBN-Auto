-- Create session history table for flight & mutation travel cost estimates.

USE pbncleaner;

CREATE TABLE IF NOT EXISTS flight_estimate_history (
  id INT NOT NULL AUTO_INCREMENT,
  username VARCHAR(128) NOT NULL,
  origin_unit_key VARCHAR(64) NOT NULL,
  origin_unit_name VARCHAR(255) NOT NULL,
  dest_unit_key VARCHAR(64) NOT NULL,
  dest_unit_name VARCHAR(255) NOT NULL,
  origin_iata VARCHAR(8) NOT NULL,
  dest_iata VARCHAR(8) NOT NULL,
  mode VARCHAR(16) NOT NULL,
  trip_direction VARCHAR(16) NOT NULL,
  pax INT NOT NULL DEFAULT 1,
  target_date DATE NOT NULL,
  one_way_per_pax_idr BIGINT NOT NULL,
  grand_total_idr BIGINT NOT NULL,
  result_json LONGTEXT NOT NULL,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  KEY idx_flight_est_hist_user_created (username, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
