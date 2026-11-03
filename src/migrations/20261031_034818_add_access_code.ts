import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "students" ADD COLUMN "access_code" varchar;
  ALTER TABLE "_students_v" ADD COLUMN "version_access_code" varchar;
  CREATE UNIQUE INDEX "students_access_code_idx" ON "students" USING btree ("access_code");
  CREATE INDEX "_students_v_version_version_access_code_idx" ON "_students_v" USING btree ("version_access_code");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "students_access_code_idx";
  DROP INDEX "_students_v_version_version_access_code_idx";
  ALTER TABLE "students" DROP COLUMN "access_code";
  ALTER TABLE "_students_v" DROP COLUMN "version_access_code";`)
}
