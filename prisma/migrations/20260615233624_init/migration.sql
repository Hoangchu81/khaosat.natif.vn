-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ORG_USER', 'FUND_STAFF', 'FUND_ADMIN');

-- CreateEnum
CREATE TYPE "OrgType" AS ENUM ('STARTUP', 'SCI_TECH', 'HIGH_TECH', 'SCI_ORG', 'OTHER');

-- CreateEnum
CREATE TYPE "FieldRefType" AS ENUM ('VSIC', 'TT24');

-- CreateEnum
CREATE TYPE "SubmissionStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'NEED_MORE_INFO', 'ACCEPTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "NeedType" AS ENUM ('RATE', 'VOUCHER', 'TASK', 'ACTIVITY');

-- CreateEnum
CREATE TYPE "LoanStatus" AS ENUM ('HAS_CONTRACT', 'PLAN_2027');

-- CreateEnum
CREATE TYPE "VoucherRole" AS ENUM ('SUPPLIER', 'USER');

-- CreateEnum
CREATE TYPE "YesNo" AS ENUM ('YES', 'NO');

-- CreateEnum
CREATE TYPE "TaskType" AS ENUM ('APPLY_TRANSFER', 'RENEW_TECH', 'IP_DEV', 'PRODUCTIVITY', 'STARTUP_SUPPORT');

-- CreateEnum
CREATE TYPE "ActivityScope" AS ENUM ('INTERNATIONAL', 'NATIONAL', 'REGIONAL', 'PROVINCIAL');

-- CreateTable
CREATE TABLE "users" (
    "id" BIGSERIAL NOT NULL,
    "email" CITEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'ORG_USER',
    "email_verified" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "email_verify_token" VARCHAR(64),
    "email_verify_expires_at" TIMESTAMPTZ,
    "password_reset_token" VARCHAR(64),
    "password_reset_expires_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organizations" (
    "id" BIGSERIAL NOT NULL,
    "owner_user_id" BIGINT,
    "tax_code" VARCHAR(14) NOT NULL,
    "org_name" TEXT NOT NULL,
    "province_code" VARCHAR(8) NOT NULL,
    "address_detail" TEXT,
    "org_type" "OrgType" NOT NULL,
    "sci_tech_cert_code" TEXT,
    "main_field_ref" "FieldRefType",
    "main_field_code" VARCHAR(16),
    "main_field_label" TEXT,
    "contact_name" TEXT NOT NULL,
    "contact_position" TEXT,
    "contact_phone" VARCHAR(10) NOT NULL,
    "contact_email" CITEXT NOT NULL,
    "legal_doc_path" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "organizations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "submissions" (
    "id" BIGSERIAL NOT NULL,
    "organization_id" BIGINT NOT NULL,
    "survey_year" INTEGER NOT NULL DEFAULT 2027,
    "tracking_code" VARCHAR(40),
    "needs" "NeedType"[],
    "status" "SubmissionStatus" NOT NULL DEFAULT 'DRAFT',
    "commitment_checked" BOOLEAN NOT NULL DEFAULT false,
    "signed_pdf_path" TEXT,
    "submitted_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rate_support" (
    "id" BIGSERIAL NOT NULL,
    "submission_id" BIGINT NOT NULL,
    "tag" VARCHAR(32) NOT NULL DEFAULT 'ND268_D20_RATE',
    "loan_status" "LoanStatus" NOT NULL,
    "contract_number" TEXT,
    "contract_date" DATE,
    "bank_commitment" "YesNo",
    "bank_name" TEXT NOT NULL,
    "bank_name_other" TEXT,
    "bank_branch" TEXT NOT NULL,
    "project_name" TEXT NOT NULL,
    "loan_purpose" TEXT[],
    "loan_purpose_note" TEXT,
    "loan_total" BIGINT NOT NULL,
    "loan_innovation_part" BIGINT NOT NULL,
    "loan_interest_rate" DECIMAL(5,2) NOT NULL,
    "loan_term_months" INTEGER NOT NULL,
    "loan_support_estimate" BIGINT NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rate_support_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "voucher_product" (
    "id" BIGSERIAL NOT NULL,
    "submission_id" BIGINT NOT NULL,
    "tag" VARCHAR(32) NOT NULL DEFAULT 'ND268_D23_VOUCHER',
    "voucher_role" "VoucherRole" NOT NULL,
    "product_index" INTEGER NOT NULL DEFAULT 1,
    "product_name" TEXT,
    "tech_priority_group" TEXT[],
    "product_has_legal" "YesNo",
    "product_legal_files" TEXT[],
    "product_has_commercial_plan" "YesNo",
    "product_innovation_desc" TEXT,
    "product_catalogue_file" TEXT,
    "product_eligible" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "voucher_product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "innovation_task" (
    "id" BIGSERIAL NOT NULL,
    "submission_id" BIGINT NOT NULL,
    "task_type" "TaskType" NOT NULL,
    "tag" VARCHAR(32) NOT NULL,
    "task_name" TEXT NOT NULL,
    "task_summary" TEXT NOT NULL,
    "task_outputs" TEXT[],
    "task_outputs_detail" TEXT,
    "task_impact" TEXT NOT NULL,
    "task_total_cost" BIGINT NOT NULL,
    "task_self_fund" BIGINT NOT NULL,
    "task_fund_request" BIGINT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "innovation_task_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "innovation_activity" (
    "id" BIGSERIAL NOT NULL,
    "submission_id" BIGINT NOT NULL,
    "tag" VARCHAR(32) NOT NULL,
    "activity_name" TEXT NOT NULL,
    "activity_scope" "ActivityScope",
    "activity_beneficiaries" TEXT[],
    "activity_desc" TEXT,
    "kpi_orgs_supported" INTEGER NOT NULL DEFAULT 0,
    "kpi_participants" INTEGER NOT NULL DEFAULT 0,
    "kpi_tech_connected" INTEGER NOT NULL DEFAULT 0,
    "kpi_ecosystem_impact" TEXT,
    "activity_total_cost" BIGINT NOT NULL,
    "activity_self_fund" BIGINT NOT NULL,
    "activity_fund_request" BIGINT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "innovation_activity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "submission_feedback" (
    "submission_id" BIGINT NOT NULL,
    "feedback_difficulties" TEXT,
    "feedback_difficulty_tags" TEXT[],
    "feedback_proposals" TEXT,

    CONSTRAINT "submission_feedback_pkey" PRIMARY KEY ("submission_id")
);

-- CreateTable
CREATE TABLE "catalog" (
    "id" BIGSERIAL NOT NULL,
    "type" VARCHAR(24) NOT NULL,
    "code" VARCHAR(32) NOT NULL,
    "label" TEXT NOT NULL,
    "parent_code" VARCHAR(32),
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "meta" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "catalog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_log" (
    "id" BIGSERIAL NOT NULL,
    "actor_user_id" BIGINT,
    "actor_role" "UserRole",
    "action" VARCHAR(48) NOT NULL,
    "entity" VARCHAR(48),
    "entity_id" BIGINT,
    "detail" JSONB,
    "ip_address" INET,
    "user_agent" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_verify_token_key" ON "users"("email_verify_token");

-- CreateIndex
CREATE UNIQUE INDEX "users_password_reset_token_key" ON "users"("password_reset_token");

-- CreateIndex
CREATE UNIQUE INDEX "organizations_tax_code_key" ON "organizations"("tax_code");

-- CreateIndex
CREATE UNIQUE INDEX "submissions_tracking_code_key" ON "submissions"("tracking_code");

-- CreateIndex
CREATE INDEX "submissions_status_idx" ON "submissions"("status");

-- CreateIndex
CREATE INDEX "submissions_survey_year_idx" ON "submissions"("survey_year");

-- CreateIndex
CREATE UNIQUE INDEX "submissions_organization_id_survey_year_key" ON "submissions"("organization_id", "survey_year");

-- CreateIndex
CREATE INDEX "rate_support_tag_idx" ON "rate_support"("tag");

-- CreateIndex
CREATE INDEX "voucher_product_tag_idx" ON "voucher_product"("tag");

-- CreateIndex
CREATE UNIQUE INDEX "voucher_product_submission_id_product_index_key" ON "voucher_product"("submission_id", "product_index");

-- CreateIndex
CREATE INDEX "innovation_task_tag_idx" ON "innovation_task"("tag");

-- CreateIndex
CREATE INDEX "innovation_activity_tag_idx" ON "innovation_activity"("tag");

-- CreateIndex
CREATE UNIQUE INDEX "catalog_type_code_key" ON "catalog"("type", "code");

-- CreateIndex
CREATE INDEX "audit_log_actor_user_id_idx" ON "audit_log"("actor_user_id");

-- CreateIndex
CREATE INDEX "audit_log_action_idx" ON "audit_log"("action");

-- CreateIndex
CREATE INDEX "audit_log_created_at_idx" ON "audit_log"("created_at");

-- AddForeignKey
ALTER TABLE "organizations" ADD CONSTRAINT "organizations_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rate_support" ADD CONSTRAINT "rate_support_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "voucher_product" ADD CONSTRAINT "voucher_product_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "innovation_task" ADD CONSTRAINT "innovation_task_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "innovation_activity" ADD CONSTRAINT "innovation_activity_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submission_feedback" ADD CONSTRAINT "submission_feedback_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
