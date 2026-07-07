-- AlterTable
ALTER TABLE "interventions" ADD COLUMN     "signatureUrl" TEXT;

-- CreateTable
CREATE TABLE "intervention_photos" (
    "id" TEXT NOT NULL,
    "interventionId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "uploadedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "intervention_photos_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "intervention_photos" ADD CONSTRAINT "intervention_photos_interventionId_fkey" FOREIGN KEY ("interventionId") REFERENCES "interventions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
