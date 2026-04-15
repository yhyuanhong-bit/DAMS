-- CreateTable
CREATE TABLE "Organization" (
    "id" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "parentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Dictionary" (
    "id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "standardVal" TEXT NOT NULL,
    "aliasVals" TEXT[],
    "autoMap" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Dictionary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DataCenter" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "factory" TEXT,
    "building" TEXT,
    "floor" TEXT,
    "ownerUnitCode" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'operational',
    "thermalEfficiency" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "networkLoad" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DataCenter_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Server" (
    "sn" TEXT NOT NULL,
    "assetTag" TEXT,
    "brand" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "mgmtIp" TEXT,
    "dataCenterId" TEXT,
    "subGroup" TEXT NOT NULL,
    "businessGroup" TEXT NOT NULL,
    "businessDivision" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "uploaderUnitCode" TEXT NOT NULL,
    "lastModifiedBy" TEXT,
    "sanitized" BOOLEAN NOT NULL DEFAULT false,
    "cpuModel" TEXT,
    "cpuCores" INTEGER,
    "cpuThreads" INTEGER,
    "cpuClockGhz" DOUBLE PRECISION,
    "cpuUtilization" DOUBLE PRECISION,
    "memoryTotalTb" DOUBLE PRECISION,
    "memoryType" TEXT,
    "memoryModules" TEXT,
    "memoryUtilization" DOUBLE PRECISION,
    "storageTotalTb" DOUBLE PRECISION,
    "storageType" TEXT,
    "storageRaidConfig" TEXT,
    "networkInterfaces" JSONB,
    "originalData" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Server_pkey" PRIMARY KEY ("sn")
);

-- CreateTable
CREATE TABLE "LifecycleEvent" (
    "id" TEXT NOT NULL,
    "serverId" TEXT NOT NULL,
    "event" TEXT NOT NULL,
    "actor" TEXT NOT NULL,
    "detail" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LifecycleEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "orgCode" TEXT NOT NULL,
    "clearanceLevel" INTEGER NOT NULL DEFAULT 1,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AliasRequest" (
    "id" TEXT NOT NULL,
    "proposedAlias" TEXT NOT NULL,
    "targetStandard" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "requestor" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "reviewedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AliasRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StagingRow" (
    "id" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "assetId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "sourceAlias" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ready',
    "correctedValue" TEXT,
    "originalValue" TEXT,
    "matchConfidence" DOUBLE PRECISION,
    "suggestedMatch" TEXT,
    "committed" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StagingRow_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT,
    "actor" TEXT NOT NULL,
    "detail" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Organization_code_key" ON "Organization"("code");

-- CreateIndex
CREATE INDEX "Organization_parentId_idx" ON "Organization"("parentId");

-- CreateIndex
CREATE INDEX "Organization_level_idx" ON "Organization"("level");

-- CreateIndex
CREATE INDEX "Dictionary_category_idx" ON "Dictionary"("category");

-- CreateIndex
CREATE UNIQUE INDEX "Dictionary_category_standardVal_key" ON "Dictionary"("category", "standardVal");

-- CreateIndex
CREATE UNIQUE INDEX "DataCenter_name_key" ON "DataCenter"("name");

-- CreateIndex
CREATE INDEX "DataCenter_status_idx" ON "DataCenter"("status");

-- CreateIndex
CREATE INDEX "DataCenter_ownerUnitCode_idx" ON "DataCenter"("ownerUnitCode");

-- CreateIndex
CREATE INDEX "Server_status_idx" ON "Server"("status");

-- CreateIndex
CREATE INDEX "Server_dataCenterId_idx" ON "Server"("dataCenterId");

-- CreateIndex
CREATE INDEX "Server_businessGroup_idx" ON "Server"("businessGroup");

-- CreateIndex
CREATE INDEX "Server_uploaderUnitCode_idx" ON "Server"("uploaderUnitCode");

-- CreateIndex
CREATE INDEX "LifecycleEvent_serverId_idx" ON "LifecycleEvent"("serverId");

-- CreateIndex
CREATE INDEX "LifecycleEvent_createdAt_idx" ON "LifecycleEvent"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE INDEX "User_orgCode_idx" ON "User"("orgCode");

-- CreateIndex
CREATE INDEX "AliasRequest_status_idx" ON "AliasRequest"("status");

-- CreateIndex
CREATE INDEX "StagingRow_batchId_idx" ON "StagingRow"("batchId");

-- CreateIndex
CREATE INDEX "StagingRow_status_idx" ON "StagingRow"("status");

-- CreateIndex
CREATE INDEX "AuditLog_entity_entityId_idx" ON "AuditLog"("entity", "entityId");

-- CreateIndex
CREATE INDEX "AuditLog_actor_idx" ON "AuditLog"("actor");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- AddForeignKey
ALTER TABLE "Organization" ADD CONSTRAINT "Organization_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DataCenter" ADD CONSTRAINT "DataCenter_ownerUnitCode_fkey" FOREIGN KEY ("ownerUnitCode") REFERENCES "Organization"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Server" ADD CONSTRAINT "Server_dataCenterId_fkey" FOREIGN KEY ("dataCenterId") REFERENCES "DataCenter"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LifecycleEvent" ADD CONSTRAINT "LifecycleEvent_serverId_fkey" FOREIGN KEY ("serverId") REFERENCES "Server"("sn") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_orgCode_fkey" FOREIGN KEY ("orgCode") REFERENCES "Organization"("code") ON DELETE RESTRICT ON UPDATE CASCADE;
