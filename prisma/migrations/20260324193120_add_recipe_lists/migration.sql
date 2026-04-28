-- CreateTable
CREATE TABLE "RecipeList" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "RecipeList_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RecipeListItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "listId" TEXT NOT NULL,
    "reviewId" TEXT NOT NULL,
    "addedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RecipeListItem_listId_fkey" FOREIGN KEY ("listId") REFERENCES "RecipeList" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "RecipeListItem_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "Review" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "RecipeList_userId_idx" ON "RecipeList"("userId");

-- CreateIndex
CREATE INDEX "RecipeListItem_listId_idx" ON "RecipeListItem"("listId");

-- CreateIndex
CREATE INDEX "RecipeListItem_reviewId_idx" ON "RecipeListItem"("reviewId");

-- CreateIndex
CREATE UNIQUE INDEX "RecipeListItem_listId_reviewId_key" ON "RecipeListItem"("listId", "reviewId");
