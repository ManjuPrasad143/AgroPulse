CREATE TABLE "FarmerAssistantExchange" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "locale" TEXT NOT NULL DEFAULT 'en',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FarmerAssistantExchange_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "FarmerAssistantExchange_userId_createdAt_idx"
    ON "FarmerAssistantExchange"("userId", "createdAt");

ALTER TABLE "FarmerAssistantExchange"
    ADD CONSTRAINT "FarmerAssistantExchange_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
