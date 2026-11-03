import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "students" ADD COLUMN "failed_logins" numeric DEFAULT 0;
  ALTER TABLE "students" ADD COLUMN "locked_until" timestamp(3) with time zone;
  ALTER TABLE "_students_v" ADD COLUMN "version_failed_logins" numeric DEFAULT 0;
  ALTER TABLE "_students_v" ADD COLUMN "version_locked_until" timestamp(3) with time zone;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "students" DROP COLUMN "failed_logins";
  ALTER TABLE "students" DROP COLUMN "locked_until";
  ALTER TABLE "_students_v" DROP COLUMN "version_failed_logins";
  ALTER TABLE "_students_v" DROP COLUMN "version_locked_until";`)
}
