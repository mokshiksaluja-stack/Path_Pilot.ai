ALTER TABLE "roadmaps"
ADD COLUMN "agentTrace" JSONB;

ALTER TABLE "milestones"
ADD COLUMN "notes" JSONB,
ADD COLUMN "notesGeneratedAt" TIMESTAMP(3);

ALTER TABLE "daily_tasks"
ADD COLUMN "documentationUrl" TEXT,
ADD COLUMN "documentationTitle" TEXT,
ADD COLUMN "videoUrl" TEXT,
ADD COLUMN "videoTitle" TEXT;
