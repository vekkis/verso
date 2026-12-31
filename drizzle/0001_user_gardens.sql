-- Verso migration 0001: Multi-user gardens (omadomain/<username>) & per-user ownership of zones and IoT devices

ALTER TABLE users ADD COLUMN IF NOT EXISTS username text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS garden_title text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS bio text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_public_profile boolean NOT NULL DEFAULT true;

-- Backfill usernames for existing users from display_name (lowercase, Nordic-friendly)
WITH cleaned AS (
  SELECT
    id,
    COALESCE(
      NULLIF(
        regexp_replace(
          regexp_replace(
            replace(replace(replace(lower(display_name), 'ä', 'a'), 'ö', 'o'), 'å', 'a'),
            '[^a-z0-9_-]+', '-', 'g'
          ),
          '^-+|-+$', '', 'g'
        ),
        ''
      ),
      'puutarhuri'
    ) AS base_name,
    row_number() OVER (ORDER BY created_at ASC) AS rn
  FROM users
  WHERE username IS NULL
),
deduped AS (
  SELECT
    id,
    CASE
      WHEN base_name IN ('alueet','api','asennus','asetukset','kasvit','kirjaudu','kutsu','lajikkeet','admin','login','logout','setup','settings','plants','zones','varieties','public','static','icons')
        THEN base_name || '-' || rn::text
      WHEN count(*) OVER (PARTITION BY base_name) > 1
        THEN base_name || '-' || rn::text
      ELSE base_name
    END AS final_username
  FROM cleaned
)
UPDATE users u
SET username = d.final_username
FROM deduped d
WHERE u.id = d.id AND u.username IS NULL;

ALTER TABLE users ALTER COLUMN username SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS users_username_uniq ON users (lower(username));

-- Add owner_id to zones and iot_devices
ALTER TABLE zones ADD COLUMN IF NOT EXISTS owner_id uuid REFERENCES users(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS zones_owner_idx ON zones (owner_id);

ALTER TABLE iot_devices ADD COLUMN IF NOT EXISTS owner_id uuid REFERENCES users(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS iot_devices_owner_idx ON iot_devices (owner_id);

-- Backfill existing zones, plants, and IoT devices to the first admin user (if any exists)
DO $$
DECLARE
  first_admin_id uuid;
BEGIN
  SELECT id INTO first_admin_id
  FROM users
  WHERE role = 'admin'
  ORDER BY created_at ASC
  LIMIT 1;

  IF first_admin_id IS NULL THEN
    SELECT id INTO first_admin_id FROM users ORDER BY created_at ASC LIMIT 1;
  END IF;

  IF first_admin_id IS NOT NULL THEN
    UPDATE zones SET owner_id = first_admin_id WHERE owner_id IS NULL;
    UPDATE plants SET owner_id = first_admin_id WHERE owner_id IS NULL;
    UPDATE iot_devices SET owner_id = first_admin_id WHERE owner_id IS NULL;
  END IF;
END $$;
