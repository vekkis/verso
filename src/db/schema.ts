import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  doublePrecision,
  timestamp,
  jsonb,
  bigserial,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export type UserRole = "admin" | "gardener" | "viewer";

export type VarietyCategory =
  | "chili"
  | "kurkku"
  | "tomaatti"
  | "paprika"
  | "yrtti"
  | "vihannes"
  | "muu";

export type SpeciesGroup =
  | "capsicum_annuum"
  | "capsicum_chinense"
  | "capsicum_baccatum"
  | "capsicum_frutescens"
  | "capsicum_pubescens"
  | "cucumber"
  | "tomato"
  | "sweet_pepper"
  | "herb"
  | "vegetable"
  | "other";

export type VarietySource =
  | "builtin"
  | "wikipedia"
  | "wikidata"
  | "gbif"
  | "manual";

export type ZoneType =
  | "grow_tent"
  | "indoor"
  | "greenhouse"
  | "balcony"
  | "outdoor";

export type PlantStatus =
  | "planned"
  | "germinating"
  | "seedling"
  | "vegetative"
  | "flowering"
  | "fruiting"
  | "overwintering"
  | "archived";

export type LogEventType =
  | "note"
  | "watering"
  | "fertilizing"
  | "repotting"
  | "pruning"
  | "zone_move"
  | "pest_treatment"
  | "flowering"
  | "harvest"
  | "measurement"
  | "photo";

export type HardwareType = "esp32" | "raspberry_pi" | "other";

export type SensorMetricType =
  | "temperature"
  | "humidity"
  | "vpd"
  | "soil_moisture"
  | "light"
  | "co2"
  | "ec"
  | "ph"
  | "relay_state"
  | "power"
  | "custom";

export type AlertCondition = "gt" | "lt" | "offline_minutes";

export type CommandStatus = "pending" | "sent" | "acked" | "failed";

export interface PlantLogMetrics {
  heightCm?: number;
  harvestGrams?: number;
  harvestCount?: number;
  potSizeLiters?: number;
  waterMl?: number;
  fertilizerName?: string;
  fertilizerDose?: string;
  ec?: number;
  ph?: number;
  fromZoneName?: string;
  toZoneName?: string;
  fromStatus?: string;
  toStatus?: string;
  [key: string]: string | number | boolean | undefined;
}

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    username: text("username").notNull().unique(),
    email: text("email").notNull().unique(),
    displayName: text("display_name").notNull(),
    gardenTitle: text("garden_title"),
    bio: text("bio"),
    isPublicProfile: boolean("is_public_profile").notNull().default(true),
    passwordHash: text("password_hash").notNull(),
    role: text("role").$type<UserRole>().notNull().default("gardener"),
    avatarColor: text("avatar_color").notNull().default("#1F4E3D"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [uniqueIndex("users_username_uniq").on(table.username)]
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("sessions_user_id_idx").on(table.userId)]
);

export const invites = pgTable("invites", {
  id: uuid("id").defaultRandom().primaryKey(),
  tokenHash: text("token_hash").notNull().unique(),
  role: text("role").$type<UserRole>().notNull().default("gardener"),
  note: text("note"),
  createdBy: uuid("created_by").references(() => users.id, {
    onDelete: "set null",
  }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  usedBy: uuid("used_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const varieties = pgTable(
  "varieties",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    aliases: jsonb("aliases").$type<string[]>().notNull().default([]),
    scientificName: text("scientific_name"),
    category: text("category").$type<VarietyCategory>().notNull().default("muu"),
    speciesGroup: text("species_group")
      .$type<SpeciesGroup>()
      .notNull()
      .default("other"),
    summary: text("summary"),
    shuMin: integer("shu_min"),
    shuMax: integer("shu_max"),
    germinationDaysMin: integer("germination_days_min"),
    germinationDaysMax: integer("germination_days_max"),
    germinationTempMinC: doublePrecision("germination_temp_min_c"),
    germinationTempMaxC: doublePrecision("germination_temp_max_c"),
    daysToHarvestMin: integer("days_to_harvest_min"),
    daysToHarvestMax: integer("days_to_harvest_max"),
    tempDayMinC: doublePrecision("temp_day_min_c"),
    tempDayMaxC: doublePrecision("temp_day_max_c"),
    tempNightMinC: doublePrecision("temp_night_min_c"),
    humidityMinPct: integer("humidity_min_pct"),
    humidityMaxPct: integer("humidity_max_pct"),
    lightHoursMin: integer("light_hours_min"),
    lightHoursMax: integer("light_hours_max"),
    potSizeLiters: doublePrecision("pot_size_liters"),
    plantHeightCm: integer("plant_height_cm"),
    wateringNotes: text("watering_notes"),
    fertilizingNotes: text("fertilizing_notes"),
    soilNotes: text("soil_notes"),
    source: text("source").$type<VarietySource>().notNull().default("builtin"),
    sourceUrl: text("source_url"),
    imageUrl: text("image_url"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("varieties_category_idx").on(table.category)]
);

export const zones = pgTable(
  "zones",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id").references(() => users.id, {
      onDelete: "cascade",
    }),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    zoneType: text("zone_type")
      .$type<ZoneType>()
      .notNull()
      .default("indoor"),
    description: text("description"),
    dimensionsCm: text("dimensions_cm"),
    lightingSpec: text("lighting_spec"),
    targetTempMinC: doublePrecision("target_temp_min_c"),
    targetTempMaxC: doublePrecision("target_temp_max_c"),
    targetHumidityMinPct: integer("target_humidity_min_pct"),
    targetHumidityMaxPct: integer("target_humidity_max_pct"),
    targetVpdMinKpa: doublePrecision("target_vpd_min_kpa"),
    targetVpdMaxKpa: doublePrecision("target_vpd_max_kpa"),
    isPublic: boolean("is_public").notNull().default(true),
    isPublicTelemetry: boolean("is_public_telemetry").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("zones_owner_idx").on(table.ownerId)]
);

export const plants = pgTable(
  "plants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    seasonYear: integer("season_year").notNull(),
    varietyId: uuid("variety_id").references(() => varieties.id, {
      onDelete: "set null",
    }),
    zoneId: uuid("zone_id").references(() => zones.id, {
      onDelete: "set null",
    }),
    ownerId: uuid("owner_id").references(() => users.id, {
      onDelete: "set null",
    }),
    status: text("status")
      .$type<PlantStatus>()
      .notNull()
      .default("germinating"),
    plantedAt: timestamp("planted_at", { withTimezone: true }),
    germinatedAt: timestamp("germinated_at", { withTimezone: true }),
    transplantedAt: timestamp("transplanted_at", { withTimezone: true }),
    seedSource: text("seed_source"),
    substrate: text("substrate"),
    potSizeLiters: doublePrecision("pot_size_liters"),
    fertilizerPlan: text("fertilizer_plan"),
    coverPhotoId: uuid("cover_photo_id"),
    notes: text("notes"),
    isPublic: boolean("is_public").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("plants_season_idx").on(table.seasonYear),
    index("plants_zone_idx").on(table.zoneId),
    index("plants_status_idx").on(table.status),
  ]
);

export const plantLogs = pgTable(
  "plant_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    plantId: uuid("plant_id")
      .notNull()
      .references(() => plants.id, { onDelete: "cascade" }),
    authorId: uuid("author_id").references(() => users.id, {
      onDelete: "set null",
    }),
    eventType: text("event_type").$type<LogEventType>().notNull().default("note"),
    occurredAt: timestamp("occurred_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    title: text("title"),
    body: text("body"),
    metrics: jsonb("metrics").$type<PlantLogMetrics>(),
    isPublic: boolean("is_public").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("plant_logs_plant_occurred_idx").on(table.plantId, table.occurredAt)]
);

export const plantPhotos = pgTable(
  "plant_photos",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    plantId: uuid("plant_id")
      .notNull()
      .references(() => plants.id, { onDelete: "cascade" }),
    logId: uuid("log_id").references(() => plantLogs.id, {
      onDelete: "set null",
    }),
    uploadedBy: uuid("uploaded_by").references(() => users.id, {
      onDelete: "set null",
    }),
    filePath: text("file_path").notNull(),
    thumbPath: text("thumb_path").notNull(),
    width: integer("width"),
    height: integer("height"),
    sizeBytes: integer("size_bytes"),
    caption: text("caption"),
    takenAt: timestamp("taken_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    isPublic: boolean("is_public").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("plant_photos_plant_taken_idx").on(table.plantId, table.takenAt)]
);

export const iotDevices = pgTable(
  "iot_devices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id").references(() => users.id, {
      onDelete: "cascade",
    }),
    zoneId: uuid("zone_id").references(() => zones.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    deviceKey: text("device_key").notNull().unique(),
    hardwareType: text("hardware_type")
      .$type<HardwareType>()
      .notNull()
      .default("esp32"),
    apiTokenHash: text("api_token_hash").notNull(),
    apiTokenPrefix: text("api_token_prefix").notNull(),
    firmwareVersion: text("firmware_version"),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
    batteryPct: doublePrecision("battery_pct"),
    rssiDbm: integer("rssi_dbm"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("iot_devices_owner_idx").on(table.ownerId)]
);

export const sensors = pgTable(
  "sensors",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    deviceId: uuid("device_id")
      .notNull()
      .references(() => iotDevices.id, { onDelete: "cascade" }),
    zoneId: uuid("zone_id").references(() => zones.id, { onDelete: "set null" }),
    plantId: uuid("plant_id").references(() => plants.id, {
      onDelete: "set null",
    }),
    sensorKey: text("sensor_key").notNull(),
    label: text("label").notNull(),
    metricType: text("metric_type")
      .$type<SensorMetricType>()
      .notNull()
      .default("custom"),
    unit: text("unit").notNull().default(""),
    isDerived: boolean("is_derived").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("sensors_device_key_uniq").on(table.deviceId, table.sensorKey),
    index("sensors_zone_idx").on(table.zoneId),
    index("sensors_plant_idx").on(table.plantId),
  ]
);

export const telemetryReadings = pgTable(
  "telemetry_readings",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    sensorId: uuid("sensor_id")
      .notNull()
      .references(() => sensors.id, { onDelete: "cascade" }),
    value: doublePrecision("value").notNull(),
    recordedAt: timestamp("recorded_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("telemetry_sensor_recorded_idx").on(table.sensorId, table.recordedAt),
  ]
);

export const alertRules = pgTable("alert_rules", {
  id: uuid("id").defaultRandom().primaryKey(),
  sensorId: uuid("sensor_id")
    .notNull()
    .references(() => sensors.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  condition: text("condition").$type<AlertCondition>().notNull(),
  threshold: doublePrecision("threshold").notNull(),
  cooldownMinutes: integer("cooldown_minutes").notNull().default(60),
  webhookUrl: text("webhook_url"),
  isEnabled: boolean("is_enabled").notNull().default(true),
  lastTriggeredAt: timestamp("last_triggered_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const alertEvents = pgTable(
  "alert_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ruleId: uuid("rule_id")
      .notNull()
      .references(() => alertRules.id, { onDelete: "cascade" }),
    sensorId: uuid("sensor_id")
      .notNull()
      .references(() => sensors.id, { onDelete: "cascade" }),
    triggeredValue: doublePrecision("triggered_value"),
    message: text("message").notNull(),
    acknowledgedAt: timestamp("acknowledged_at", { withTimezone: true }),
    acknowledgedBy: uuid("acknowledged_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("alert_events_created_idx").on(table.createdAt)]
);

export const deviceCommands = pgTable(
  "device_commands",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    deviceId: uuid("device_id")
      .notNull()
      .references(() => iotDevices.id, { onDelete: "cascade" }),
    commandType: text("command_type").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    status: text("status")
      .$type<CommandStatus>()
      .notNull()
      .default("pending"),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    ackedAt: timestamp("acked_at", { withTimezone: true }),
  },
  (table) => [index("device_commands_device_status_idx").on(table.deviceId, table.status)]
);
