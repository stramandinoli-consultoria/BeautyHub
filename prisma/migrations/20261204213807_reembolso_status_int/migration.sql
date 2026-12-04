/*
  Warnings:

  - The `status` column on the `refund_requests` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- AlterTable
ALTER TABLE "refund_requests" DROP COLUMN "status",
ADD COLUMN     "status" SMALLINT DEFAULT 0;
