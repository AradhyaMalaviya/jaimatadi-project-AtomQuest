-- AlterTable
ALTER TABLE "User" ADD COLUMN     "entraObjectId" TEXT;

-- AlterTable
ALTER TABLE "CheckIn" ADD COLUMN     "isLate" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "reviewedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "AuthSession" (
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "AuthSession_pkey" PRIMARY KEY ("tokenHash")
);

-- CreateTable
CREATE TABLE "PerformanceCycle" (
    "name" TEXT NOT NULL,

    CONSTRAINT "PerformanceCycle_pkey" PRIMARY KEY ("name")
);

-- CreateTable
CREATE TABLE "CheckInWindow" (
    "cycle" TEXT NOT NULL,
    "quarter" "Quarter" NOT NULL,
    "opensAt" TIMESTAMP(3) NOT NULL,
    "closesAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CheckInWindow_pkey" PRIMARY KEY ("cycle","quarter")
);

-- CreateTable
CREATE TABLE "GoalTemplate" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "department" TEXT,
    "thrustArea" TEXT NOT NULL,
    "uom" TEXT NOT NULL,
    "baseline" DOUBLE PRECISION,
    "target" TEXT NOT NULL,
    "weightage" DOUBLE PRECISION NOT NULL,
    "isShared" BOOLEAN NOT NULL DEFAULT false,
    "isLowerBetter" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "GoalTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GoalSheetRevision" (
    "id" TEXT NOT NULL,
    "sheetId" TEXT NOT NULL,
    "archivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reason" TEXT NOT NULL,
    "snapshot" JSONB NOT NULL,

    CONSTRAINT "GoalSheetRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScheduledReport" (
    "period" TIMESTAMP(3) NOT NULL,
    "filename" TEXT NOT NULL,
    "content" TEXT NOT NULL,

    CONSTRAINT "ScheduledReport_pkey" PRIMARY KEY ("period")
);

-- CreateIndex
CREATE INDEX "AuthSession_userId_expiresAt_idx" ON "AuthSession"("userId", "expiresAt");

-- CreateIndex
CREATE INDEX "GoalSheetRevision_sheetId_archivedAt_idx" ON "GoalSheetRevision"("sheetId", "archivedAt");

-- CreateIndex
CREATE UNIQUE INDEX "User_entraObjectId_key" ON "User"("entraObjectId");

-- CreateIndex
CREATE INDEX "AuditEvent_timestamp_idx" ON "AuditEvent"("timestamp");

-- CreateIndex
CREATE INDEX "AuditEvent_targetId_timestamp_idx" ON "AuditEvent"("targetId", "timestamp");

-- AddForeignKey
ALTER TABLE "AuthSession" ADD CONSTRAINT "AuthSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Preserve cycle names from existing installations before enforcing the relation.
INSERT INTO "PerformanceCycle" ("name")
SELECT DISTINCT "cycle" FROM "GoalSheet"
ON CONFLICT DO NOTHING;
INSERT INTO "PerformanceCycle" ("name") VALUES ('2026 Annual') ON CONFLICT DO NOTHING;

-- AddForeignKey
ALTER TABLE "GoalSheet" ADD CONSTRAINT "GoalSheet_cycle_fkey" FOREIGN KEY ("cycle") REFERENCES "PerformanceCycle"("name") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CheckInWindow" ADD CONSTRAINT "CheckInWindow_cycle_fkey" FOREIGN KEY ("cycle") REFERENCES "PerformanceCycle"("name") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoalSheetRevision" ADD CONSTRAINT "GoalSheetRevision_sheetId_fkey" FOREIGN KEY ("sheetId") REFERENCES "GoalSheet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Keep audit records and approved snapshots append-only for runtime database users.
CREATE FUNCTION atomquest_reject_history_changes() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'AtomQuest history is append-only';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "AuditEvent_append_only"
BEFORE UPDATE OR DELETE OR TRUNCATE ON "AuditEvent"
FOR EACH STATEMENT EXECUTE FUNCTION atomquest_reject_history_changes();

CREATE TRIGGER "GoalSheetRevision_append_only"
BEFORE UPDATE OR DELETE OR TRUNCATE ON "GoalSheetRevision"
FOR EACH STATEMENT EXECUTE FUNCTION atomquest_reject_history_changes();
