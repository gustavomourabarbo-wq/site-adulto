-- ==============================================================================
-- NOIRVÉ — Script SQL para Cloudflare D1 (SQLite)
-- Execute via Wrangler: npx wrangler d1 execute noirve-db --remote --file=sql/002_init_d1.sql
-- Ou cole no Console SQL do Cloudflare D1 Dashboard.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL UNIQUE,
    "passwordHash" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'FREE',
    "emailVerifiedAt" DATETIME,
    "ageVerifiedAt" DATETIME,
    "isDeleted" BOOLEAN NOT NULL DEFAULT false,
    "deletedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "Session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL UNIQUE,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "expiresAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "Session_userId_idx" ON "Session"("userId");

CREATE TABLE IF NOT EXISTS "VerificationToken" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL UNIQUE,
    "expiresAt" DATETIME NOT NULL,
    "usedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "VerificationToken_userId_idx" ON "VerificationToken"("userId");

CREATE TABLE IF NOT EXISTS "Plan" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL UNIQUE,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "monthlyPriceCents" INTEGER NOT NULL,
    "annualPriceCents" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "tierLevel" INTEGER NOT NULL,
    "trialDays" INTEGER NOT NULL DEFAULT 0,
    "featuresJson" TEXT NOT NULL DEFAULT '[]',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "Coupon" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL UNIQUE,
    "discountPercent" INTEGER NOT NULL,
    "maxUses" INTEGER,
    "currentUses" INTEGER NOT NULL DEFAULT 0,
    "validFrom" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validUntil" DATETIME,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "Subscription" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "gatewayProvider" TEXT NOT NULL,
    "gatewaySubscriptionId" TEXT UNIQUE,
    "billingCycle" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "currentPeriodStart" DATETIME,
    "currentPeriodEnd" DATETIME,
    "cancelAtPeriodEnd" BOOLEAN NOT NULL DEFAULT false,
    "canceledAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY ("planId") REFERENCES "Plan"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "Subscription_userId_status_idx" ON "Subscription"("userId", "status");

CREATE TABLE IF NOT EXISTS "Payment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "subscriptionId" TEXT,
    "couponId" TEXT,
    "gatewayProvider" TEXT NOT NULL,
    "gatewayTransactionId" TEXT UNIQUE,
    "amountCents" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "paidAt" DATETIME,
    "refundedAt" DATETIME,
    "metadataJson" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY ("subscriptionId") REFERENCES "Subscription"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    FOREIGN KEY ("couponId") REFERENCES "Coupon"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "Payment_userId_idx" ON "Payment"("userId");
CREATE INDEX IF NOT EXISTS "Payment_status_idx" ON "Payment"("status");

CREATE TABLE IF NOT EXISTS "WebhookEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "provider" TEXT NOT NULL,
    "eventId" TEXT NOT NULL UNIQUE,
    "eventType" TEXT NOT NULL,
    "payloadJson" TEXT NOT NULL,
    "signatureValid" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'RECEIVED',
    "errorMessage" TEXT,
    "processedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "Category" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL UNIQUE,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS "Video" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL UNIQUE,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "tagsJson" TEXT NOT NULL DEFAULT '[]',
    "thumbnailUrl" TEXT NOT NULL,
    "previewUrl" TEXT,
    "storageProvider" TEXT NOT NULL DEFAULT 'local',
    "externalVideoId" TEXT NOT NULL,
    "durationSeconds" INTEGER NOT NULL,
    "resolution" TEXT NOT NULL DEFAULT '1080p',
    "producerName" TEXT NOT NULL,
    "requiredTier" TEXT NOT NULL DEFAULT 'BASIC',
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isExclusive" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'PUBLISHED',
    "viewsCount" INTEGER NOT NULL DEFAULT 0,
    "publishedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "Video_status_publishedAt_idx" ON "Video"("status", "publishedAt");
CREATE INDEX IF NOT EXISTS "Video_categoryId_idx" ON "Video"("categoryId");

CREATE TABLE IF NOT EXISTS "WatchHistory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "videoId" TEXT NOT NULL,
    "progressSeconds" INTEGER NOT NULL DEFAULT 0,
    "watchedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    FOREIGN KEY ("videoId") REFERENCES "Video"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "WatchHistory_userId_videoId_key" ON "WatchHistory"("userId", "videoId");

CREATE TABLE IF NOT EXISTS "ContentImportJob" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sourceType" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "submittedById" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING_REVIEW',
    "extractedTitle" TEXT NOT NULL,
    "extractedDescription" TEXT NOT NULL DEFAULT '',
    "extractedThumbnail" TEXT NOT NULL DEFAULT '',
    "extractedDurationSec" INTEGER NOT NULL DEFAULT 0,
    "extractedResolution" TEXT NOT NULL DEFAULT '1080p',
    "producerName" TEXT NOT NULL,
    "licenseType" TEXT NOT NULL,
    "licenseDocumentRef" TEXT NOT NULL,
    "rightsHolderName" TEXT NOT NULL,
    "rightsVerifiedByAdminId" TEXT,
    "rightsVerifiedAt" DATETIME,
    "rejectionReason" TEXT,
    "createdVideoId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("submittedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY ("rightsVerifiedByAdminId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "PerformerRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "videoId" TEXT NOT NULL,
    "stageName" TEXT NOT NULL,
    "legalNameEncrypted" TEXT NOT NULL,
    "documentType" TEXT NOT NULL,
    "birthDateVerified" BOOLEAN NOT NULL DEFAULT true,
    "consentSignedAt" DATETIME NOT NULL,
    "recordReference2257" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("videoId") REFERENCES "Video"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "ContentReport" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "videoId" TEXT NOT NULL,
    "reporterEmail" TEXT NOT NULL,
    "reporterUserId" TEXT,
    "reason" TEXT NOT NULL,
    "details" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "resolvedById" TEXT,
    "resolvedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("videoId") REFERENCES "Video"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE IF NOT EXISTS "AuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "actorUserId" TEXT,
    "action" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT,
    "ipAddress" TEXT,
    "detailsJson" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

CREATE TABLE IF NOT EXISTS "SiteSetting" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "value" TEXT NOT NULL,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Dados iniciais obrigatórios (Planos + Categorias + Usuário Admin + Cupom)
INSERT OR IGNORE INTO "Plan" ("id", "slug", "name", "description", "monthlyPriceCents", "annualPriceCents", "currency", "tierLevel", "trialDays", "featuresJson", "isActive", "sortOrder") VALUES
  ('plan_basic', 'basic', 'BASIC', 'Acesso essencial ao catálogo selecionado em Full HD 1080p.', 990, 9900, 'USD', 1, 0, '["Catálogo Basic em Full HD 1080p","Streaming HLS adaptativo com URLs protegidas","Histórico de visualização sincronizado","Suporte multi-dispositivo (1 tela)"]', 1, 1),
  ('plan_premium', 'premium', 'PREMIUM', 'Experiência completa com lançamentos semanais, séries exclusivas e 4K.', 1990, 19900, 'USD', 2, 0, '["Todo o catálogo Basic + lançamentos Premium","Qualidade Ultra HD 4K quando disponível","Acesso antecipado a coleções exclusivas","Até 2 telas simultâneas"]', 1, 2),
  ('plan_vip', 'vip', 'VIP', 'Coleção Noirvé Originals completa, bastidores, 4K HDR e prioridade.', 2990, 29900, 'USD', 3, 0, '["Acesso total irrestrito (Basic + Premium + VIP Originals)","Ultra HD 4K sem limites de bitrate","Bastidores e versões estendidas do diretor","Até 4 telas simultâneas + suporte prioritário"]', 1, 3);

INSERT OR IGNORE INTO "Category" ("id", "slug", "name", "description", "sortOrder") VALUES
  ('cat_originals', 'originals', 'Noirvé Originals', 'Produções autorais em cinema 4K', 1),
  ('cat_cinematic', 'cinematic', 'Cinematográfico', 'Narrativas íntimas com direção de arte', 2),
  ('cat_after_hours', 'after-hours', 'After Hours', 'Ensaios noturnos e atmosfera urbana', 3),
  ('cat_couples', 'couples', 'Casais', 'Conexão autêntica e química real', 4),
  ('cat_solo_art', 'solo-art', 'Solo & Estética', 'Iluminação editorial e retratos', 5),
  ('cat_backstage', 'backstage', 'Bastidores VIP', 'Making-of e entrevistas exclusivas', 6);

INSERT OR IGNORE INTO "Coupon" ("id", "code", "discountPercent", "maxUses", "isActive") VALUES
  ('coup_noirve20', 'NOIRVE20', 20, 500, 1);
