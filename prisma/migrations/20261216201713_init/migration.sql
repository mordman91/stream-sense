-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "password" TEXT,
    "monthlyBudget" INTEGER NOT NULL DEFAULT 5000,
    "maxServices" INTEGER NOT NULL DEFAULT 2,
    "adFreeOnly" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "traktAccessToken" TEXT,
    "traktRefreshToken" TEXT,
    "traktTokenExpiry" TEXT,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subscription" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "service" TEXT NOT NULL,
    "planTier" TEXT NOT NULL DEFAULT 'STANDARD',
    "monthlyPrice" INTEGER NOT NULL,
    "renewalDate" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',

    CONSTRAINT "Subscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Title" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'SHOW',
    "posterColor" TEXT NOT NULL DEFAULT '#1a1a2e',
    "description" TEXT,
    "genres" TEXT,
    "service" TEXT NOT NULL,
    "planTier" TEXT NOT NULL DEFAULT 'STANDARD',
    "planTierNote" TEXT,
    "status" TEXT NOT NULL DEFAULT 'COMPLETE',
    "cadence" TEXT NOT NULL DEFAULT 'BINGE_DROP',
    "season" INTEGER,
    "premiereDate" TEXT,
    "bingeReadyDate" TEXT,
    "leavingDate" TEXT,

    CONSTRAINT "Title_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WatchlistItem" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "titleId" TEXT NOT NULL,
    "priority" TEXT NOT NULL DEFAULT 'CAN_WAIT',
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WatchlistItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RotationMonth" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "yearMonth" INTEGER NOT NULL,
    "servicesJson" TEXT NOT NULL,
    "titlesJson" TEXT NOT NULL,
    "totalCents" INTEGER NOT NULL,
    "actionJson" TEXT NOT NULL DEFAULT '{"cancel":[],"subscribe":[]}',
    "savingsCents" INTEGER NOT NULL DEFAULT 0,
    "note" TEXT,

    CONSTRAINT "RotationMonth_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SavingsSummary" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "currentMonthlyCents" INTEGER NOT NULL DEFAULT 0,
    "optimizedMonthlyCents" INTEGER NOT NULL DEFAULT 0,
    "lifetimeCents" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "SavingsSummary_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_userId_service_key" ON "Subscription"("userId", "service");

-- CreateIndex
CREATE UNIQUE INDEX "Title_slug_key" ON "Title"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "WatchlistItem_userId_titleId_key" ON "WatchlistItem"("userId", "titleId");

-- CreateIndex
CREATE UNIQUE INDEX "RotationMonth_userId_yearMonth_key" ON "RotationMonth"("userId", "yearMonth");

-- CreateIndex
CREATE UNIQUE INDEX "SavingsSummary_userId_key" ON "SavingsSummary"("userId");

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WatchlistItem" ADD CONSTRAINT "WatchlistItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WatchlistItem" ADD CONSTRAINT "WatchlistItem_titleId_fkey" FOREIGN KEY ("titleId") REFERENCES "Title"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RotationMonth" ADD CONSTRAINT "RotationMonth_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavingsSummary" ADD CONSTRAINT "SavingsSummary_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
