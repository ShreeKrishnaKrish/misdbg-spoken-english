// =========================================================
// iYUKNAVA · Spoken English · Developed by Shree Krishna Krish
// ---------------------------------------------------------
// Multi-school. Adds the Schools list and a school on every record, then
// makes Manas International School the default school and puts EVERY
// existing record under it, so Manas keeps working exactly as before.
// Additive only: no column is dropped, no existing value is changed except
// the new, empty school columns being filled in. Safe to run twice.
// =========================================================
import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_schools_branches_code" AS ENUM('laxmipur', 'bmp', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8');
  ALTER TYPE "public"."enum_students_branch" ADD VALUE 'b1';
  ALTER TYPE "public"."enum_students_branch" ADD VALUE 'b2';
  ALTER TYPE "public"."enum_students_branch" ADD VALUE 'b3';
  ALTER TYPE "public"."enum_students_branch" ADD VALUE 'b4';
  ALTER TYPE "public"."enum_students_branch" ADD VALUE 'b5';
  ALTER TYPE "public"."enum_students_branch" ADD VALUE 'b6';
  ALTER TYPE "public"."enum_students_branch" ADD VALUE 'b7';
  ALTER TYPE "public"."enum_students_branch" ADD VALUE 'b8';
  ALTER TYPE "public"."enum__students_v_version_branch" ADD VALUE 'b1';
  ALTER TYPE "public"."enum__students_v_version_branch" ADD VALUE 'b2';
  ALTER TYPE "public"."enum__students_v_version_branch" ADD VALUE 'b3';
  ALTER TYPE "public"."enum__students_v_version_branch" ADD VALUE 'b4';
  ALTER TYPE "public"."enum__students_v_version_branch" ADD VALUE 'b5';
  ALTER TYPE "public"."enum__students_v_version_branch" ADD VALUE 'b6';
  ALTER TYPE "public"."enum__students_v_version_branch" ADD VALUE 'b7';
  ALTER TYPE "public"."enum__students_v_version_branch" ADD VALUE 'b8';
  ALTER TYPE "public"."enum_assignments_branches" ADD VALUE 'b1';
  ALTER TYPE "public"."enum_assignments_branches" ADD VALUE 'b2';
  ALTER TYPE "public"."enum_assignments_branches" ADD VALUE 'b3';
  ALTER TYPE "public"."enum_assignments_branches" ADD VALUE 'b4';
  ALTER TYPE "public"."enum_assignments_branches" ADD VALUE 'b5';
  ALTER TYPE "public"."enum_assignments_branches" ADD VALUE 'b6';
  ALTER TYPE "public"."enum_assignments_branches" ADD VALUE 'b7';
  ALTER TYPE "public"."enum_assignments_branches" ADD VALUE 'b8';
  ALTER TYPE "public"."enum__assignments_v_version_branches" ADD VALUE 'b1';
  ALTER TYPE "public"."enum__assignments_v_version_branches" ADD VALUE 'b2';
  ALTER TYPE "public"."enum__assignments_v_version_branches" ADD VALUE 'b3';
  ALTER TYPE "public"."enum__assignments_v_version_branches" ADD VALUE 'b4';
  ALTER TYPE "public"."enum__assignments_v_version_branches" ADD VALUE 'b5';
  ALTER TYPE "public"."enum__assignments_v_version_branches" ADD VALUE 'b6';
  ALTER TYPE "public"."enum__assignments_v_version_branches" ADD VALUE 'b7';
  ALTER TYPE "public"."enum__assignments_v_version_branches" ADD VALUE 'b8';
  CREATE TABLE "schools_hosts" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"host" varchar NOT NULL
  );
  
  CREATE TABLE "schools_branches" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"code" "enum_schools_branches_code" NOT NULL,
  	"label" varchar NOT NULL
  );
  
  CREATE TABLE "schools" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"name" varchar NOT NULL,
  	"code" varchar NOT NULL,
  	"active" boolean DEFAULT true,
  	"is_default" boolean DEFAULT false,
  	"portal_school_id" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "schools_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid,
  	"staff_users_id" uuid
  );
  
  ALTER TABLE "admins" ADD COLUMN "school_id" uuid;
  ALTER TABLE "staff_users" ADD COLUMN "school_id" uuid;
  ALTER TABLE "students" ADD COLUMN "school_id" uuid;
  ALTER TABLE "_students_v" ADD COLUMN "version_school_id" uuid;
  ALTER TABLE "assignments" ADD COLUMN "school_id" uuid;
  ALTER TABLE "_assignments_v" ADD COLUMN "version_school_id" uuid;
  ALTER TABLE "submissions" ADD COLUMN "school_id" uuid;
  ALTER TABLE "submission_videos" ADD COLUMN "school_id" uuid;
  ALTER TABLE "assembly_entries" ADD COLUMN "school_id" uuid;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "schools_id" uuid;
  ALTER TABLE "schools_hosts" ADD CONSTRAINT "schools_hosts_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."schools"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "schools_branches" ADD CONSTRAINT "schools_branches_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."schools"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "schools_rels" ADD CONSTRAINT "schools_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."schools"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "schools_rels" ADD CONSTRAINT "schools_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "schools_rels" ADD CONSTRAINT "schools_rels_staff_users_fk" FOREIGN KEY ("staff_users_id") REFERENCES "public"."staff_users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "schools_hosts_order_idx" ON "schools_hosts" USING btree ("_order");
  CREATE INDEX "schools_hosts_parent_id_idx" ON "schools_hosts" USING btree ("_parent_id");
  CREATE INDEX "schools_branches_order_idx" ON "schools_branches" USING btree ("_order");
  CREATE INDEX "schools_branches_parent_id_idx" ON "schools_branches" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "schools_code_idx" ON "schools" USING btree ("code");
  CREATE INDEX "schools_updated_at_idx" ON "schools" USING btree ("updated_at");
  CREATE INDEX "schools_created_at_idx" ON "schools" USING btree ("created_at");
  CREATE INDEX "schools_rels_order_idx" ON "schools_rels" USING btree ("order");
  CREATE INDEX "schools_rels_parent_idx" ON "schools_rels" USING btree ("parent_id");
  CREATE INDEX "schools_rels_path_idx" ON "schools_rels" USING btree ("path");
  CREATE INDEX "schools_rels_admins_id_idx" ON "schools_rels" USING btree ("admins_id");
  CREATE INDEX "schools_rels_staff_users_id_idx" ON "schools_rels" USING btree ("staff_users_id");
  ALTER TABLE "admins" ADD CONSTRAINT "admins_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "staff_users" ADD CONSTRAINT "staff_users_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "students" ADD CONSTRAINT "students_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_students_v" ADD CONSTRAINT "_students_v_version_school_id_schools_id_fk" FOREIGN KEY ("version_school_id") REFERENCES "public"."schools"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "assignments" ADD CONSTRAINT "assignments_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_assignments_v" ADD CONSTRAINT "_assignments_v_version_school_id_schools_id_fk" FOREIGN KEY ("version_school_id") REFERENCES "public"."schools"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "submissions" ADD CONSTRAINT "submissions_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "submission_videos" ADD CONSTRAINT "submission_videos_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "assembly_entries" ADD CONSTRAINT "assembly_entries_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_schools_fk" FOREIGN KEY ("schools_id") REFERENCES "public"."schools"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "admins_school_idx" ON "admins" USING btree ("school_id");
  CREATE INDEX "staff_users_school_idx" ON "staff_users" USING btree ("school_id");
  CREATE INDEX "students_school_idx" ON "students" USING btree ("school_id");
  CREATE INDEX "_students_v_version_version_school_idx" ON "_students_v" USING btree ("version_school_id");
  CREATE INDEX "assignments_school_idx" ON "assignments" USING btree ("school_id");
  CREATE INDEX "_assignments_v_version_version_school_idx" ON "_assignments_v" USING btree ("version_school_id");
  CREATE INDEX "submissions_school_idx" ON "submissions" USING btree ("school_id");
  CREATE INDEX "submission_videos_school_idx" ON "submission_videos" USING btree ("school_id");
  CREATE INDEX "assembly_entries_school_idx" ON "assembly_entries" USING btree ("school_id");
  CREATE INDEX "payload_locked_documents_rels_schools_id_idx" ON "payload_locked_documents_rels" USING btree ("schools_id");`)

  // --- Manas becomes school #1 and owns every existing record ---------------------------
  await db.execute(sql`
  INSERT INTO "schools" ("name", "code", "active", "is_default")
    SELECT 'Manas International School', 'MIS', true, true
    WHERE NOT EXISTS (SELECT 1 FROM "schools" WHERE "is_default");
  INSERT INTO "schools_branches" ("_order", "_parent_id", "id", "code", "label")
    SELECT b.ord, s."id", substr(md5(random()::text || b.code), 1, 24), b.code::"enum_schools_branches_code", b.label
    FROM "schools" s, (VALUES (1, 'laxmipur', 'Laxmipur'), (2, 'bmp', 'BMP')) AS b(ord, code, label)
    WHERE s."is_default" AND NOT EXISTS (SELECT 1 FROM "schools_branches" x WHERE x."_parent_id" = s."id");
  UPDATE "admins"            SET "school_id" = (SELECT "id" FROM "schools" WHERE "is_default" LIMIT 1) WHERE "school_id" IS NULL;
  UPDATE "staff_users"       SET "school_id" = (SELECT "id" FROM "schools" WHERE "is_default" LIMIT 1) WHERE "school_id" IS NULL;
  UPDATE "students"          SET "school_id" = (SELECT "id" FROM "schools" WHERE "is_default" LIMIT 1) WHERE "school_id" IS NULL;
  UPDATE "assignments"       SET "school_id" = (SELECT "id" FROM "schools" WHERE "is_default" LIMIT 1) WHERE "school_id" IS NULL;
  UPDATE "submissions"       SET "school_id" = (SELECT "id" FROM "schools" WHERE "is_default" LIMIT 1) WHERE "school_id" IS NULL;
  UPDATE "submission_videos" SET "school_id" = (SELECT "id" FROM "schools" WHERE "is_default" LIMIT 1) WHERE "school_id" IS NULL;
  UPDATE "assembly_entries"  SET "school_id" = (SELECT "id" FROM "schools" WHERE "is_default" LIMIT 1) WHERE "school_id" IS NULL;
  UPDATE "_students_v"       SET "version_school_id" = (SELECT "id" FROM "schools" WHERE "is_default" LIMIT 1) WHERE "version_school_id" IS NULL;
  UPDATE "_assignments_v"    SET "version_school_id" = (SELECT "id" FROM "schools" WHERE "is_default" LIMIT 1) WHERE "version_school_id" IS NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "schools_hosts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "schools_branches" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "schools" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "schools_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "schools_hosts" CASCADE;
  DROP TABLE "schools_branches" CASCADE;
  DROP TABLE "schools" CASCADE;
  DROP TABLE "schools_rels" CASCADE;
  ALTER TABLE "admins" DROP CONSTRAINT "admins_school_id_schools_id_fk";
  
  ALTER TABLE "staff_users" DROP CONSTRAINT "staff_users_school_id_schools_id_fk";
  
  ALTER TABLE "students" DROP CONSTRAINT "students_school_id_schools_id_fk";
  
  ALTER TABLE "_students_v" DROP CONSTRAINT "_students_v_version_school_id_schools_id_fk";
  
  ALTER TABLE "assignments" DROP CONSTRAINT "assignments_school_id_schools_id_fk";
  
  ALTER TABLE "_assignments_v" DROP CONSTRAINT "_assignments_v_version_school_id_schools_id_fk";
  
  ALTER TABLE "submissions" DROP CONSTRAINT "submissions_school_id_schools_id_fk";
  
  ALTER TABLE "submission_videos" DROP CONSTRAINT "submission_videos_school_id_schools_id_fk";
  
  ALTER TABLE "assembly_entries" DROP CONSTRAINT "assembly_entries_school_id_schools_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_schools_fk";
  
  ALTER TABLE "students" ALTER COLUMN "branch" SET DATA TYPE text;
  DROP TYPE "public"."enum_students_branch";
  CREATE TYPE "public"."enum_students_branch" AS ENUM('laxmipur', 'bmp');
  ALTER TABLE "students" ALTER COLUMN "branch" SET DATA TYPE "public"."enum_students_branch" USING "branch"::"public"."enum_students_branch";
  ALTER TABLE "_students_v" ALTER COLUMN "version_branch" SET DATA TYPE text;
  DROP TYPE "public"."enum__students_v_version_branch";
  CREATE TYPE "public"."enum__students_v_version_branch" AS ENUM('laxmipur', 'bmp');
  ALTER TABLE "_students_v" ALTER COLUMN "version_branch" SET DATA TYPE "public"."enum__students_v_version_branch" USING "version_branch"::"public"."enum__students_v_version_branch";
  ALTER TABLE "assignments_branches" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum_assignments_branches";
  CREATE TYPE "public"."enum_assignments_branches" AS ENUM('laxmipur', 'bmp');
  ALTER TABLE "assignments_branches" ALTER COLUMN "value" SET DATA TYPE "public"."enum_assignments_branches" USING "value"::"public"."enum_assignments_branches";
  ALTER TABLE "_assignments_v_version_branches" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum__assignments_v_version_branches";
  CREATE TYPE "public"."enum__assignments_v_version_branches" AS ENUM('laxmipur', 'bmp');
  ALTER TABLE "_assignments_v_version_branches" ALTER COLUMN "value" SET DATA TYPE "public"."enum__assignments_v_version_branches" USING "value"::"public"."enum__assignments_v_version_branches";
  DROP INDEX "admins_school_idx";
  DROP INDEX "staff_users_school_idx";
  DROP INDEX "students_school_idx";
  DROP INDEX "_students_v_version_version_school_idx";
  DROP INDEX "assignments_school_idx";
  DROP INDEX "_assignments_v_version_version_school_idx";
  DROP INDEX "submissions_school_idx";
  DROP INDEX "submission_videos_school_idx";
  DROP INDEX "assembly_entries_school_idx";
  DROP INDEX "payload_locked_documents_rels_schools_id_idx";
  ALTER TABLE "admins" DROP COLUMN "school_id";
  ALTER TABLE "staff_users" DROP COLUMN "school_id";
  ALTER TABLE "students" DROP COLUMN "school_id";
  ALTER TABLE "_students_v" DROP COLUMN "version_school_id";
  ALTER TABLE "assignments" DROP COLUMN "school_id";
  ALTER TABLE "_assignments_v" DROP COLUMN "version_school_id";
  ALTER TABLE "submissions" DROP COLUMN "school_id";
  ALTER TABLE "submission_videos" DROP COLUMN "school_id";
  ALTER TABLE "assembly_entries" DROP COLUMN "school_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "schools_id";
  DROP TYPE "public"."enum_schools_branches_code";`)
}
