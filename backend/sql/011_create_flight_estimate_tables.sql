-- Create airport reference, on-demand flight price cache, and monthly SerpApi quota tables.

USE pbncleaner;

CREATE TABLE IF NOT EXISTS ref_airports (
  iata_code VARCHAR(8) NOT NULL,
  icao_code VARCHAR(8) NULL,
  name VARCHAR(255) NOT NULL,
  municipality VARCHAR(128) NULL,
  provinsi VARCHAR(128) NULL,
  region VARCHAR(64) NULL,
  island_group VARCHAR(64) NOT NULL,
  airport_tier VARCHAR(16) NOT NULL DEFAULT 'medium',
  scheduled_service TINYINT(1) NOT NULL DEFAULT 1,
  latitude DOUBLE NOT NULL,
  longitude DOUBLE NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (iata_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS flight_price_cache (
  id INT NOT NULL AUTO_INCREMENT,
  origin_iata VARCHAR(8) NOT NULL,
  dest_iata VARCHAR(8) NOT NULL,
  target_date DATE NOT NULL,
  provider VARCHAR(32) NOT NULL DEFAULT 'serpapi',
  min_price_idr BIGINT NOT NULL,
  median_price_idr BIGINT NOT NULL,
  max_price_idr BIGINT NOT NULL,
  cheapest_airline VARCHAR(128) NULL,
  stops INT NULL,
  duration_min INT NULL,
  raw_summary_json TEXT NULL,
  fetched_at DATETIME NOT NULL,
  expires_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_flight_price_route_date (origin_iata, dest_iata, target_date),
  KEY idx_flight_price_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS flight_api_monthly_usage (
  `year_month` VARCHAR(7) NOT NULL,
  calls_used INT NOT NULL DEFAULT 0,
  updated_at DATETIME NULL,
  PRIMARY KEY (`year_month`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
