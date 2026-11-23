CREATE SCHEMA "public";
CREATE SCHEMA "neon_auth";
CREATE TYPE "content_status" AS ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED');
CREATE TYPE "participant_test_status" AS ENUM('IN_PROGRESS', 'COMPLETED');
CREATE ROLE "cloud_admin" WITH SUPERUSER CREATEDB CREATEROLE LOGIN REPLICATION BYPASSRLS;
CREATE ROLE "neon_auth" WITH NOINHERIT LOGIN;
CREATE ROLE "neon_service" WITH CREATEDB CREATEROLE LOGIN REPLICATION BYPASSRLS;
CREATE ROLE "neon_superuser" WITH CREATEDB CREATEROLE REPLICATION BYPASSRLS;
CREATE ROLE "neondb_owner" WITH CREATEDB CREATEROLE LOGIN REPLICATION BYPASSRLS;
CREATE ROLE "pg_checkpoint";
CREATE ROLE "pg_create_subscription";
CREATE ROLE "pg_database_owner";
CREATE ROLE "pg_execute_server_program";
CREATE ROLE "pg_maintain";
CREATE ROLE "pg_monitor";
CREATE ROLE "pg_read_all_data";
CREATE ROLE "pg_read_all_settings";
CREATE ROLE "pg_read_all_stats";
CREATE ROLE "pg_read_server_files";
CREATE ROLE "pg_signal_autovacuum_worker";
CREATE ROLE "pg_signal_backend";
CREATE ROLE "pg_stat_scan_tables";
CREATE ROLE "pg_use_reserved_connections";
CREATE ROLE "pg_write_all_data";
CREATE ROLE "pg_write_server_files";
CREATE ROLE "token_roles";
GRANT REFERENCES ON "neon_auth"."account" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "neon_auth"."account" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "neon_auth"."invitation" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "neon_auth"."invitation" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "neon_auth"."jwks" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "neon_auth"."jwks" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "neon_auth"."member" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "neon_auth"."member" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "neon_auth"."organization" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "neon_auth"."organization" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "neon_auth"."project_config" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "neon_auth"."project_config" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "neon_auth"."session" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "neon_auth"."session" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "neon_auth"."user" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "neon_auth"."user" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "neon_auth"."verification" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "neon_auth"."verification" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "db_admin" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "db_admin" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "db_admin" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "db_admin" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "db_admin" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "db_admin" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "db_admin" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "db_analizes" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "db_analizes" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "db_analizes" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "db_analizes" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "db_analizes" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "db_analizes" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "db_analizes" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "db_answer" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "db_answer" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "db_answer" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "db_answer" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "db_answer" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "db_answer" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "db_answer" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "db_answer_value" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "db_answer_value" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "db_answer_value" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "db_answer_value" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "db_answer_value" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "db_answer_value" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "db_answer_value" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "db_area" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "db_area" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "db_area" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "db_area" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "db_area" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "db_area" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "db_area" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "db_category" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "db_category" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "db_category" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "db_category" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "db_category" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "db_category" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "db_category" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "db_disc" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "db_disc" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "db_disc" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "db_disc" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "db_disc" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "db_disc" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "db_disc" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "db_participant_test" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "db_participant_test" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "db_participant_test" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "db_participant_test" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "db_participant_test" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "db_participant_test" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "db_participant_test" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "db_participants" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "db_participants" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "db_participants" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "db_participants" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "db_participants" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "db_participants" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "db_participants" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "db_participants_answer" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "db_participants_answer" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "db_participants_answer" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "db_participants_answer" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "db_participants_answer" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "db_participants_answer" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "db_participants_answer" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "db_pdf_template" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "db_pdf_template" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "db_pdf_template" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "db_pdf_template" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "db_pdf_template" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "db_pdf_template" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "db_pdf_template" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "db_question" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "db_question" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "db_question" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "db_question" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "db_question" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "db_question" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "db_question" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "db_question_type" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "db_question_type" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "db_question_type" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "db_question_type" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "db_question_type" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "db_question_type" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "db_question_type" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "db_results" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "db_results" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "db_results" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "db_results" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "db_results" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "db_results" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "db_results" TO "neondb_owner" WITH GRANT OPTION;
GRANT INSERT ON "db_subcat" TO "neondb_owner" WITH GRANT OPTION;
GRANT REFERENCES ON "db_subcat" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRUNCATE ON "db_subcat" TO "neondb_owner" WITH GRANT OPTION;
GRANT DELETE ON "db_subcat" TO "neondb_owner" WITH GRANT OPTION;
GRANT UPDATE ON "db_subcat" TO "neondb_owner" WITH GRANT OPTION;
GRANT SELECT ON "db_subcat" TO "neondb_owner" WITH GRANT OPTION;
GRANT TRIGGER ON "db_subcat" TO "neondb_owner" WITH GRANT OPTION;
CREATE TABLE "db_admin" (
	"admin_id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"admin_slot" smallint DEFAULT 1 NOT NULL CONSTRAINT "uq_db_admin_slot" UNIQUE,
	"username" varchar(100) NOT NULL CONSTRAINT "uq_db_admin_username" UNIQUE,
	"password_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	CONSTRAINT "chk_db_admin_password_hash_not_blank" CHECK ((btrim(password_hash) <> ''::text)),
	CONSTRAINT "chk_db_admin_singleton" CHECK ((admin_slot = 1)),
	CONSTRAINT "chk_db_admin_username_not_blank" CHECK ((btrim((username)::text) <> ''::text))
);
CREATE TABLE "db_analizes" (
	"analize_id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"participant_id" varchar(10) NOT NULL,
	"category_id" varchar(6),
	"subcat_id" varchar(15),
	"score_point" numeric(5, 2) DEFAULT '0.00' NOT NULL,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	CONSTRAINT "chk_analizes_score_range" CHECK (((score_point >= (0)::numeric) AND (score_point <= (100)::numeric))),
	CONSTRAINT "chk_analizes_target_xor" CHECK ((((category_id IS NOT NULL) AND (subcat_id IS NULL)) OR ((category_id IS NULL) AND (subcat_id IS NOT NULL))))
);
CREATE TABLE "db_answer" (
	"answer_id" varchar(15) PRIMARY KEY,
	"question_id" varchar(10) NOT NULL,
	"answer_text" text DEFAULT '' NOT NULL,
	"answer_url" text,
	"is_true" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	CONSTRAINT "uq_answer_question_answer" UNIQUE("question_id","answer_id"),
	CONSTRAINT "chk_answer_content" CHECK (((btrim(answer_text) <> ''::text) OR (answer_url IS NOT NULL)))
);
CREATE TABLE "db_answer_value" (
	"answer_id" varchar(15),
	"subcat_id" varchar(15),
	"subcat_value" smallint DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	CONSTRAINT "db_answer_value_pkey" PRIMARY KEY("answer_id","subcat_id")
);
CREATE TABLE "db_area" (
	"area_id" varchar(6) PRIMARY KEY,
	"area_name" varchar(150) NOT NULL,
	"area_regional" varchar(150) NOT NULL,
	"area_province" varchar(150) NOT NULL,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	CONSTRAINT "chk_area_id_format" CHECK (((area_id)::text ~ '^[0-9]{6}$'::text)),
	CONSTRAINT "chk_area_name_not_blank" CHECK ((btrim((area_name)::text) <> ''::text))
);
CREATE TABLE "db_category" (
	"category_id" varchar(6) PRIMARY KEY,
	"category_name" varchar(100) NOT NULL,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	CONSTRAINT "chk_category_name" CHECK ((btrim((category_name)::text) <> ''::text))
);
CREATE TABLE "db_disc" (
	"disc_id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"dominance" numeric(5, 2) DEFAULT '0.00' NOT NULL,
	"influence" numeric(5, 2) DEFAULT '0.00' NOT NULL,
	"steadiness" numeric(5, 2) DEFAULT '0.00' NOT NULL,
	"conscientiousness" numeric(5, 2) DEFAULT '0.00' NOT NULL,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"participant_id" varchar(10) NOT NULL CONSTRAINT "db_disc_participant_id_key" UNIQUE,
	CONSTRAINT "chk_disc_conscientiousness" CHECK (((conscientiousness >= (0)::numeric) AND (conscientiousness <= (100)::numeric))),
	CONSTRAINT "chk_disc_dominance" CHECK (((dominance >= (0)::numeric) AND (dominance <= (100)::numeric))),
	CONSTRAINT "chk_disc_influence" CHECK (((influence >= (0)::numeric) AND (influence <= (100)::numeric))),
	CONSTRAINT "chk_disc_steadiness" CHECK (((steadiness >= (0)::numeric) AND (steadiness <= (100)::numeric))),
	CONSTRAINT "chk_disc_total_percentage" CHECK (((((dominance + influence) + steadiness) + conscientiousness) = 100.00))
);
CREATE TABLE "db_participant_test" (
	"status" participant_test_status DEFAULT 'IN_PROGRESS' NOT NULL,
	"started_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"completed_at" timestamp with time zone,
	"snapshot_storage_key" text NOT NULL,
	"snapshot_hash" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"participant_id" varchar(10) PRIMARY KEY,
	CONSTRAINT "chk_participant_test_status_dates" CHECK ((((status = 'IN_PROGRESS'::participant_test_status) AND (completed_at IS NULL)) OR ((status = 'COMPLETED'::participant_test_status) AND (completed_at IS NOT NULL)))),
	CONSTRAINT "chk_snapshot_hash" CHECK (((snapshot_hash)::text ~ '^[0-9a-fA-F]{64}$'::text)),
	CONSTRAINT "chk_snapshot_storage_key" CHECK ((btrim(snapshot_storage_key) <> ''::text))
);
CREATE TABLE "db_participants" (
	"nama_lengkap" varchar(255) NOT NULL,
	"tempat_lahir" varchar(100) NOT NULL,
	"tanggal_lahir" date NOT NULL,
	"nik_ktp" varchar(16) NOT NULL CONSTRAINT "uq_participants_nik" UNIQUE,
	"nik_ktp_area_id" varchar(6) GENERATED ALWAYS AS (SUBSTRING(nik_ktp FROM 1 FOR 6)) STORED,
	"alamat_lengkap" text NOT NULL,
	"no_telp" varchar(14) NOT NULL CONSTRAINT "uq_participants_no_telp" UNIQUE,
	"email" varchar(255) NOT NULL,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"participant_id" varchar(10) PRIMARY KEY DEFAULT ('USR-'::text || lpad((nextval('participant_id_seq'::regclass))::text, 6, '0'::text)),
	CONSTRAINT "chk_participants_alamat" CHECK ((btrim(alamat_lengkap) <> ''::text)),
	CONSTRAINT "chk_participants_email" CHECK (((email)::text ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'::text)),
	CONSTRAINT "chk_participants_nama" CHECK ((btrim((nama_lengkap)::text) <> ''::text)),
	CONSTRAINT "chk_participants_nik" CHECK (((nik_ktp)::text ~ '^[0-9]{16}$'::text)),
	CONSTRAINT "chk_participants_no_telp" CHECK (((no_telp)::text ~ '^628[1-9][0-9]{7,10}$'::text)),
	CONSTRAINT "chk_participants_tempat_lahir" CHECK ((btrim((tempat_lahir)::text) <> ''::text))
);
CREATE TABLE "db_participants_answer" (
	"question_id" varchar(10),
	"answer_id" varchar(15) NOT NULL,
	"is_true" boolean DEFAULT false NOT NULL,
	"answered_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"participant_id" varchar(10),
	CONSTRAINT "db_participants_answer_pkey" PRIMARY KEY("participant_id","question_id"),
	CONSTRAINT "chk_participant_answer_option" CHECK ((btrim((answer_id)::text) <> ''::text)),
	CONSTRAINT "chk_participant_answer_question" CHECK ((btrim((question_id)::text) <> ''::text))
);
CREATE TABLE "db_pdf_template" (
	"template_id" smallint PRIMARY KEY DEFAULT 1,
	"html_template" text NOT NULL,
	"css_template" text DEFAULT '' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	CONSTRAINT "db_pdf_template_template_id_check" CHECK ((template_id = 1))
);
CREATE TABLE "db_question" (
	"question_id" varchar(10) PRIMARY KEY,
	"type_id" varchar(5) NOT NULL,
	"question_text" text DEFAULT '' NOT NULL,
	"question_url" text,
	"is_scored" boolean DEFAULT true NOT NULL,
	"status" content_status DEFAULT 'DRAFT' NOT NULL,
	"published_at" timestamp with time zone,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	CONSTRAINT "chk_question_content" CHECK (((btrim(question_text) <> ''::text) OR (question_url IS NOT NULL))),
	CONSTRAINT "chk_question_status_dates" CHECK ((((status = 'DRAFT'::content_status) AND (published_at IS NULL) AND (archived_at IS NULL)) OR ((status = 'PUBLISHED'::content_status) AND (published_at IS NOT NULL) AND (archived_at IS NULL)) OR ((status = 'ARCHIVED'::content_status) AND (archived_at IS NOT NULL))))
);
CREATE TABLE "db_question_type" (
	"type_id" varchar(5) PRIMARY KEY,
	"type_name" varchar(100) NOT NULL,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	CONSTRAINT "chk_question_type_name" CHECK ((btrim((type_name)::text) <> ''::text))
);
CREATE TABLE "db_results" (
	"result_id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"final_score" numeric(5, 2) NOT NULL,
	"status_result" text GENERATED ALWAYS AS (
CASE
    WHEN (final_score < (75)::numeric) THEN 'gagal'::text
    ELSE 'lulus'::text
END) STORED,
	"pdf_link" text NOT NULL,
	"pdf_hash" varchar(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"participant_id" varchar(10) NOT NULL CONSTRAINT "db_results_participant_id_key" UNIQUE,
	CONSTRAINT "chk_final_score_range" CHECK (((final_score >= (0)::numeric) AND (final_score <= (100)::numeric))),
	CONSTRAINT "chk_results_pdf_hash" CHECK (((pdf_hash)::text ~ '^[0-9a-fA-F]{64}$'::text)),
	CONSTRAINT "chk_results_pdf_link" CHECK ((btrim(pdf_link) <> ''::text))
);
CREATE TABLE "db_subcat" (
	"subcat_id" varchar(15) PRIMARY KEY,
	"category_id" varchar(6) NOT NULL,
	"subcat_name" varchar(100) NOT NULL,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	CONSTRAINT "chk_subcat_name" CHECK ((btrim((subcat_name)::text) <> ''::text))
);
CREATE TABLE "neon_auth"."account" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"accountId" text NOT NULL,
	"providerId" text NOT NULL,
	"userId" uuid NOT NULL,
	"accessToken" text,
	"refreshToken" text,
	"idToken" text,
	"accessTokenExpiresAt" timestamp with time zone,
	"refreshTokenExpiresAt" timestamp with time zone,
	"scope" text,
	"password" text,
	"createdAt" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updatedAt" timestamp with time zone NOT NULL
);
CREATE TABLE "neon_auth"."invitation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"organizationId" uuid NOT NULL,
	"email" text NOT NULL,
	"role" text,
	"status" text NOT NULL,
	"expiresAt" timestamp with time zone NOT NULL,
	"createdAt" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"inviterId" uuid NOT NULL
);
CREATE TABLE "neon_auth"."jwks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"publicKey" text NOT NULL,
	"privateKey" text NOT NULL,
	"createdAt" timestamp with time zone NOT NULL,
	"expiresAt" timestamp with time zone,
	"alg" text,
	"crv" text
);
CREATE TABLE "neon_auth"."member" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"organizationId" uuid NOT NULL,
	"userId" uuid NOT NULL,
	"role" text NOT NULL,
	"createdAt" timestamp with time zone NOT NULL
);
CREATE TABLE "neon_auth"."organization" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL,
	"slug" text NOT NULL CONSTRAINT "organization_slug_key" UNIQUE,
	"logo" text,
	"createdAt" timestamp with time zone NOT NULL,
	"metadata" text
);
CREATE TABLE "neon_auth"."project_config" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL,
	"endpoint_id" text NOT NULL CONSTRAINT "project_config_endpoint_id_key" UNIQUE,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"trusted_origins" jsonb NOT NULL,
	"social_providers" jsonb NOT NULL,
	"email_provider" jsonb,
	"email_and_password" jsonb,
	"allow_localhost" boolean NOT NULL,
	"plugin_configs" jsonb,
	"webhook_config" jsonb,
	"auth_logs_export_enabled" boolean
);
CREATE TABLE "neon_auth"."session" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"expiresAt" timestamp with time zone NOT NULL,
	"token" text NOT NULL CONSTRAINT "session_token_key" UNIQUE,
	"createdAt" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updatedAt" timestamp with time zone NOT NULL,
	"ipAddress" text,
	"userAgent" text,
	"userId" uuid NOT NULL,
	"impersonatedBy" text,
	"activeOrganizationId" text
);
CREATE TABLE "neon_auth"."user" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL,
	"email" text NOT NULL CONSTRAINT "user_email_key" UNIQUE,
	"emailVerified" boolean NOT NULL,
	"image" text,
	"createdAt" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"role" text,
	"banned" boolean,
	"banReason" text,
	"banExpires" timestamp with time zone
);
CREATE TABLE "neon_auth"."verification" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expiresAt" timestamp with time zone NOT NULL,
	"createdAt" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);
CREATE UNIQUE INDEX "db_admin_pkey" ON "db_admin" ("admin_id");
CREATE UNIQUE INDEX "uq_db_admin_slot" ON "db_admin" ("admin_slot");
CREATE UNIQUE INDEX "uq_db_admin_username" ON "db_admin" ("username");
CREATE UNIQUE INDEX "db_analizes_pkey" ON "db_analizes" ("analize_id");
CREATE UNIQUE INDEX "db_answer_pkey" ON "db_answer" ("answer_id");
CREATE INDEX "idx_answer_is_true" ON "db_answer" ("question_id","is_true");
CREATE INDEX "idx_answer_question_id" ON "db_answer" ("question_id");
CREATE UNIQUE INDEX "uq_answer_question_answer" ON "db_answer" ("question_id","answer_id");
CREATE UNIQUE INDEX "db_answer_value_pkey" ON "db_answer_value" ("answer_id","subcat_id");
CREATE INDEX "idx_answer_value_subcat" ON "db_answer_value" ("subcat_id");
CREATE UNIQUE INDEX "db_area_pkey" ON "db_area" ("area_id");
CREATE INDEX "idx_area_province" ON "db_area" ("area_province");
CREATE INDEX "idx_area_regional" ON "db_area" ("area_regional");
CREATE UNIQUE INDEX "db_category_pkey" ON "db_category" ("category_id");
CREATE UNIQUE INDEX "db_disc_participant_id_key" ON "db_disc" ("participant_id");
CREATE UNIQUE INDEX "db_disc_pkey" ON "db_disc" ("disc_id");
CREATE UNIQUE INDEX "db_participant_test_pkey" ON "db_participant_test" ("participant_id");
CREATE INDEX "idx_participant_test_started_at" ON "db_participant_test" ("started_at");
CREATE INDEX "idx_participant_test_status" ON "db_participant_test" ("status");
CREATE UNIQUE INDEX "db_participants_pkey" ON "db_participants" ("participant_id");
CREATE INDEX "idx_participants_area_id" ON "db_participants" ("nik_ktp_area_id");
CREATE INDEX "idx_participants_nama" ON "db_participants" ("nama_lengkap");
CREATE UNIQUE INDEX "uq_participants_email_lower" ON "db_participants" ("lower((email)::text)");
CREATE UNIQUE INDEX "uq_participants_nik" ON "db_participants" ("nik_ktp");
CREATE UNIQUE INDEX "uq_participants_no_telp" ON "db_participants" ("no_telp");
CREATE UNIQUE INDEX "db_participants_answer_pkey" ON "db_participants_answer" ("participant_id","question_id");
CREATE INDEX "idx_part_ans_answer" ON "db_participants_answer" ("answer_id");
CREATE INDEX "idx_part_ans_answered_at" ON "db_participants_answer" ("answered_at");
CREATE INDEX "idx_part_ans_question" ON "db_participants_answer" ("question_id");
CREATE UNIQUE INDEX "db_pdf_template_pkey" ON "db_pdf_template" ("template_id");
CREATE UNIQUE INDEX "db_question_pkey" ON "db_question" ("question_id");
CREATE INDEX "idx_question_is_scored" ON "db_question" ("is_scored");
CREATE INDEX "idx_question_status" ON "db_question" ("status");
CREATE INDEX "idx_question_type_id" ON "db_question" ("type_id");
CREATE UNIQUE INDEX "db_question_type_pkey" ON "db_question_type" ("type_id");
CREATE UNIQUE INDEX "db_results_participant_id_key" ON "db_results" ("participant_id");
CREATE UNIQUE INDEX "db_results_pkey" ON "db_results" ("result_id");
CREATE INDEX "idx_results_created_at" ON "db_results" ("created_at");
CREATE UNIQUE INDEX "db_subcat_pkey" ON "db_subcat" ("subcat_id");
CREATE INDEX "idx_subcat_category_id" ON "db_subcat" ("category_id");
CREATE UNIQUE INDEX "account_pkey" ON "neon_auth"."account" ("id");
CREATE INDEX "account_userId_idx" ON "neon_auth"."account" ("userId");
CREATE INDEX "invitation_email_idx" ON "neon_auth"."invitation" ("email");
CREATE INDEX "invitation_organizationId_idx" ON "neon_auth"."invitation" ("organizationId");
CREATE UNIQUE INDEX "invitation_pkey" ON "neon_auth"."invitation" ("id");
CREATE UNIQUE INDEX "jwks_pkey" ON "neon_auth"."jwks" ("id");
CREATE INDEX "member_organizationId_idx" ON "neon_auth"."member" ("organizationId");
CREATE UNIQUE INDEX "member_pkey" ON "neon_auth"."member" ("id");
CREATE INDEX "member_userId_idx" ON "neon_auth"."member" ("userId");
CREATE UNIQUE INDEX "organization_pkey" ON "neon_auth"."organization" ("id");
CREATE UNIQUE INDEX "organization_slug_key" ON "neon_auth"."organization" ("slug");
CREATE UNIQUE INDEX "project_config_endpoint_id_key" ON "neon_auth"."project_config" ("endpoint_id");
CREATE UNIQUE INDEX "project_config_pkey" ON "neon_auth"."project_config" ("id");
CREATE UNIQUE INDEX "session_pkey" ON "neon_auth"."session" ("id");
CREATE UNIQUE INDEX "session_token_key" ON "neon_auth"."session" ("token");
CREATE INDEX "session_userId_idx" ON "neon_auth"."session" ("userId");
CREATE UNIQUE INDEX "user_email_key" ON "neon_auth"."user" ("email");
CREATE UNIQUE INDEX "user_pkey" ON "neon_auth"."user" ("id");
CREATE INDEX "verification_identifier_idx" ON "neon_auth"."verification" ("identifier");
CREATE UNIQUE INDEX "verification_pkey" ON "neon_auth"."verification" ("id");
ALTER TABLE "db_answer" ADD CONSTRAINT "db_answer_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "db_question"("question_id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "db_answer_value" ADD CONSTRAINT "db_answer_value_answer_id_fkey" FOREIGN KEY ("answer_id") REFERENCES "db_answer"("answer_id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "db_answer_value" ADD CONSTRAINT "db_answer_value_subcat_id_fkey" FOREIGN KEY ("subcat_id") REFERENCES "db_subcat"("subcat_id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "db_disc" ADD CONSTRAINT "db_disc_participant_id_fkey" FOREIGN KEY ("participant_id") REFERENCES "db_participant_test"("participant_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "db_participant_test" ADD CONSTRAINT "db_participant_test_participant_id_fkey" FOREIGN KEY ("participant_id") REFERENCES "db_participants"("participant_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "db_participants" ADD CONSTRAINT "fk_participants_area" FOREIGN KEY ("nik_ktp_area_id") REFERENCES "db_area"("area_id") ON DELETE RESTRICT ON UPDATE RESTRICT;
ALTER TABLE "db_participants_answer" ADD CONSTRAINT "db_participants_answer_participant_id_fkey" FOREIGN KEY ("participant_id") REFERENCES "db_participant_test"("participant_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "db_question" ADD CONSTRAINT "db_question_type_id_fkey" FOREIGN KEY ("type_id") REFERENCES "db_question_type"("type_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "db_results" ADD CONSTRAINT "db_results_participant_id_fkey" FOREIGN KEY ("participant_id") REFERENCES "db_participant_test"("participant_id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "db_subcat" ADD CONSTRAINT "db_subcat_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "db_category"("category_id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "neon_auth"."account" ADD CONSTRAINT "account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "neon_auth"."user"("id") ON DELETE CASCADE;
ALTER TABLE "neon_auth"."invitation" ADD CONSTRAINT "invitation_inviterId_fkey" FOREIGN KEY ("inviterId") REFERENCES "neon_auth"."user"("id") ON DELETE CASCADE;
ALTER TABLE "neon_auth"."invitation" ADD CONSTRAINT "invitation_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "neon_auth"."organization"("id") ON DELETE CASCADE;
ALTER TABLE "neon_auth"."member" ADD CONSTRAINT "member_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "neon_auth"."organization"("id") ON DELETE CASCADE;
ALTER TABLE "neon_auth"."member" ADD CONSTRAINT "member_userId_fkey" FOREIGN KEY ("userId") REFERENCES "neon_auth"."user"("id") ON DELETE CASCADE;
ALTER TABLE "neon_auth"."session" ADD CONSTRAINT "session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "neon_auth"."user"("id") ON DELETE CASCADE;