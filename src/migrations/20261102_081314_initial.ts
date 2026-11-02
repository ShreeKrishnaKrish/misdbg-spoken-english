import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_students_branch" AS ENUM('laxmipur', 'bmp');
  CREATE TYPE "public"."enum_students_class_name" AS ENUM('Nursery', 'LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10');
  CREATE TYPE "public"."enum__students_v_version_branch" AS ENUM('laxmipur', 'bmp');
  CREATE TYPE "public"."enum__students_v_version_class_name" AS ENUM('Nursery', 'LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10');
  CREATE TYPE "public"."enum_assignments_branches" AS ENUM('laxmipur', 'bmp');
  CREATE TYPE "public"."enum_assignments_classes" AS ENUM('Nursery', 'LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10');
  CREATE TYPE "public"."enum_assignments_status" AS ENUM('draft', 'published', 'closed');
  CREATE TYPE "public"."enum__assignments_v_version_branches" AS ENUM('laxmipur', 'bmp');
  CREATE TYPE "public"."enum__assignments_v_version_classes" AS ENUM('Nursery', 'LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10');
  CREATE TYPE "public"."enum__assignments_v_version_status" AS ENUM('draft', 'published', 'closed');
  CREATE TYPE "public"."enum_submissions_status" AS ENUM('submitted', 'accepted', 'rerecord', 'replaced');
  CREATE TYPE "public"."enum_payload_llm_instructions_entity_type" AS ENUM('collection', 'global');
  CREATE TABLE "admins_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "admins" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "admins_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid,
  	"staff_users_id" uuid
  );
  
  CREATE TABLE "staff_users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "staff_users" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"name" varchar NOT NULL,
  	"active" boolean DEFAULT true NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "staff_users_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid,
  	"staff_users_id" uuid
  );
  
  CREATE TABLE "students" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"name" varchar NOT NULL,
  	"admission_number" varchar NOT NULL,
  	"access_code" varchar,
  	"branch" "enum_students_branch" NOT NULL,
  	"class_name" "enum_students_class_name" NOT NULL,
  	"active" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "students_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid,
  	"staff_users_id" uuid
  );
  
  CREATE TABLE "_students_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"parent_id" uuid,
  	"version_name" varchar NOT NULL,
  	"version_admission_number" varchar NOT NULL,
  	"version_access_code" varchar,
  	"version_branch" "enum__students_v_version_branch" NOT NULL,
  	"version_class_name" "enum__students_v_version_class_name" NOT NULL,
  	"version_active" boolean DEFAULT true,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_students_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid,
  	"staff_users_id" uuid
  );
  
  CREATE TABLE "assignments_branches" (
  	"order" integer NOT NULL,
  	"parent_id" uuid NOT NULL,
  	"value" "enum_assignments_branches",
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL
  );
  
  CREATE TABLE "assignments_classes" (
  	"order" integer NOT NULL,
  	"parent_id" uuid NOT NULL,
  	"value" "enum_assignments_classes",
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL
  );
  
  CREATE TABLE "assignments_sentences" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "assignments" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"title" varchar NOT NULL,
  	"week_label" varchar,
  	"deadline" timestamp(3) with time zone,
  	"status" "enum_assignments_status" DEFAULT 'draft' NOT NULL,
  	"published_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "assignments_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid,
  	"staff_users_id" uuid
  );
  
  CREATE TABLE "_assignments_v_version_branches" (
  	"order" integer NOT NULL,
  	"parent_id" uuid NOT NULL,
  	"value" "enum__assignments_v_version_branches",
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL
  );
  
  CREATE TABLE "_assignments_v_version_classes" (
  	"order" integer NOT NULL,
  	"parent_id" uuid NOT NULL,
  	"value" "enum__assignments_v_version_classes",
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL
  );
  
  CREATE TABLE "_assignments_v_version_sentences" (
  	"_order" integer NOT NULL,
  	"_parent_id" uuid NOT NULL,
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"text" varchar NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_assignments_v" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"parent_id" uuid,
  	"version_title" varchar NOT NULL,
  	"version_week_label" varchar,
  	"version_deadline" timestamp(3) with time zone,
  	"version_status" "enum__assignments_v_version_status" DEFAULT 'draft' NOT NULL,
  	"version_published_at" timestamp(3) with time zone,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "_assignments_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid,
  	"staff_users_id" uuid
  );
  
  CREATE TABLE "submissions" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"student_id" uuid NOT NULL,
  	"assignment_id" uuid NOT NULL,
  	"sentence_id" varchar NOT NULL,
  	"sentence_text" varchar,
  	"version" numeric NOT NULL,
  	"video_id" uuid,
  	"status" "enum_submissions_status" DEFAULT 'submitted' NOT NULL,
  	"submitted_at" timestamp(3) with time zone,
  	"feedback" varchar,
  	"reviewed_by_id" uuid,
  	"reviewed_by_staff_id" uuid,
  	"reviewed_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "submissions_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid,
  	"staff_users_id" uuid
  );
  
  CREATE TABLE "submission_videos" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"student_id" uuid NOT NULL,
  	"key" varchar NOT NULL,
  	"mime_type" varchar,
  	"size" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "submission_videos_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid,
  	"staff_users_id" uuid
  );
  
  CREATE TABLE "assembly_entries" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"student_id" uuid NOT NULL,
  	"assignment_id" uuid NOT NULL,
  	"sentences" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "assembly_entries_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid,
  	"staff_users_id" uuid
  );
  
  CREATE TABLE "payload_kv" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid,
  	"staff_users_id" uuid,
  	"students_id" uuid,
  	"assignments_id" uuid,
  	"submissions_id" uuid,
  	"submission_videos_id" uuid,
  	"assembly_entries_id" uuid
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" uuid NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid,
  	"staff_users_id" uuid
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_llm_instructions" (
  	"id" varchar PRIMARY KEY NOT NULL,
  	"entity_slug" varchar NOT NULL,
  	"entity_type" "enum_payload_llm_instructions_entity_type" NOT NULL,
  	"additional_instructions" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_llm_instructions_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" varchar NOT NULL,
  	"path" varchar NOT NULL,
  	"admins_id" uuid,
  	"staff_users_id" uuid
  );
  
  ALTER TABLE "admins_sessions" ADD CONSTRAINT "admins_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "admins_rels" ADD CONSTRAINT "admins_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "admins_rels" ADD CONSTRAINT "admins_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "admins_rels" ADD CONSTRAINT "admins_rels_staff_users_fk" FOREIGN KEY ("staff_users_id") REFERENCES "public"."staff_users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "staff_users_sessions" ADD CONSTRAINT "staff_users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."staff_users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "staff_users_rels" ADD CONSTRAINT "staff_users_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."staff_users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "staff_users_rels" ADD CONSTRAINT "staff_users_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "staff_users_rels" ADD CONSTRAINT "staff_users_rels_staff_users_fk" FOREIGN KEY ("staff_users_id") REFERENCES "public"."staff_users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "students_rels" ADD CONSTRAINT "students_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "students_rels" ADD CONSTRAINT "students_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "students_rels" ADD CONSTRAINT "students_rels_staff_users_fk" FOREIGN KEY ("staff_users_id") REFERENCES "public"."staff_users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_students_v" ADD CONSTRAINT "_students_v_parent_id_students_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."students"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_students_v_rels" ADD CONSTRAINT "_students_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_students_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_students_v_rels" ADD CONSTRAINT "_students_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_students_v_rels" ADD CONSTRAINT "_students_v_rels_staff_users_fk" FOREIGN KEY ("staff_users_id") REFERENCES "public"."staff_users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "assignments_branches" ADD CONSTRAINT "assignments_branches_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."assignments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "assignments_classes" ADD CONSTRAINT "assignments_classes_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."assignments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "assignments_sentences" ADD CONSTRAINT "assignments_sentences_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."assignments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "assignments_rels" ADD CONSTRAINT "assignments_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."assignments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "assignments_rels" ADD CONSTRAINT "assignments_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "assignments_rels" ADD CONSTRAINT "assignments_rels_staff_users_fk" FOREIGN KEY ("staff_users_id") REFERENCES "public"."staff_users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_assignments_v_version_branches" ADD CONSTRAINT "_assignments_v_version_branches_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_assignments_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_assignments_v_version_classes" ADD CONSTRAINT "_assignments_v_version_classes_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_assignments_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_assignments_v_version_sentences" ADD CONSTRAINT "_assignments_v_version_sentences_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_assignments_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_assignments_v" ADD CONSTRAINT "_assignments_v_parent_id_assignments_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."assignments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_assignments_v_rels" ADD CONSTRAINT "_assignments_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_assignments_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_assignments_v_rels" ADD CONSTRAINT "_assignments_v_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_assignments_v_rels" ADD CONSTRAINT "_assignments_v_rels_staff_users_fk" FOREIGN KEY ("staff_users_id") REFERENCES "public"."staff_users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "submissions" ADD CONSTRAINT "submissions_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "submissions" ADD CONSTRAINT "submissions_assignment_id_assignments_id_fk" FOREIGN KEY ("assignment_id") REFERENCES "public"."assignments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "submissions" ADD CONSTRAINT "submissions_video_id_submission_videos_id_fk" FOREIGN KEY ("video_id") REFERENCES "public"."submission_videos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "submissions" ADD CONSTRAINT "submissions_reviewed_by_id_admins_id_fk" FOREIGN KEY ("reviewed_by_id") REFERENCES "public"."admins"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "submissions" ADD CONSTRAINT "submissions_reviewed_by_staff_id_staff_users_id_fk" FOREIGN KEY ("reviewed_by_staff_id") REFERENCES "public"."staff_users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "submissions_rels" ADD CONSTRAINT "submissions_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."submissions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "submissions_rels" ADD CONSTRAINT "submissions_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "submissions_rels" ADD CONSTRAINT "submissions_rels_staff_users_fk" FOREIGN KEY ("staff_users_id") REFERENCES "public"."staff_users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "submission_videos" ADD CONSTRAINT "submission_videos_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "submission_videos_rels" ADD CONSTRAINT "submission_videos_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."submission_videos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "submission_videos_rels" ADD CONSTRAINT "submission_videos_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "submission_videos_rels" ADD CONSTRAINT "submission_videos_rels_staff_users_fk" FOREIGN KEY ("staff_users_id") REFERENCES "public"."staff_users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "assembly_entries" ADD CONSTRAINT "assembly_entries_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "assembly_entries" ADD CONSTRAINT "assembly_entries_assignment_id_assignments_id_fk" FOREIGN KEY ("assignment_id") REFERENCES "public"."assignments"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "assembly_entries_rels" ADD CONSTRAINT "assembly_entries_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."assembly_entries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "assembly_entries_rels" ADD CONSTRAINT "assembly_entries_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "assembly_entries_rels" ADD CONSTRAINT "assembly_entries_rels_staff_users_fk" FOREIGN KEY ("staff_users_id") REFERENCES "public"."staff_users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_staff_users_fk" FOREIGN KEY ("staff_users_id") REFERENCES "public"."staff_users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_students_fk" FOREIGN KEY ("students_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_assignments_fk" FOREIGN KEY ("assignments_id") REFERENCES "public"."assignments"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_submissions_fk" FOREIGN KEY ("submissions_id") REFERENCES "public"."submissions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_submission_videos_fk" FOREIGN KEY ("submission_videos_id") REFERENCES "public"."submission_videos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_assembly_entries_fk" FOREIGN KEY ("assembly_entries_id") REFERENCES "public"."assembly_entries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_staff_users_fk" FOREIGN KEY ("staff_users_id") REFERENCES "public"."staff_users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_llm_instructions_rels" ADD CONSTRAINT "payload_llm_instructions_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_llm_instructions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_llm_instructions_rels" ADD CONSTRAINT "payload_llm_instructions_rels_admins_fk" FOREIGN KEY ("admins_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_llm_instructions_rels" ADD CONSTRAINT "payload_llm_instructions_rels_staff_users_fk" FOREIGN KEY ("staff_users_id") REFERENCES "public"."staff_users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "admins_sessions_order_idx" ON "admins_sessions" USING btree ("_order");
  CREATE INDEX "admins_sessions_parent_id_idx" ON "admins_sessions" USING btree ("_parent_id");
  CREATE INDEX "admins_updated_at_idx" ON "admins" USING btree ("updated_at");
  CREATE INDEX "admins_created_at_idx" ON "admins" USING btree ("created_at");
  CREATE UNIQUE INDEX "admins_email_idx" ON "admins" USING btree ("email");
  CREATE INDEX "admins_rels_order_idx" ON "admins_rels" USING btree ("order");
  CREATE INDEX "admins_rels_parent_idx" ON "admins_rels" USING btree ("parent_id");
  CREATE INDEX "admins_rels_path_idx" ON "admins_rels" USING btree ("path");
  CREATE INDEX "admins_rels_admins_id_idx" ON "admins_rels" USING btree ("admins_id");
  CREATE INDEX "admins_rels_staff_users_id_idx" ON "admins_rels" USING btree ("staff_users_id");
  CREATE INDEX "staff_users_sessions_order_idx" ON "staff_users_sessions" USING btree ("_order");
  CREATE INDEX "staff_users_sessions_parent_id_idx" ON "staff_users_sessions" USING btree ("_parent_id");
  CREATE INDEX "staff_users_updated_at_idx" ON "staff_users" USING btree ("updated_at");
  CREATE INDEX "staff_users_created_at_idx" ON "staff_users" USING btree ("created_at");
  CREATE UNIQUE INDEX "staff_users_email_idx" ON "staff_users" USING btree ("email");
  CREATE INDEX "staff_users_rels_order_idx" ON "staff_users_rels" USING btree ("order");
  CREATE INDEX "staff_users_rels_parent_idx" ON "staff_users_rels" USING btree ("parent_id");
  CREATE INDEX "staff_users_rels_path_idx" ON "staff_users_rels" USING btree ("path");
  CREATE INDEX "staff_users_rels_admins_id_idx" ON "staff_users_rels" USING btree ("admins_id");
  CREATE INDEX "staff_users_rels_staff_users_id_idx" ON "staff_users_rels" USING btree ("staff_users_id");
  CREATE INDEX "students_admission_number_idx" ON "students" USING btree ("admission_number");
  CREATE UNIQUE INDEX "students_access_code_idx" ON "students" USING btree ("access_code");
  CREATE INDEX "students_branch_idx" ON "students" USING btree ("branch");
  CREATE INDEX "students_class_name_idx" ON "students" USING btree ("class_name");
  CREATE INDEX "students_updated_at_idx" ON "students" USING btree ("updated_at");
  CREATE INDEX "students_created_at_idx" ON "students" USING btree ("created_at");
  CREATE INDEX "students_rels_order_idx" ON "students_rels" USING btree ("order");
  CREATE INDEX "students_rels_parent_idx" ON "students_rels" USING btree ("parent_id");
  CREATE INDEX "students_rels_path_idx" ON "students_rels" USING btree ("path");
  CREATE INDEX "students_rels_admins_id_idx" ON "students_rels" USING btree ("admins_id");
  CREATE INDEX "students_rels_staff_users_id_idx" ON "students_rels" USING btree ("staff_users_id");
  CREATE INDEX "_students_v_parent_idx" ON "_students_v" USING btree ("parent_id");
  CREATE INDEX "_students_v_version_version_admission_number_idx" ON "_students_v" USING btree ("version_admission_number");
  CREATE INDEX "_students_v_version_version_access_code_idx" ON "_students_v" USING btree ("version_access_code");
  CREATE INDEX "_students_v_version_version_branch_idx" ON "_students_v" USING btree ("version_branch");
  CREATE INDEX "_students_v_version_version_class_name_idx" ON "_students_v" USING btree ("version_class_name");
  CREATE INDEX "_students_v_version_version_updated_at_idx" ON "_students_v" USING btree ("version_updated_at");
  CREATE INDEX "_students_v_version_version_created_at_idx" ON "_students_v" USING btree ("version_created_at");
  CREATE INDEX "_students_v_created_at_idx" ON "_students_v" USING btree ("created_at");
  CREATE INDEX "_students_v_updated_at_idx" ON "_students_v" USING btree ("updated_at");
  CREATE INDEX "_students_v_rels_order_idx" ON "_students_v_rels" USING btree ("order");
  CREATE INDEX "_students_v_rels_parent_idx" ON "_students_v_rels" USING btree ("parent_id");
  CREATE INDEX "_students_v_rels_path_idx" ON "_students_v_rels" USING btree ("path");
  CREATE INDEX "_students_v_rels_admins_id_idx" ON "_students_v_rels" USING btree ("admins_id");
  CREATE INDEX "_students_v_rels_staff_users_id_idx" ON "_students_v_rels" USING btree ("staff_users_id");
  CREATE INDEX "assignments_branches_order_idx" ON "assignments_branches" USING btree ("order");
  CREATE INDEX "assignments_branches_parent_idx" ON "assignments_branches" USING btree ("parent_id");
  CREATE INDEX "assignments_classes_order_idx" ON "assignments_classes" USING btree ("order");
  CREATE INDEX "assignments_classes_parent_idx" ON "assignments_classes" USING btree ("parent_id");
  CREATE INDEX "assignments_sentences_order_idx" ON "assignments_sentences" USING btree ("_order");
  CREATE INDEX "assignments_sentences_parent_id_idx" ON "assignments_sentences" USING btree ("_parent_id");
  CREATE INDEX "assignments_status_idx" ON "assignments" USING btree ("status");
  CREATE INDEX "assignments_updated_at_idx" ON "assignments" USING btree ("updated_at");
  CREATE INDEX "assignments_created_at_idx" ON "assignments" USING btree ("created_at");
  CREATE INDEX "assignments_rels_order_idx" ON "assignments_rels" USING btree ("order");
  CREATE INDEX "assignments_rels_parent_idx" ON "assignments_rels" USING btree ("parent_id");
  CREATE INDEX "assignments_rels_path_idx" ON "assignments_rels" USING btree ("path");
  CREATE INDEX "assignments_rels_admins_id_idx" ON "assignments_rels" USING btree ("admins_id");
  CREATE INDEX "assignments_rels_staff_users_id_idx" ON "assignments_rels" USING btree ("staff_users_id");
  CREATE INDEX "_assignments_v_version_branches_order_idx" ON "_assignments_v_version_branches" USING btree ("order");
  CREATE INDEX "_assignments_v_version_branches_parent_idx" ON "_assignments_v_version_branches" USING btree ("parent_id");
  CREATE INDEX "_assignments_v_version_classes_order_idx" ON "_assignments_v_version_classes" USING btree ("order");
  CREATE INDEX "_assignments_v_version_classes_parent_idx" ON "_assignments_v_version_classes" USING btree ("parent_id");
  CREATE INDEX "_assignments_v_version_sentences_order_idx" ON "_assignments_v_version_sentences" USING btree ("_order");
  CREATE INDEX "_assignments_v_version_sentences_parent_id_idx" ON "_assignments_v_version_sentences" USING btree ("_parent_id");
  CREATE INDEX "_assignments_v_parent_idx" ON "_assignments_v" USING btree ("parent_id");
  CREATE INDEX "_assignments_v_version_version_status_idx" ON "_assignments_v" USING btree ("version_status");
  CREATE INDEX "_assignments_v_version_version_updated_at_idx" ON "_assignments_v" USING btree ("version_updated_at");
  CREATE INDEX "_assignments_v_version_version_created_at_idx" ON "_assignments_v" USING btree ("version_created_at");
  CREATE INDEX "_assignments_v_created_at_idx" ON "_assignments_v" USING btree ("created_at");
  CREATE INDEX "_assignments_v_updated_at_idx" ON "_assignments_v" USING btree ("updated_at");
  CREATE INDEX "_assignments_v_rels_order_idx" ON "_assignments_v_rels" USING btree ("order");
  CREATE INDEX "_assignments_v_rels_parent_idx" ON "_assignments_v_rels" USING btree ("parent_id");
  CREATE INDEX "_assignments_v_rels_path_idx" ON "_assignments_v_rels" USING btree ("path");
  CREATE INDEX "_assignments_v_rels_admins_id_idx" ON "_assignments_v_rels" USING btree ("admins_id");
  CREATE INDEX "_assignments_v_rels_staff_users_id_idx" ON "_assignments_v_rels" USING btree ("staff_users_id");
  CREATE INDEX "submissions_student_idx" ON "submissions" USING btree ("student_id");
  CREATE INDEX "submissions_assignment_idx" ON "submissions" USING btree ("assignment_id");
  CREATE INDEX "submissions_sentence_id_idx" ON "submissions" USING btree ("sentence_id");
  CREATE INDEX "submissions_video_idx" ON "submissions" USING btree ("video_id");
  CREATE INDEX "submissions_status_idx" ON "submissions" USING btree ("status");
  CREATE INDEX "submissions_reviewed_by_idx" ON "submissions" USING btree ("reviewed_by_id");
  CREATE INDEX "submissions_reviewed_by_staff_idx" ON "submissions" USING btree ("reviewed_by_staff_id");
  CREATE INDEX "submissions_updated_at_idx" ON "submissions" USING btree ("updated_at");
  CREATE INDEX "submissions_created_at_idx" ON "submissions" USING btree ("created_at");
  CREATE INDEX "submissions_rels_order_idx" ON "submissions_rels" USING btree ("order");
  CREATE INDEX "submissions_rels_parent_idx" ON "submissions_rels" USING btree ("parent_id");
  CREATE INDEX "submissions_rels_path_idx" ON "submissions_rels" USING btree ("path");
  CREATE INDEX "submissions_rels_admins_id_idx" ON "submissions_rels" USING btree ("admins_id");
  CREATE INDEX "submissions_rels_staff_users_id_idx" ON "submissions_rels" USING btree ("staff_users_id");
  CREATE INDEX "submission_videos_student_idx" ON "submission_videos" USING btree ("student_id");
  CREATE UNIQUE INDEX "submission_videos_key_idx" ON "submission_videos" USING btree ("key");
  CREATE INDEX "submission_videos_updated_at_idx" ON "submission_videos" USING btree ("updated_at");
  CREATE INDEX "submission_videos_created_at_idx" ON "submission_videos" USING btree ("created_at");
  CREATE INDEX "submission_videos_rels_order_idx" ON "submission_videos_rels" USING btree ("order");
  CREATE INDEX "submission_videos_rels_parent_idx" ON "submission_videos_rels" USING btree ("parent_id");
  CREATE INDEX "submission_videos_rels_path_idx" ON "submission_videos_rels" USING btree ("path");
  CREATE INDEX "submission_videos_rels_admins_id_idx" ON "submission_videos_rels" USING btree ("admins_id");
  CREATE INDEX "submission_videos_rels_staff_users_id_idx" ON "submission_videos_rels" USING btree ("staff_users_id");
  CREATE INDEX "assembly_entries_student_idx" ON "assembly_entries" USING btree ("student_id");
  CREATE INDEX "assembly_entries_assignment_idx" ON "assembly_entries" USING btree ("assignment_id");
  CREATE INDEX "assembly_entries_updated_at_idx" ON "assembly_entries" USING btree ("updated_at");
  CREATE INDEX "assembly_entries_created_at_idx" ON "assembly_entries" USING btree ("created_at");
  CREATE INDEX "assembly_entries_rels_order_idx" ON "assembly_entries_rels" USING btree ("order");
  CREATE INDEX "assembly_entries_rels_parent_idx" ON "assembly_entries_rels" USING btree ("parent_id");
  CREATE INDEX "assembly_entries_rels_path_idx" ON "assembly_entries_rels" USING btree ("path");
  CREATE INDEX "assembly_entries_rels_admins_id_idx" ON "assembly_entries_rels" USING btree ("admins_id");
  CREATE INDEX "assembly_entries_rels_staff_users_id_idx" ON "assembly_entries_rels" USING btree ("staff_users_id");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_admins_id_idx" ON "payload_locked_documents_rels" USING btree ("admins_id");
  CREATE INDEX "payload_locked_documents_rels_staff_users_id_idx" ON "payload_locked_documents_rels" USING btree ("staff_users_id");
  CREATE INDEX "payload_locked_documents_rels_students_id_idx" ON "payload_locked_documents_rels" USING btree ("students_id");
  CREATE INDEX "payload_locked_documents_rels_assignments_id_idx" ON "payload_locked_documents_rels" USING btree ("assignments_id");
  CREATE INDEX "payload_locked_documents_rels_submissions_id_idx" ON "payload_locked_documents_rels" USING btree ("submissions_id");
  CREATE INDEX "payload_locked_documents_rels_submission_videos_id_idx" ON "payload_locked_documents_rels" USING btree ("submission_videos_id");
  CREATE INDEX "payload_locked_documents_rels_assembly_entries_id_idx" ON "payload_locked_documents_rels" USING btree ("assembly_entries_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_admins_id_idx" ON "payload_preferences_rels" USING btree ("admins_id");
  CREATE INDEX "payload_preferences_rels_staff_users_id_idx" ON "payload_preferences_rels" USING btree ("staff_users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "payload_llm_instructions_entity_slug_idx" ON "payload_llm_instructions" USING btree ("entity_slug");
  CREATE INDEX "payload_llm_instructions_updated_at_idx" ON "payload_llm_instructions" USING btree ("updated_at");
  CREATE INDEX "payload_llm_instructions_created_at_idx" ON "payload_llm_instructions" USING btree ("created_at");
  CREATE INDEX "payload_llm_instructions_rels_order_idx" ON "payload_llm_instructions_rels" USING btree ("order");
  CREATE INDEX "payload_llm_instructions_rels_parent_idx" ON "payload_llm_instructions_rels" USING btree ("parent_id");
  CREATE INDEX "payload_llm_instructions_rels_path_idx" ON "payload_llm_instructions_rels" USING btree ("path");
  CREATE INDEX "payload_llm_instructions_rels_admins_id_idx" ON "payload_llm_instructions_rels" USING btree ("admins_id");
  CREATE INDEX "payload_llm_instructions_rels_staff_users_id_idx" ON "payload_llm_instructions_rels" USING btree ("staff_users_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "admins_sessions" CASCADE;
  DROP TABLE "admins" CASCADE;
  DROP TABLE "admins_rels" CASCADE;
  DROP TABLE "staff_users_sessions" CASCADE;
  DROP TABLE "staff_users" CASCADE;
  DROP TABLE "staff_users_rels" CASCADE;
  DROP TABLE "students" CASCADE;
  DROP TABLE "students_rels" CASCADE;
  DROP TABLE "_students_v" CASCADE;
  DROP TABLE "_students_v_rels" CASCADE;
  DROP TABLE "assignments_branches" CASCADE;
  DROP TABLE "assignments_classes" CASCADE;
  DROP TABLE "assignments_sentences" CASCADE;
  DROP TABLE "assignments" CASCADE;
  DROP TABLE "assignments_rels" CASCADE;
  DROP TABLE "_assignments_v_version_branches" CASCADE;
  DROP TABLE "_assignments_v_version_classes" CASCADE;
  DROP TABLE "_assignments_v_version_sentences" CASCADE;
  DROP TABLE "_assignments_v" CASCADE;
  DROP TABLE "_assignments_v_rels" CASCADE;
  DROP TABLE "submissions" CASCADE;
  DROP TABLE "submissions_rels" CASCADE;
  DROP TABLE "submission_videos" CASCADE;
  DROP TABLE "submission_videos_rels" CASCADE;
  DROP TABLE "assembly_entries" CASCADE;
  DROP TABLE "assembly_entries_rels" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "payload_llm_instructions" CASCADE;
  DROP TABLE "payload_llm_instructions_rels" CASCADE;
  DROP TYPE "public"."enum_students_branch";
  DROP TYPE "public"."enum_students_class_name";
  DROP TYPE "public"."enum__students_v_version_branch";
  DROP TYPE "public"."enum__students_v_version_class_name";
  DROP TYPE "public"."enum_assignments_branches";
  DROP TYPE "public"."enum_assignments_classes";
  DROP TYPE "public"."enum_assignments_status";
  DROP TYPE "public"."enum__assignments_v_version_branches";
  DROP TYPE "public"."enum__assignments_v_version_classes";
  DROP TYPE "public"."enum__assignments_v_version_status";
  DROP TYPE "public"."enum_submissions_status";
  DROP TYPE "public"."enum_payload_llm_instructions_entity_type";`)
}
