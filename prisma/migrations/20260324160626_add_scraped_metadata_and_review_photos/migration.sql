-- AlterTable
ALTER TABLE "Recipe" ADD COLUMN "ingredientsJson" TEXT;
ALTER TABLE "Recipe" ADD COLUMN "scrapedAt" DATETIME;
ALTER TABLE "Recipe" ADD COLUMN "scrapedAuthor" TEXT;
ALTER TABLE "Recipe" ADD COLUMN "scrapedCookTime" TEXT;
ALTER TABLE "Recipe" ADD COLUMN "scrapedSource" TEXT;
ALTER TABLE "Recipe" ADD COLUMN "scrapedTitle" TEXT;

-- CreateTable
CREATE TABLE "ReviewPhoto" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "reviewId" TEXT NOT NULL,
    "imagePath" TEXT NOT NULL,
    "caption" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReviewPhoto_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "Review" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
