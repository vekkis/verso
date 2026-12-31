-- Verso initial PostgreSQL schema (matches src/db/schema.ts exactly)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  email text NOT NULL UNIQUE,
  display_name text NOT NULL,
  password_hash text NOT NULL,
  role text NOT NULL DEFAULT 'gardener',
  avatar_color text NOT NULL DEFAULT '#1F4E3D',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id);

CREATE TABLE IF NOT EXISTS invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  token_hash text NOT NULL UNIQUE,
  role text NOT NULL DEFAULT 'gardener',
  note text,
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  used_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS varieties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  aliases jsonb NOT NULL DEFAULT '[]'::jsonb,
  scientific_name text,
  category text NOT NULL DEFAULT 'muu',
  species_group text NOT NULL DEFAULT 'other',
  summary text,
  shu_min integer,
  shu_max integer,
  germination_days_min integer,
  germination_days_max integer,
  germination_temp_min_c double precision,
  germination_temp_max_c double precision,
  days_to_harvest_min integer,
  days_to_harvest_max integer,
  temp_day_min_c double precision,
  temp_day_max_c double precision,
  temp_night_min_c double precision,
  humidity_min_pct integer,
  humidity_max_pct integer,
  light_hours_min integer,
  light_hours_max integer,
  pot_size_liters double precision,
  plant_height_cm integer,
  watering_notes text,
  fertilizing_notes text,
  soil_notes text,
  source text NOT NULL DEFAULT 'builtin',
  source_url text,
  image_url text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS varieties_category_idx ON varieties (category);

CREATE TABLE IF NOT EXISTS zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  zone_type text NOT NULL DEFAULT 'indoor',
  description text,
  dimensions_cm text,
  lighting_spec text,
  target_temp_min_c double precision,
  target_temp_max_c double precision,
  target_humidity_min_pct integer,
  target_humidity_max_pct integer,
  target_vpd_min_kpa double precision,
  target_vpd_max_kpa double precision,
  is_public boolean NOT NULL DEFAULT true,
  is_public_telemetry boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS plants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  season_year integer NOT NULL,
  variety_id uuid REFERENCES varieties(id) ON DELETE SET NULL,
  zone_id uuid REFERENCES zones(id) ON DELETE SET NULL,
  owner_id uuid REFERENCES users(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'germinating',
  planted_at timestamptz,
  germinated_at timestamptz,
  transplanted_at timestamptz,
  seed_source text,
  substrate text,
  pot_size_liters double precision,
  fertilizer_plan text,
  cover_photo_id uuid,
  notes text,
  is_public boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS plants_season_idx ON plants (season_year);
CREATE INDEX IF NOT EXISTS plants_zone_idx ON plants (zone_id);
CREATE INDEX IF NOT EXISTS plants_status_idx ON plants (status);

CREATE TABLE IF NOT EXISTS plant_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  plant_id uuid NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
  author_id uuid REFERENCES users(id) ON DELETE SET NULL,
  event_type text NOT NULL DEFAULT 'note',
  occurred_at timestamptz NOT NULL DEFAULT now(),
  title text,
  body text,
  metrics jsonb,
  is_public boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS plant_logs_plant_occurred_idx ON plant_logs (plant_id, occurred_at);

CREATE TABLE IF NOT EXISTS plant_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  plant_id uuid NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
  log_id uuid REFERENCES plant_logs(id) ON DELETE SET NULL,
  uploaded_by uuid REFERENCES users(id) ON DELETE SET NULL,
  file_path text NOT NULL,
  thumb_path text NOT NULL,
  width integer,
  height integer,
  size_bytes integer,
  caption text,
  taken_at timestamptz NOT NULL DEFAULT now(),
  is_public boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS plant_photos_plant_taken_idx ON plant_photos (plant_id, taken_at);

CREATE TABLE IF NOT EXISTS iot_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  zone_id uuid REFERENCES zones(id) ON DELETE SET NULL,
  name text NOT NULL,
  device_key text NOT NULL UNIQUE,
  hardware_type text NOT NULL DEFAULT 'esp32',
  api_token_hash text NOT NULL,
  api_token_prefix text NOT NULL,
  firmware_version text,
  last_seen_at timestamptz,
  battery_pct double precision,
  rssi_dbm integer,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sensors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  device_id uuid NOT NULL REFERENCES iot_devices(id) ON DELETE CASCADE,
  zone_id uuid REFERENCES zones(id) ON DELETE SET NULL,
  plant_id uuid REFERENCES plants(id) ON DELETE SET NULL,
  sensor_key text NOT NULL,
  label text NOT NULL,
  metric_type text NOT NULL DEFAULT 'custom',
  unit text NOT NULL DEFAULT '',
  is_derived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS sensors_device_key_uniq ON sensors (device_id, sensor_key);
CREATE INDEX IF NOT EXISTS sensors_zone_idx ON sensors (zone_id);
CREATE INDEX IF NOT EXISTS sensors_plant_idx ON sensors (plant_id);

CREATE TABLE IF NOT EXISTS telemetry_readings (
  id bigserial PRIMARY KEY NOT NULL,
  sensor_id uuid NOT NULL REFERENCES sensors(id) ON DELETE CASCADE,
  value double precision NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS telemetry_sensor_recorded_idx ON telemetry_readings (sensor_id, recorded_at);

CREATE TABLE IF NOT EXISTS alert_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  sensor_id uuid NOT NULL REFERENCES sensors(id) ON DELETE CASCADE,
  name text NOT NULL,
  condition text NOT NULL,
  threshold double precision NOT NULL,
  cooldown_minutes integer NOT NULL DEFAULT 60,
  webhook_url text,
  is_enabled boolean NOT NULL DEFAULT true,
  last_triggered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS alert_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  rule_id uuid NOT NULL REFERENCES alert_rules(id) ON DELETE CASCADE,
  sensor_id uuid NOT NULL REFERENCES sensors(id) ON DELETE CASCADE,
  triggered_value double precision,
  message text NOT NULL,
  acknowledged_at timestamptz,
  acknowledged_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS alert_events_created_idx ON alert_events (created_at);

CREATE TABLE IF NOT EXISTS device_commands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  device_id uuid NOT NULL REFERENCES iot_devices(id) ON DELETE CASCADE,
  command_type text NOT NULL,
  payload jsonb NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  acked_at timestamptz
);
CREATE INDEX IF NOT EXISTS device_commands_device_status_idx ON device_commands (device_id, status);
