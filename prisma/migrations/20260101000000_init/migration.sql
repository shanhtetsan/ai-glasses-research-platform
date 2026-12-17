-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- Required for gen_random_uuid() default values on every primary key.
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- CreateEnum
CREATE TYPE "event_type" AS ENUM ('AUDIO_STALE', 'AUDIO_DISCONNECTED', 'AUDIO_RECOVERED', 'MIC_LOSS', 'SPEAKER_STARVATION', 'CAMERA_STALE', 'CAMERA_RECOVERED', 'USER_TURN', 'AI_RESPONSE', 'YOLO_CHANGE', 'RESEARCHER_FLAG', 'CAMERA_FRAME_SAMPLE', 'HAND_DETECTED', 'HAND_LOST', 'HAND_TARGET_SELECTED', 'HAND_ALIGNED');

-- CreateEnum
CREATE TYPE "visual_asset_kind" AS ENUM ('rgb_keyframe', 'thermal_preview', 'thermal_matrix', 'rgb_clip', 'annotated_preview');

-- CreateTable
CREATE TABLE "participant" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "participant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "session" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "participant_id" UUID,
    "label" TEXT,
    "token" TEXT NOT NULL,
    "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ended_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "session_id" UUID NOT NULL,
    "label" TEXT,
    "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ended_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "test_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "turn" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "session_id" UUID NOT NULL,
    "test_id" UUID,
    "turn_index" INTEGER NOT NULL,
    "user_transcript" TEXT,
    "ai_transcript" TEXT,
    "user_turn_at" TIMESTAMPTZ(6),
    "ai_response_at" TIMESTAMPTZ(6),
    "latency_ms" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "turn_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "event" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "session_id" UUID NOT NULL,
    "test_id" UUID,
    "turn_id" UUID,
    "type" "event_type" NOT NULL,
    "occurred_at" TIMESTAMPTZ(6) NOT NULL,
    "fields" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "visual_asset" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "session_id" UUID NOT NULL,
    "event_id" UUID,
    "turn_id" UUID,
    "kind" "visual_asset_kind" NOT NULL,
    "blob_key" TEXT NOT NULL,
    "content_type" TEXT NOT NULL,
    "byte_size" INTEGER NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "sequence" INTEGER,
    "captured_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "visual_asset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audio_health_sample" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "session_id" UUID NOT NULL,
    "occurred_at" TIMESTAMPTZ(6) NOT NULL,
    "is_stale" BOOLEAN NOT NULL DEFAULT false,
    "is_connected" BOOLEAN NOT NULL DEFAULT true,
    "input_level" DOUBLE PRECISION,
    "output_level" DOUBLE PRECISION,
    "buffer_ms" DOUBLE PRECISION,
    "dropout_count" INTEGER,
    "raw" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audio_health_sample_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "device_health_sample" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "session_id" UUID NOT NULL,
    "occurred_at" TIMESTAMPTZ(6) NOT NULL,
    "battery_pct" DOUBLE PRECISION,
    "temperature_c" DOUBLE PRECISION,
    "wifi_rssi" DOUBLE PRECISION,
    "cpu_pct" DOUBLE PRECISION,
    "memory_mb" DOUBLE PRECISION,
    "raw" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "device_health_sample_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "perception_sample" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "session_id" UUID NOT NULL,
    "occurred_at" TIMESTAMPTZ(6) NOT NULL,
    "labels" JSONB NOT NULL DEFAULT '[]',
    "confidence" DOUBLE PRECISION,
    "raw" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "perception_sample_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hand_guidance_event" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "session_id" UUID NOT NULL,
    "occurred_at" TIMESTAMPTZ(6) NOT NULL,
    "type" TEXT NOT NULL,
    "fields" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hand_guidance_event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "research_annotation" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "turn_id" UUID NOT NULL,
    "outcome" TEXT,
    "category" TEXT,
    "contributing_factor" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "research_annotation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "participant_code_key" ON "participant"("code");

-- CreateIndex
CREATE UNIQUE INDEX "session_token_key" ON "session"("token");

-- CreateIndex
CREATE INDEX "session_ended_at_idx" ON "session"("ended_at");

-- CreateIndex
CREATE INDEX "test_session_id_idx" ON "test"("session_id");

-- CreateIndex
CREATE UNIQUE INDEX "turn_session_id_turn_index_key" ON "turn"("session_id", "turn_index");

-- CreateIndex
CREATE INDEX "event_session_id_occurred_at_idx" ON "event"("session_id", "occurred_at");

-- CreateIndex
CREATE INDEX "event_session_id_type_idx" ON "event"("session_id", "type");

-- CreateIndex
CREATE UNIQUE INDEX "visual_asset_blob_key_key" ON "visual_asset"("blob_key");

-- CreateIndex
CREATE INDEX "visual_asset_session_id_captured_at_idx" ON "visual_asset"("session_id", "captured_at");

-- CreateIndex
CREATE INDEX "visual_asset_turn_id_idx" ON "visual_asset"("turn_id");

-- CreateIndex
CREATE INDEX "audio_health_sample_session_id_occurred_at_idx" ON "audio_health_sample"("session_id", "occurred_at");

-- CreateIndex
CREATE INDEX "device_health_sample_session_id_occurred_at_idx" ON "device_health_sample"("session_id", "occurred_at");

-- CreateIndex
CREATE INDEX "perception_sample_session_id_occurred_at_idx" ON "perception_sample"("session_id", "occurred_at");

-- CreateIndex
CREATE INDEX "hand_guidance_event_session_id_occurred_at_idx" ON "hand_guidance_event"("session_id", "occurred_at");

-- CreateIndex
CREATE UNIQUE INDEX "research_annotation_turn_id_key" ON "research_annotation"("turn_id");

-- AddForeignKey
ALTER TABLE "session" ADD CONSTRAINT "session_participant_id_fkey" FOREIGN KEY ("participant_id") REFERENCES "participant"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test" ADD CONSTRAINT "test_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "session"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "turn" ADD CONSTRAINT "turn_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "session"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "turn" ADD CONSTRAINT "turn_test_id_fkey" FOREIGN KEY ("test_id") REFERENCES "test"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event" ADD CONSTRAINT "event_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "session"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event" ADD CONSTRAINT "event_test_id_fkey" FOREIGN KEY ("test_id") REFERENCES "test"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event" ADD CONSTRAINT "event_turn_id_fkey" FOREIGN KEY ("turn_id") REFERENCES "turn"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "visual_asset" ADD CONSTRAINT "visual_asset_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "session"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "visual_asset" ADD CONSTRAINT "visual_asset_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "visual_asset" ADD CONSTRAINT "visual_asset_turn_id_fkey" FOREIGN KEY ("turn_id") REFERENCES "turn"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audio_health_sample" ADD CONSTRAINT "audio_health_sample_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "session"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "device_health_sample" ADD CONSTRAINT "device_health_sample_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "session"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "perception_sample" ADD CONSTRAINT "perception_sample_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "session"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hand_guidance_event" ADD CONSTRAINT "hand_guidance_event_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "session"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "research_annotation" ADD CONSTRAINT "research_annotation_turn_id_fkey" FOREIGN KEY ("turn_id") REFERENCES "turn"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

