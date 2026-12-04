-- CreateEnum
CREATE TYPE "orders_status_bling" AS ENUM ('P', 'I', 'C');

-- CreateTable
CREATE TABLE "abuse_reports" (
    "id" SERIAL NOT NULL,
    "item_type" VARCHAR(30) DEFAULT 'product',
    "item_id" INTEGER,
    "report_user_id" INTEGER,
    "description" VARCHAR(10000),
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "abuse_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ad_spaces" (
    "id" SERIAL NOT NULL,
    "lang_id" INTEGER DEFAULT 1,
    "ad_space" TEXT,
    "ad_code_desktop" TEXT,
    "desktop_width" INTEGER,
    "desktop_height" INTEGER,
    "ad_code_mobile" TEXT,
    "mobile_width" INTEGER,
    "mobile_height" INTEGER,

    CONSTRAINT "ad_spaces_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "affiliate_earnings" (
    "id" SERIAL NOT NULL,
    "referrer_id" INTEGER,
    "order_id" INTEGER,
    "product_id" BIGINT,
    "seller_id" INTEGER,
    "commission_rate" SMALLINT,
    "earned_amount" BIGINT,
    "currency" VARCHAR(20) DEFAULT 'BRL',
    "exchange_rate" DOUBLE PRECISION DEFAULT 1,
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "affiliate_earnings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "affiliate_links" (
    "id" SERIAL NOT NULL,
    "referrer_id" INTEGER,
    "product_id" BIGINT,
    "seller_id" INTEGER,
    "lang_id" INTEGER,
    "link_short" VARCHAR(100),
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "affiliate_links_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "api_keys" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "integration_name" VARCHAR(100) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "api_key" VARCHAR(64) NOT NULL,
    "api_secret" VARCHAR(128) NOT NULL,
    "permissions" TEXT,
    "is_active" BOOLEAN DEFAULT true,
    "last_used_at" TIMESTAMP(0),
    "expires_at" TIMESTAMP(0),
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "api_keys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "asaas_accounts" (
    "user_id" INTEGER NOT NULL,
    "environment" VARCHAR(30) NOT NULL,
    "document_hash" VARCHAR(64) NOT NULL,
    "account_id" VARCHAR(64),
    "wallet_id" VARCHAR(64),
    "creation_started" SMALLINT NOT NULL DEFAULT 0,

    CONSTRAINT "asaas_accounts_pkey" PRIMARY KEY ("user_id","environment")
);

-- CreateTable
CREATE TABLE "asaas_order_splits" (
    "order_product_id" INTEGER NOT NULL,
    "order_id" INTEGER NOT NULL,
    "seller_id" INTEGER NOT NULL,
    "wallet_id" VARCHAR(64) NOT NULL,
    "gross_amount" BIGINT NOT NULL,
    "fee_amount" BIGINT NOT NULL,
    "split_amount" BIGINT NOT NULL,

    CONSTRAINT "asaas_order_splits_pkey" PRIMARY KEY ("order_product_id")
);

-- CreateTable
CREATE TABLE "asaas_payments" (
    "order_id" INTEGER NOT NULL,
    "external_reference" VARCHAR(64) NOT NULL,
    "environment" VARCHAR(30) NOT NULL,
    "payment_id" VARCHAR(64),
    "creation_started" BOOLEAN NOT NULL DEFAULT false,
    "card_payment_started" BOOLEAN DEFAULT false,
    "split_required" SMALLINT DEFAULT 0,
    "split_payload" TEXT,
    "principal_payout" SMALLINT DEFAULT 0,
    "payout_days" INTEGER DEFAULT 15,
    "received_at" BIGINT DEFAULT 0,

    CONSTRAINT "asaas_payments_pkey" PRIMARY KEY ("order_id")
);

-- CreateTable
CREATE TABLE "asaas_payouts" (
    "id" SERIAL NOT NULL,
    "order_id" INTEGER NOT NULL,
    "seller_id" INTEGER NOT NULL,
    "environment" VARCHAR(30) NOT NULL,
    "wallet_id" VARCHAR(64),
    "amount" BIGINT NOT NULL DEFAULT 0,
    "external_reference" VARCHAR(64) NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'waiting',
    "due_at" BIGINT NOT NULL DEFAULT 0,
    "started_at" BIGINT NOT NULL DEFAULT 0,
    "transfer_id" VARCHAR(64),
    "transfer_status" VARCHAR(30),
    "last_error" VARCHAR(64),
    "checked_at" BIGINT NOT NULL DEFAULT 0,

    CONSTRAINT "asaas_payouts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "background_jobs" (
    "name" VARCHAR(64) NOT NULL,
    "next_run" BIGINT NOT NULL DEFAULT 0,

    CONSTRAINT "background_jobs_pkey" PRIMARY KEY ("name")
);

-- CreateTable
CREATE TABLE "bank_transfers" (
    "id" SERIAL NOT NULL,
    "report_type" VARCHAR(30) DEFAULT 'order',
    "report_item_id" INTEGER,
    "order_number" BIGINT,
    "payment_note" VARCHAR(500),
    "receipt_path" VARCHAR(255),
    "user_id" INTEGER,
    "status" VARCHAR(20) DEFAULT 'pending',
    "ip_address" VARCHAR(50),
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bank_transfers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blog_categories" (
    "id" SERIAL NOT NULL,
    "lang_id" SMALLINT DEFAULT 1,
    "name" VARCHAR(255),
    "slug" VARCHAR(255),
    "description" VARCHAR(500),
    "keywords" VARCHAR(255),
    "category_order" SMALLINT,

    CONSTRAINT "blog_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blog_comments" (
    "id" SERIAL NOT NULL,
    "post_id" INTEGER,
    "user_id" INTEGER,
    "email" VARCHAR(255),
    "name" VARCHAR(255),
    "comment" VARCHAR(5000),
    "ip_address" VARCHAR(50),
    "status" BOOLEAN DEFAULT true,
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "blog_comments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blog_images" (
    "id" SERIAL NOT NULL,
    "image_path" VARCHAR(255),
    "image_path_thumb" VARCHAR(255),
    "storage" VARCHAR(20) DEFAULT 'local',
    "user_id" INTEGER,

    CONSTRAINT "blog_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blog_posts" (
    "id" SERIAL NOT NULL,
    "lang_id" SMALLINT DEFAULT 1,
    "title" VARCHAR(500),
    "slug" VARCHAR(500),
    "summary" VARCHAR(1000),
    "content" TEXT,
    "keywords" VARCHAR(500),
    "category_id" INTEGER,
    "storage" VARCHAR(20) DEFAULT 'local',
    "image_default" VARCHAR(255),
    "image_small" VARCHAR(255),
    "user_id" INTEGER DEFAULT 1,
    "created_at" TIMESTAMP(0),

    CONSTRAINT "blog_posts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "blog_tags" (
    "id" SERIAL NOT NULL,
    "post_id" INTEGER,
    "tag" VARCHAR(255),
    "tag_slug" VARCHAR(255),

    CONSTRAINT "blog_tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "brands" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(255),
    "name_data" TEXT,
    "category_data" TEXT,
    "image_path" VARCHAR(255),
    "show_on_slider" BOOLEAN DEFAULT false,
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "brands_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bulk_product_image_batch_items" (
    "id" BIGSERIAL NOT NULL,
    "batch_id" BIGINT NOT NULL,
    "file_name" VARCHAR(255) NOT NULL,
    "sku" VARCHAR(100),
    "product_id" BIGINT,
    "image_order" INTEGER NOT NULL DEFAULT 0,
    "status" VARCHAR(12) NOT NULL DEFAULT 'pending',
    "error_summary" VARCHAR(255),

    CONSTRAINT "bulk_product_image_batch_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bulk_product_image_batch_products" (
    "batch_id" BIGINT NOT NULL,
    "product_id" BIGINT NOT NULL,
    "sku" VARCHAR(100),

    CONSTRAINT "bulk_product_image_batch_products_pkey" PRIMARY KEY ("batch_id","product_id")
);

-- CreateTable
CREATE TABLE "bulk_product_image_batches" (
    "id" BIGSERIAL NOT NULL,
    "seller_id" INTEGER NOT NULL,
    "mode" VARCHAR(12) NOT NULL,
    "new_products_only" BOOLEAN NOT NULL DEFAULT false,
    "archive_path" VARCHAR(255) NOT NULL,
    "archive_storage" VARCHAR(8) NOT NULL DEFAULT 'local',
    "status" VARCHAR(16) NOT NULL DEFAULT 'queued',
    "total_files" INTEGER NOT NULL DEFAULT 0,
    "processed_files" INTEGER NOT NULL DEFAULT 0,
    "succeeded_files" INTEGER NOT NULL DEFAULT 0,
    "skipped_files" INTEGER NOT NULL DEFAULT 0,
    "failed_files" INTEGER NOT NULL DEFAULT 0,
    "error_summary" VARCHAR(255),
    "lease_until" BIGINT NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(0),
    "updated_at" TIMESTAMP(0),
    "started_at" TIMESTAMP(0),
    "finished_at" TIMESTAMP(0),

    CONSTRAINT "bulk_product_image_batches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" SERIAL NOT NULL,
    "slug" VARCHAR(255),
    "parent_id" INTEGER DEFAULT 0,
    "tree_id" INTEGER,
    "level" INTEGER,
    "parent_tree" VARCHAR(255),
    "title_meta_tag" VARCHAR(255),
    "description" VARCHAR(500),
    "keywords" VARCHAR(500),
    "category_order" INTEGER DEFAULT 0,
    "featured_order" INTEGER DEFAULT 1,
    "homepage_order" INTEGER DEFAULT 5,
    "visibility" BOOLEAN DEFAULT true,
    "is_featured" BOOLEAN DEFAULT false,
    "show_on_main_menu" BOOLEAN DEFAULT true,
    "show_image_on_main_menu" BOOLEAN DEFAULT false,
    "show_products_on_index" BOOLEAN DEFAULT false,
    "show_subcategory_products" BOOLEAN DEFAULT false,
    "storage" VARCHAR(20) DEFAULT 'local',
    "image" VARCHAR(255),
    "show_description" BOOLEAN DEFAULT false,
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories_lang" (
    "id" SERIAL NOT NULL,
    "category_id" INTEGER,
    "lang_id" SMALLINT DEFAULT 1,
    "name" VARCHAR(255),

    CONSTRAINT "categories_lang_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chat" (
    "id" SERIAL NOT NULL,
    "sender_id" INTEGER,
    "receiver_id" INTEGER,
    "subject" VARCHAR(500),
    "product_id" BIGINT DEFAULT 0,
    "updated_at" TIMESTAMP(0),
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chat_messages" (
    "id" SERIAL NOT NULL,
    "chat_id" INTEGER,
    "sender_id" INTEGER,
    "receiver_id" INTEGER,
    "message" VARCHAR(10000),
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "deleted_user_id" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chat_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ci_sessions" (
    "id" VARCHAR(128) NOT NULL,
    "ip_address" VARCHAR(45) NOT NULL,
    "timestamp" TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "data" BYTEA NOT NULL
);

-- CreateTable
CREATE TABLE "comments" (
    "id" SERIAL NOT NULL,
    "parent_id" INTEGER DEFAULT 0,
    "product_id" BIGINT,
    "user_id" INTEGER,
    "email" VARCHAR(255),
    "name" VARCHAR(255),
    "comment" VARCHAR(5000),
    "ip_address" VARCHAR(50),
    "status" BOOLEAN DEFAULT true,
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "comments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contacts" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(255),
    "email" VARCHAR(255),
    "message" VARCHAR(5000),
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contacts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coupon_products" (
    "id" SERIAL NOT NULL,
    "coupon_id" INTEGER NOT NULL,
    "product_id" BIGINT NOT NULL,

    CONSTRAINT "coupon_products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coupons" (
    "id" SERIAL NOT NULL,
    "seller_id" INTEGER,
    "coupon_code" VARCHAR(50),
    "discount_rate" SMALLINT,
    "coupon_count" INTEGER,
    "minimum_order_amount" BIGINT,
    "currency" VARCHAR(20),
    "usage_type" VARCHAR(20) DEFAULT 'single',
    "category_ids" TEXT,
    "expiry_date" TIMESTAMP(0),
    "is_public" BOOLEAN DEFAULT true,
    "created_at" TIMESTAMP(0),

    CONSTRAINT "coupons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coupons_used" (
    "id" SERIAL NOT NULL,
    "order_id" INTEGER,
    "user_id" INTEGER,
    "coupon_code" VARCHAR(255),
    "created_at" TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "coupons_used_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "currencies" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(10),
    "name" VARCHAR(100),
    "symbol" VARCHAR(10),
    "currency_format" VARCHAR(30) DEFAULT 'us',
    "symbol_direction" VARCHAR(30) DEFAULT 'left',
    "space_money_symbol" BOOLEAN DEFAULT false,
    "exchange_rate" DOUBLE PRECISION DEFAULT 1,
    "status" BOOLEAN DEFAULT false,

    CONSTRAINT "currencies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "custom_fields" (
    "id" SERIAL NOT NULL,
    "name_array" TEXT,
    "field_type" VARCHAR(20),
    "row_width" VARCHAR(20) DEFAULT 'half',
    "is_required" BOOLEAN DEFAULT false,
    "status" BOOLEAN DEFAULT true,
    "field_order" INTEGER DEFAULT 1,
    "is_product_filter" BOOLEAN DEFAULT false,
    "product_filter_key" VARCHAR(255),
    "sort_options" VARCHAR(30) DEFAULT 'alphabetically',
    "where_to_display" SMALLINT DEFAULT 2,

    CONSTRAINT "custom_fields_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "custom_fields_category" (
    "id" SERIAL NOT NULL,
    "category_id" INTEGER,
    "field_id" INTEGER,

    CONSTRAINT "custom_fields_category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "custom_fields_options" (
    "id" SERIAL NOT NULL,
    "field_id" INTEGER,
    "option_key" VARCHAR(500),
    "name_data" TEXT,

    CONSTRAINT "custom_fields_options_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "custom_fields_product" (
    "id" SERIAL NOT NULL,
    "field_id" INTEGER,
    "product_id" BIGINT,
    "product_filter_key" VARCHAR(255),
    "field_value" VARCHAR(1000),
    "selected_option_id" INTEGER,

    CONSTRAINT "custom_fields_product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "digital_files" (
    "id" SERIAL NOT NULL,
    "product_id" BIGINT,
    "user_id" INTEGER,
    "file_name" VARCHAR(255),
    "storage" VARCHAR(20) DEFAULT 'local',
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "digital_files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "digital_sales" (
    "id" SERIAL NOT NULL,
    "order_id" INTEGER NOT NULL,
    "product_id" BIGINT NOT NULL,
    "product_title" VARCHAR(500),
    "seller_id" INTEGER NOT NULL,
    "buyer_id" INTEGER NOT NULL,
    "license_key" VARCHAR(255),
    "purchase_code" VARCHAR(100) NOT NULL,
    "currency" VARCHAR(20) NOT NULL DEFAULT 'BRL',
    "price" BIGINT NOT NULL,
    "purchase_date" TIMESTAMP(0) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "digital_sales_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "earnings" (
    "id" SERIAL NOT NULL,
    "order_number" BIGINT,
    "order_product_id" INTEGER,
    "user_id" INTEGER,
    "sale_amount" BIGINT,
    "vat_rate" DOUBLE PRECISION,
    "vat_amount" BIGINT,
    "commission_rate" SMALLINT,
    "commission" BIGINT,
    "coupon_discount" BIGINT,
    "shipping_cost" BIGINT,
    "earned_amount" BIGINT,
    "affiliate_commission" BIGINT DEFAULT 0,
    "affiliate_commission_rate" DOUBLE PRECISION DEFAULT 0,
    "affiliate_discount" BIGINT DEFAULT 0,
    "affiliate_discount_rate" DOUBLE PRECISION DEFAULT 0,
    "currency" VARCHAR(20) DEFAULT 'BRL',
    "exchange_rate" DOUBLE PRECISION DEFAULT 1,
    "is_refunded" BOOLEAN DEFAULT false,
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "earnings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_queue" (
    "id" SERIAL NOT NULL,
    "email_type" VARCHAR(50),
    "email_address" VARCHAR(255),
    "email_subject" VARCHAR(255),
    "email_data" TEXT,
    "email_priority" SMALLINT DEFAULT 2,
    "template_path" VARCHAR(255),
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,
    "attempts" SMALLINT DEFAULT 0,
    "available_at" BIGINT DEFAULT 0,
    "last_error" VARCHAR(32),

    CONSTRAINT "email_queue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_categories" (
    "id" SERIAL NOT NULL,
    "erp_id" INTEGER,
    "erp_category_id" INTEGER,
    "category_id" INTEGER,

    CONSTRAINT "erp_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erp_settings" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER,
    "erp" VARCHAR(50),
    "client_secret" VARCHAR(100),
    "client_id" VARCHAR(100),
    "token_type" VARCHAR(50) DEFAULT 'Bearer',
    "access_token" VARCHAR(255),
    "refresh_token" VARCHAR(255),
    "expires_in" INTEGER NOT NULL,
    "expires_at" TIMESTAMP(0),
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "erp_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "followers" (
    "id" SERIAL NOT NULL,
    "following_id" INTEGER,
    "follower_id" INTEGER,

    CONSTRAINT "followers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fonts" (
    "id" SERIAL NOT NULL,
    "font_name" VARCHAR(255),
    "font_key" VARCHAR(255),
    "font_url" VARCHAR(2000),
    "font_family" VARCHAR(500),
    "font_source" VARCHAR(50) DEFAULT 'google',
    "has_local_file" BOOLEAN DEFAULT false,
    "is_default" BOOLEAN DEFAULT false,

    CONSTRAINT "fonts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "general_settings" (
    "id" SERIAL NOT NULL,
    "physical_products_system" BOOLEAN DEFAULT true,
    "digital_products_system" BOOLEAN DEFAULT true,
    "marketplace_system" BOOLEAN DEFAULT true,
    "classified_ads_system" BOOLEAN DEFAULT true,
    "bidding_system" BOOLEAN DEFAULT true,
    "selling_license_keys_system" BOOLEAN DEFAULT true,
    "multi_vendor_system" BOOLEAN DEFAULT true,
    "membership_plans_system" BOOLEAN DEFAULT false,
    "site_lang" SMALLINT DEFAULT 2,
    "timezone" VARCHAR(100) DEFAULT 'America/Sao_Paulo',
    "application_name" VARCHAR(255),
    "selected_navigation" SMALLINT DEFAULT 1,
    "fea_categories_design" VARCHAR(30) DEFAULT 'round_boxes',
    "menu_limit" SMALLINT DEFAULT 8,
    "recaptcha_site_key" VARCHAR(500),
    "recaptcha_secret_key" VARCHAR(500),
    "recaptcha_lang" VARCHAR(30),
    "custom_header_codes" TEXT,
    "custom_footer_codes" TEXT,
    "mail_service" VARCHAR(100) DEFAULT 'swift',
    "mail_protocol" VARCHAR(20) DEFAULT 'smtp',
    "mail_encryption" VARCHAR(100) DEFAULT 'tls',
    "mail_host" VARCHAR(255),
    "mail_port" VARCHAR(20),
    "mail_username" VARCHAR(255),
    "mail_password" VARCHAR(255),
    "mail_title" VARCHAR(255),
    "mail_reply_to" VARCHAR(255) DEFAULT 'noreply@domain.com ',
    "mailjet_api_key" VARCHAR(255),
    "mailjet_secret_key" VARCHAR(255),
    "mailjet_email_address" VARCHAR(255),
    "email_verification" BOOLEAN DEFAULT false,
    "facebook_app_id" VARCHAR(500),
    "facebook_app_secret" VARCHAR(500),
    "google_client_id" VARCHAR(500),
    "google_client_secret" VARCHAR(500),
    "vk_app_id" VARCHAR(500),
    "vk_secure_key" VARCHAR(500),
    "google_analytics" TEXT,
    "promoted_products" BOOLEAN DEFAULT true,
    "multilingual_system" BOOLEAN DEFAULT true,
    "product_comments" BOOLEAN DEFAULT true,
    "comment_approval_system" BOOLEAN DEFAULT false,
    "reviews" BOOLEAN DEFAULT true,
    "blog_comments" BOOLEAN DEFAULT true,
    "slider_status" SMALLINT DEFAULT 1,
    "slider_type" VARCHAR(30) DEFAULT 'full_width',
    "slider_effect" VARCHAR(30) DEFAULT 'fade',
    "featured_categories" BOOLEAN DEFAULT true,
    "index_promoted_products" BOOLEAN DEFAULT true,
    "index_promoted_products_count" SMALLINT DEFAULT 8,
    "index_latest_products" BOOLEAN DEFAULT true,
    "index_latest_products_count" SMALLINT DEFAULT 4,
    "index_blog_slider" BOOLEAN DEFAULT true,
    "product_link_structure" VARCHAR(20) DEFAULT 'slug-id',
    "site_color" VARCHAR(100) DEFAULT 'default',
    "logo" VARCHAR(255),
    "logo_email" VARCHAR(255),
    "favicon" VARCHAR(255),
    "watermark_text" VARCHAR(255) DEFAULT 'Martketplace4U',
    "watermark_font_size" SMALLINT DEFAULT 42,
    "watermark_vrt_alignment" VARCHAR(20) DEFAULT 'center',
    "watermark_hor_alignment" VARCHAR(20) DEFAULT 'center',
    "watermark_product_images" BOOLEAN DEFAULT false,
    "watermark_blog_images" BOOLEAN DEFAULT false,
    "watermark_thumbnail_images" BOOLEAN DEFAULT false,
    "facebook_comment" TEXT,
    "facebook_comment_status" BOOLEAN DEFAULT false,
    "cache_system" BOOLEAN,
    "cache_static_system" BOOLEAN DEFAULT true,
    "refresh_cache_database_changes" BOOLEAN DEFAULT false,
    "cache_refresh_time" INTEGER DEFAULT 1800,
    "rss_system" BOOLEAN DEFAULT true,
    "approve_before_publishing" BOOLEAN DEFAULT true,
    "approve_after_editing" BOOLEAN DEFAULT false,
    "vendor_verification_system" BOOLEAN DEFAULT true,
    "email_options" TEXT,
    "mail_options_account" VARCHAR(100),
    "show_vendor_contact_information" BOOLEAN DEFAULT true,
    "guest_checkout" BOOLEAN DEFAULT false,
    "maintenance_mode_title" VARCHAR(500),
    "maintenance_mode_description" VARCHAR(2000),
    "maintenance_mode_status" BOOLEAN DEFAULT false,
    "google_adsense_code" VARCHAR(2000),
    "sort_categories" VARCHAR(30) DEFAULT 'category_order',
    "sort_parent_categories_by_order" BOOLEAN DEFAULT true,
    "pwa_status" BOOLEAN DEFAULT false,
    "pwa_logo" TEXT,
    "location_search_header" BOOLEAN DEFAULT true,
    "vendor_bulk_product_upload" BOOLEAN DEFAULT true,
    "vendors_change_shop_name" BOOLEAN DEFAULT true,
    "show_sold_products" BOOLEAN DEFAULT true,
    "newsletter_status" BOOLEAN DEFAULT true,
    "newsletter_popup" BOOLEAN DEFAULT true,
    "newsletter_image" VARCHAR(255),
    "show_customer_email_seller" BOOLEAN DEFAULT true,
    "show_customer_phone_seller" BOOLEAN DEFAULT true,
    "request_documents_vendors" BOOLEAN DEFAULT false,
    "explanation_documents_vendors" VARCHAR(500),
    "allow_free_plan_multiple_times" BOOLEAN DEFAULT false,
    "single_country_mode" BOOLEAN DEFAULT false,
    "single_country_id" INTEGER,
    "refund_system" BOOLEAN DEFAULT true,
    "affiliate_status" BOOLEAN DEFAULT false,
    "affiliate_type" VARCHAR(30) DEFAULT 'site_based',
    "affiliate_image" VARCHAR(255),
    "affiliate_commission_rate" DOUBLE PRECISION DEFAULT 0,
    "affiliate_discount_rate" DOUBLE PRECISION DEFAULT 0,
    "auto_approve_orders" BOOLEAN DEFAULT false,
    "auto_approve_orders_days" SMALLINT DEFAULT 10,
    "logo_size" VARCHAR(30) DEFAULT '160x60',
    "profile_number_of_sales" BOOLEAN DEFAULT true,
    "last_cron_update" TIMESTAMP(0),
    "version" VARCHAR(30) DEFAULT '2.5',

    CONSTRAINT "general_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "homepage_banners" (
    "id" SERIAL NOT NULL,
    "banner_url" VARCHAR(1000),
    "banner_image_path" VARCHAR(255),
    "banner_order" INTEGER NOT NULL DEFAULT 1,
    "banner_width" DOUBLE PRECISION,
    "banner_location" VARCHAR(100) DEFAULT 'featured_products',
    "banner_autoplay" BOOLEAN DEFAULT false,
    "banner_is_slider" BOOLEAN DEFAULT false,
    "lang_id" INTEGER DEFAULT 1,

    CONSTRAINT "homepage_banners_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "images" (
    "id" SERIAL NOT NULL,
    "product_id" BIGINT,
    "image_default" VARCHAR(255),
    "image_big" VARCHAR(255),
    "image_small" VARCHAR(255),
    "is_main" BOOLEAN DEFAULT false,
    "storage" VARCHAR(20) DEFAULT 'local',

    CONSTRAINT "images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "images_file_manager" (
    "id" SERIAL NOT NULL,
    "image_path" VARCHAR(255),
    "storage" VARCHAR(20) DEFAULT 'local',
    "user_id" INTEGER,

    CONSTRAINT "images_file_manager_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "images_variation" (
    "id" SERIAL NOT NULL,
    "product_id" BIGINT,
    "variation_option_id" INTEGER DEFAULT 0,
    "image_default" VARCHAR(255),
    "image_big" VARCHAR(255),
    "image_small" VARCHAR(255),
    "is_main" BOOLEAN DEFAULT false,
    "storage" VARCHAR(20) DEFAULT 'local',

    CONSTRAINT "images_variation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integrations" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(255),
    "name_key" VARCHAR(255),
    "public_key" VARCHAR(500),
    "secret_key" VARCHAR(500),
    "environment" VARCHAR(30) DEFAULT 'production',
    "status" BOOLEAN DEFAULT false,

    CONSTRAINT "integrations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invoices" (
    "id" SERIAL NOT NULL,
    "order_id" BIGINT,
    "order_number" BIGINT,
    "client_username" VARCHAR(255),
    "client_first_name" VARCHAR(100),
    "client_last_name" VARCHAR(100),
    "client_email" VARCHAR(255),
    "client_phone_number" VARCHAR(100),
    "client_tax_number" VARCHAR(255),
    "client_address" VARCHAR(500),
    "client_country" VARCHAR(100),
    "client_state" VARCHAR(100),
    "client_city" VARCHAR(100),
    "invoice_items" TEXT,
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "knowledge_base" (
    "id" SERIAL NOT NULL,
    "lang_id" SMALLINT,
    "title" VARCHAR(500),
    "slug" VARCHAR(500),
    "content" TEXT,
    "category_id" VARCHAR(50),
    "content_order" SMALLINT DEFAULT 1,
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "knowledge_base_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "knowledge_base_categories" (
    "id" SERIAL NOT NULL,
    "lang_id" INTEGER,
    "name" VARCHAR(255),
    "slug" VARCHAR(255),
    "category_order" SMALLINT,

    CONSTRAINT "knowledge_base_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "language_translations" (
    "id" SERIAL NOT NULL,
    "lang_id" INTEGER,
    "label" VARCHAR(255),
    "translation" VARCHAR(500),

    CONSTRAINT "language_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "languages" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "short_form" VARCHAR(20) NOT NULL,
    "language_code" VARCHAR(20) NOT NULL,
    "text_direction" VARCHAR(10) NOT NULL,
    "status" BOOLEAN NOT NULL DEFAULT true,
    "language_order" SMALLINT NOT NULL DEFAULT 1,
    "text_editor_lang" VARCHAR(10) DEFAULT 'en',
    "flag_path" VARCHAR(255),

    CONSTRAINT "languages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "location_cities" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "country_id" INTEGER NOT NULL,
    "state_id" INTEGER NOT NULL,

    CONSTRAINT "location_cities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "location_countries" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "continent_code" VARCHAR(10),
    "status" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "location_countries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "location_states" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "country_id" SMALLINT NOT NULL,

    CONSTRAINT "location_states_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media" (
    "id" SERIAL NOT NULL,
    "product_id" BIGINT,
    "media_type" VARCHAR(20),
    "file_name" VARCHAR(255),
    "storage" VARCHAR(20) DEFAULT 'local',

    CONSTRAINT "media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "membership_plans" (
    "id" SERIAL NOT NULL,
    "title_array" TEXT,
    "number_of_ads" INTEGER,
    "number_of_days" INTEGER,
    "price" BIGINT,
    "is_free" BOOLEAN DEFAULT false,
    "is_unlimited_number_of_ads" BOOLEAN DEFAULT false,
    "is_unlimited_time" BOOLEAN DEFAULT false,
    "features_array" TEXT,
    "plan_order" SMALLINT DEFAULT 1,
    "is_popular" BOOLEAN DEFAULT false,

    CONSTRAINT "membership_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "membership_transactions" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER,
    "plan_id" INTEGER,
    "plan_title" VARCHAR(500),
    "payment_method" VARCHAR(100),
    "payment_id" VARCHAR(255),
    "payment_amount" VARCHAR(50),
    "currency" VARCHAR(20),
    "global_taxes_data" TEXT,
    "payment_status" VARCHAR(50),
    "ip_address" VARCHAR(100),
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "membership_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "migrations" (
    "id" BIGSERIAL NOT NULL,
    "version" VARCHAR(255) NOT NULL,
    "class" VARCHAR(255) NOT NULL,
    "group" VARCHAR(255) NOT NULL,
    "namespace" VARCHAR(255) NOT NULL,
    "time" INTEGER NOT NULL,
    "batch" INTEGER NOT NULL,

    CONSTRAINT "migrations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_products" (
    "id" SERIAL NOT NULL,
    "order_id" BIGINT NOT NULL,
    "seller_id" INTEGER,
    "buyer_id" INTEGER,
    "buyer_type" VARCHAR(20),
    "product_id" BIGINT,
    "product_type" VARCHAR(20) DEFAULT 'physical',
    "listing_type" VARCHAR(20),
    "product_title" VARCHAR(500),
    "product_slug" VARCHAR(500),
    "product_unit_price" BIGINT,
    "product_quantity" INTEGER,
    "product_currency" VARCHAR(20),
    "product_vat_rate" DOUBLE PRECISION DEFAULT 0,
    "product_vat" BIGINT DEFAULT 0,
    "product_total_price" BIGINT,
    "variation_option_ids" VARCHAR(255),
    "commission_rate" SMALLINT,
    "order_status" VARCHAR(50),
    "is_approved" BOOLEAN DEFAULT false,
    "shipping_tracking_number" VARCHAR(255),
    "shipping_tracking_id" VARCHAR(255),
    "shipping_tracking_url" VARCHAR(500),
    "shipping_method" VARCHAR(255),
    "seller_shipping_cost" BIGINT,
    "updated_at" TIMESTAMP(0),
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_seller_invoices" (
    "id" SERIAL NOT NULL,
    "order_id" INTEGER NOT NULL,
    "seller_id" INTEGER NOT NULL,
    "invoice_xml" TEXT NOT NULL,
    "invoice_number" VARCHAR(100),
    "invoice_series" VARCHAR(20),
    "invoice_key" VARCHAR(50),
    "uploaded_at" TIMESTAMP(0),
    "uploaded_by" INTEGER,
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_seller_invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "orders" (
    "id" SERIAL NOT NULL,
    "order_number" BIGINT,
    "buyer_id" INTEGER NOT NULL,
    "buyer_type" VARCHAR(20),
    "price_subtotal" VARCHAR(50),
    "price_vat" BIGINT DEFAULT 0,
    "price_shipping" VARCHAR(50),
    "price_total" VARCHAR(50),
    "price_currency" VARCHAR(50),
    "coupon_code" VARCHAR(255),
    "coupon_products" TEXT,
    "coupon_discount" BIGINT,
    "coupon_discount_rate" SMALLINT DEFAULT 0,
    "coupon_seller_id" INTEGER,
    "status" BOOLEAN DEFAULT false,
    "transaction_fee_rate" DOUBLE PRECISION,
    "transaction_fee" BIGINT,
    "global_taxes_data" TEXT,
    "payment_method" VARCHAR(50),
    "payment_status" VARCHAR(50),
    "shipping" TEXT,
    "shipping_data" TEXT,
    "affiliate_data" TEXT,
    "status_bling" "orders_status_bling" DEFAULT 'P',
    "updated_at" TIMESTAMP(0),
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,
    "stock_reservation_state" VARCHAR(24) DEFAULT 'legacy',
    "stock_reserved_until" BIGINT,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pages" (
    "id" SERIAL NOT NULL,
    "lang_id" INTEGER DEFAULT 1,
    "title" VARCHAR(500),
    "slug" VARCHAR(500),
    "description" VARCHAR(500),
    "keywords" VARCHAR(500),
    "page_content" TEXT,
    "page_order" INTEGER DEFAULT 1,
    "visibility" BOOLEAN DEFAULT true,
    "title_active" BOOLEAN DEFAULT true,
    "location" VARCHAR(50) DEFAULT 'information',
    "is_custom" BOOLEAN NOT NULL DEFAULT true,
    "page_default_name" VARCHAR(255),
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pages_vendor" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER,
    "content_shop_policies" TEXT,
    "status_shop_policies" BOOLEAN DEFAULT false,

    CONSTRAINT "pages_vendor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_gateways" (
    "id" SERIAL NOT NULL,
    "name" VARCHAR(255),
    "name_key" VARCHAR(255),
    "public_key" VARCHAR(500),
    "secret_key" VARCHAR(500),
    "other_key" VARCHAR(500),
    "wallet_uuid" VARCHAR(100),
    "merchant_id" VARCHAR(100),
    "environment" VARCHAR(30) DEFAULT 'production',
    "base_currency" VARCHAR(30) DEFAULT 'all',
    "transaction_fee" DOUBLE PRECISION,
    "pix_discount" DOUBLE PRECISION,
    "tax_credit" DOUBLE PRECISION,
    "status" BOOLEAN DEFAULT false,
    "logos" VARCHAR(500),
    "asaas_escrow_days" INTEGER DEFAULT 0,
    "asaas_escrow_fee_payer" SMALLINT DEFAULT 1,
    "asaas_payout_days" INTEGER DEFAULT 15,

    CONSTRAINT "payment_gateways_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_settings" (
    "id" SERIAL NOT NULL,
    "default_currency" VARCHAR(30) DEFAULT 'BRL',
    "allow_all_currencies_for_classied" BOOLEAN DEFAULT true,
    "currency_converter" BOOLEAN DEFAULT false,
    "auto_update_exchange_rates" BOOLEAN DEFAULT true,
    "currency_converter_api" VARCHAR(100),
    "currency_converter_api_key" VARCHAR(255),
    "bank_transfer_enabled" BOOLEAN DEFAULT false,
    "bank_transfer_accounts" TEXT,
    "cash_on_delivery_enabled" BOOLEAN DEFAULT true,
    "cash_on_delivery_debt_limit" BIGINT DEFAULT 1000,
    "price_per_day" BIGINT DEFAULT 1,
    "price_per_month" BIGINT DEFAULT 3,
    "free_product_promotion" BOOLEAN DEFAULT false,
    "payout_paypal_enabled" BOOLEAN DEFAULT true,
    "payout_bitcoin_enabled" BOOLEAN DEFAULT false,
    "payout_iban_enabled" BOOLEAN DEFAULT true,
    "payout_swift_enabled" BOOLEAN DEFAULT true,
    "min_payout_paypal" BIGINT DEFAULT 5000,
    "min_payout_bitcoin" BIGINT DEFAULT 5000,
    "min_payout_iban" BIGINT DEFAULT 5000,
    "min_payout_swift" BIGINT DEFAULT 50000,
    "commission_rate" DOUBLE PRECISION DEFAULT 0,
    "vat_status" BOOLEAN DEFAULT true,
    "wallet_deposit" BOOLEAN DEFAULT true,
    "pay_with_wallet_balance" BOOLEAN DEFAULT true,
    "additional_invoice_info" TEXT,

    CONSTRAINT "payment_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" SERIAL NOT NULL,
    "payment_method" VARCHAR(50),
    "payment_id" VARCHAR(100) NOT NULL,
    "user_id" INTEGER NOT NULL,
    "product_id" BIGINT NOT NULL,
    "currency" VARCHAR(20),
    "payment_amount" VARCHAR(50),
    "payer_email" VARCHAR(100),
    "payment_status" VARCHAR(50),
    "purchased_plan" VARCHAR(255),
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payouts" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER,
    "payout_method" VARCHAR(100),
    "amount" BIGINT,
    "currency" VARCHAR(20),
    "status" BOOLEAN DEFAULT false,
    "created_at" TIMESTAMP(0),

    CONSTRAINT "payouts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_details" (
    "id" SERIAL NOT NULL,
    "product_id" BIGINT,
    "lang_id" SMALLINT,
    "title" VARCHAR(500),
    "description" TEXT,
    "short_description" VARCHAR(500),

    CONSTRAINT "product_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_license_keys" (
    "id" SERIAL NOT NULL,
    "product_id" BIGINT,
    "license_key" VARCHAR(500),
    "is_used" BOOLEAN DEFAULT false,

    CONSTRAINT "product_license_keys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_search_indexes" (
    "id" SERIAL NOT NULL,
    "product_id" BIGINT,
    "lang_id" INTEGER,
    "search_index" VARCHAR(1000),

    CONSTRAINT "product_search_indexes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_settings" (
    "id" SERIAL NOT NULL,
    "marketplace_sku" BOOLEAN DEFAULT true,
    "marketplace_variations" BOOLEAN DEFAULT true,
    "marketplace_shipping" BOOLEAN DEFAULT true,
    "marketplace_product_location" BOOLEAN DEFAULT false,
    "classified_price" BOOLEAN DEFAULT true,
    "classified_price_required" BOOLEAN DEFAULT true,
    "classified_product_location" BOOLEAN DEFAULT false,
    "classified_external_link" BOOLEAN DEFAULT true,
    "physical_demo_url" BOOLEAN DEFAULT false,
    "physical_video_preview" BOOLEAN DEFAULT true,
    "physical_audio_preview" BOOLEAN DEFAULT true,
    "digital_demo_url" BOOLEAN DEFAULT true,
    "digital_video_preview" BOOLEAN DEFAULT true,
    "digital_audio_preview" BOOLEAN DEFAULT true,
    "digital_external_link" BOOLEAN DEFAULT true,
    "digital_allowed_file_extensions" VARCHAR(500) DEFAULT 'zip',
    "is_product_image_required" BOOLEAN DEFAULT true,
    "image_file_format" VARCHAR(30) DEFAULT 'JPG',
    "product_image_limit" SMALLINT DEFAULT 20,
    "brand_status" BOOLEAN DEFAULT false,
    "is_brand_optional" BOOLEAN DEFAULT true,
    "brand_where_to_display" SMALLINT DEFAULT 2,
    "max_file_size_image" BIGINT DEFAULT 10485760,
    "max_file_size_video" BIGINT DEFAULT 31457280,
    "max_file_size_audio" BIGINT DEFAULT 10485760,
    "sitemap_frequency" VARCHAR(30) DEFAULT 'monthly',
    "sitemap_last_modification" VARCHAR(30) DEFAULT 'server_response',
    "sitemap_priority" VARCHAR(30) DEFAULT 'automatically',
    "pagination_per_page" SMALLINT DEFAULT 60,
    "sort_by_featured_products" BOOLEAN DEFAULT true,

    CONSTRAINT "product_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_tags" (
    "id" SERIAL NOT NULL,
    "tag" VARCHAR(255),
    "product_id" BIGINT,
    "lang_id" INTEGER,

    CONSTRAINT "product_tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "products" (
    "id" BIGSERIAL NOT NULL,
    "slug" VARCHAR(500),
    "product_type" VARCHAR(20) DEFAULT 'physical',
    "listing_type" VARCHAR(20) DEFAULT 'sell_on_site',
    "sku" VARCHAR(100),
    "category_id" INTEGER,
    "price" BIGINT,
    "price_discounted" BIGINT,
    "currency" VARCHAR(20),
    "height" DECIMAL(10,2),
    "width" DECIMAL(10,2),
    "depth" DECIMAL(10,2),
    "weight" DECIMAL(10,6),
    "discount_rate" SMALLINT DEFAULT 0,
    "vat_rate" DOUBLE PRECISION DEFAULT 0,
    "user_id" INTEGER DEFAULT 1,
    "status" BOOLEAN NOT NULL DEFAULT false,
    "is_promoted" BOOLEAN DEFAULT false,
    "promote_start_date" TIMESTAMP(0),
    "promote_end_date" TIMESTAMP(0),
    "promote_plan" VARCHAR(100),
    "promote_day" INTEGER,
    "is_special_offer" BOOLEAN DEFAULT false,
    "special_offer_date" TIMESTAMP(0),
    "visibility" BOOLEAN NOT NULL DEFAULT true,
    "rating" VARCHAR(50) DEFAULT '0',
    "pageviews" INTEGER DEFAULT 0,
    "demo_url" VARCHAR(1000),
    "external_link" VARCHAR(1000),
    "files_included" VARCHAR(255),
    "stock" INTEGER DEFAULT 1,
    "shipping_class_id" INTEGER,
    "shipping_delivery_time_id" INTEGER,
    "multiple_sale" BOOLEAN DEFAULT true,
    "digital_file_download_link" VARCHAR(500),
    "country_id" INTEGER DEFAULT 0,
    "state_id" INTEGER DEFAULT 0,
    "city_id" INTEGER DEFAULT 0,
    "address" VARCHAR(500),
    "zip_code" VARCHAR(50),
    "brand_id" INTEGER DEFAULT 0,
    "is_sold" BOOLEAN DEFAULT false,
    "is_deleted" BOOLEAN DEFAULT false,
    "is_draft" BOOLEAN DEFAULT false,
    "is_edited" BOOLEAN DEFAULT false,
    "is_active" BOOLEAN DEFAULT true,
    "is_free_product" BOOLEAN DEFAULT false,
    "is_rejected" BOOLEAN DEFAULT false,
    "reject_reason" VARCHAR(1000),
    "is_affiliate" BOOLEAN DEFAULT false,
    "updated_at" TIMESTAMP(0),
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "promoted_transactions" (
    "id" SERIAL NOT NULL,
    "payment_method" VARCHAR(100),
    "payment_id" VARCHAR(255),
    "user_id" INTEGER,
    "product_id" BIGINT,
    "currency" VARCHAR(20),
    "payment_amount" VARCHAR(50),
    "payment_status" VARCHAR(50),
    "purchased_plan" VARCHAR(255),
    "day_count" INTEGER,
    "global_taxes_data" TEXT,
    "ip_address" VARCHAR(100),
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "promoted_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quote_requests" (
    "id" SERIAL NOT NULL,
    "product_id" BIGINT,
    "product_title" VARCHAR(500),
    "product_quantity" INTEGER DEFAULT 1,
    "seller_id" INTEGER,
    "buyer_id" INTEGER,
    "status" VARCHAR(20) DEFAULT 'pending',
    "price_offered" BIGINT,
    "price_currency" VARCHAR(20),
    "is_buyer_deleted" BOOLEAN DEFAULT false,
    "is_seller_deleted" BOOLEAN DEFAULT false,
    "variation_option_ids" VARCHAR(255),
    "updated_at" TIMESTAMP(0),
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quote_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refund_requests" (
    "id" SERIAL NOT NULL,
    "buyer_id" INTEGER,
    "seller_id" INTEGER,
    "order_id" INTEGER,
    "order_number" BIGINT,
    "order_product_id" BIGINT,
    "status" BOOLEAN DEFAULT false,
    "is_completed" BOOLEAN DEFAULT false,
    "updated_at" TIMESTAMP(0),
    "created_at" TIMESTAMP(0),

    CONSTRAINT "refund_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "refund_requests_messages" (
    "id" SERIAL NOT NULL,
    "request_id" INTEGER,
    "user_id" INTEGER,
    "is_buyer" BOOLEAN NOT NULL DEFAULT true,
    "message" TEXT,
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refund_requests_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reviews" (
    "id" SERIAL NOT NULL,
    "product_id" BIGINT,
    "user_id" INTEGER,
    "rating" INTEGER,
    "review" VARCHAR(10000),
    "ip_address" VARCHAR(50),
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roles_permissions" (
    "id" SERIAL NOT NULL,
    "role_name" TEXT,
    "permissions" TEXT,
    "is_super_admin" BOOLEAN DEFAULT false,
    "is_default" BOOLEAN DEFAULT false,
    "is_admin" BOOLEAN DEFAULT false,
    "is_vendor" BOOLEAN DEFAULT false,
    "is_member" BOOLEAN DEFAULT false,

    CONSTRAINT "roles_permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "routes" (
    "id" SERIAL NOT NULL,
    "route_key" VARCHAR(100),
    "route" VARCHAR(100),

    CONSTRAINT "routes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "settings" (
    "id" SERIAL NOT NULL,
    "lang_id" INTEGER DEFAULT 1,
    "site_font" SMALLINT DEFAULT 19,
    "dashboard_font" SMALLINT DEFAULT 22,
    "site_title" VARCHAR(255),
    "homepage_title" VARCHAR(255) DEFAULT 'Home',
    "site_description" VARCHAR(500),
    "keywords" VARCHAR(500),
    "social_media_data" TEXT,
    "about_footer" VARCHAR(1000),
    "contact_text" TEXT,
    "contact_address" VARCHAR(500),
    "contact_email" VARCHAR(255),
    "contact_phone" VARCHAR(255),
    "copyright" VARCHAR(500),
    "cookies_warning" BOOLEAN DEFAULT false,
    "cookies_warning_text" TEXT,
    "affiliate_description" TEXT,
    "affiliate_content" TEXT,
    "affiliate_faq" TEXT,
    "affiliate_works" TEXT,
    "bulk_upload_documentation" TEXT,
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipping_addresses" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER,
    "title" VARCHAR(255),
    "first_name" VARCHAR(255),
    "last_name" VARCHAR(255),
    "email" VARCHAR(100),
    "phone_number" VARCHAR(100),
    "number" VARCHAR(50),
    "neighborhood" VARCHAR(255),
    "address_info" VARCHAR(500),
    "address" VARCHAR(500),
    "uf" VARCHAR(2),
    "country_id" VARCHAR(20),
    "state_id" INTEGER,
    "city" VARCHAR(255),
    "zip_code" VARCHAR(50),
    "address_type" VARCHAR(30) DEFAULT 'shipping',
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shipping_addresses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipping_classes" (
    "id" SERIAL NOT NULL,
    "name_array" TEXT,
    "user_id" INTEGER,
    "status" BOOLEAN DEFAULT true,

    CONSTRAINT "shipping_classes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipping_delivery_times" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER,
    "option_array" TEXT,

    CONSTRAINT "shipping_delivery_times_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipping_integrations" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER,
    "integration_name" VARCHAR(255),
    "access_token" VARCHAR(1500),
    "refresh_token" VARCHAR(1500),
    "token_type" VARCHAR(50),
    "expires_in" INTEGER,
    "token_expires_at" TIMESTAMP(0),
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shipping_integrations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipping_rate_tables" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "carrier" VARCHAR(100) NOT NULL,
    "service" VARCHAR(100) NOT NULL,
    "origin_zip" CHAR(8) NOT NULL,
    "valid_from" DATE NOT NULL,
    "valid_until" DATE,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "config_json" TEXT NOT NULL,
    "rates_json" TEXT NOT NULL,
    "coverage_json" TEXT NOT NULL,
    "rate_count" INTEGER NOT NULL,
    "source_name" VARCHAR(255) NOT NULL,
    "updated_at" TIMESTAMP(0) NOT NULL,

    CONSTRAINT "shipping_rate_tables_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipping_zone_locations" (
    "id" SERIAL NOT NULL,
    "zone_id" INTEGER NOT NULL,
    "user_id" INTEGER,
    "continent_code" VARCHAR(10),
    "country_id" INTEGER DEFAULT 0,
    "state_id" INTEGER DEFAULT 0,

    CONSTRAINT "shipping_zone_locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipping_zone_methods" (
    "id" SERIAL NOT NULL,
    "name_array" TEXT,
    "zone_id" INTEGER,
    "user_id" INTEGER,
    "method_type" VARCHAR(100),
    "flat_rate_cost_calculation_type" VARCHAR(100),
    "flat_rate_cost" BIGINT,
    "flat_rate_class_costs_array" TEXT,
    "local_pickup_cost" BIGINT,
    "free_shipping_min_amount" BIGINT,
    "status" BOOLEAN DEFAULT true,

    CONSTRAINT "shipping_zone_methods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipping_zones" (
    "id" SERIAL NOT NULL,
    "name_array" TEXT,
    "estimated_delivery" TEXT,
    "user_id" INTEGER,

    CONSTRAINT "shipping_zones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "slider" (
    "id" SERIAL NOT NULL,
    "lang_id" SMALLINT DEFAULT 1,
    "title" VARCHAR(255),
    "description" VARCHAR(1000),
    "link" TEXT,
    "item_order" SMALLINT DEFAULT 1,
    "button_text" VARCHAR(255),
    "animation_title" VARCHAR(50) DEFAULT 'none',
    "animation_description" VARCHAR(50) DEFAULT 'none',
    "animation_button" VARCHAR(50) DEFAULT 'none',
    "image" VARCHAR(255),
    "image_mobile" VARCHAR(255),
    "text_color" VARCHAR(30) DEFAULT '#ffffff',
    "button_color" VARCHAR(30) DEFAULT '#222222',
    "button_text_color" VARCHAR(30) DEFAULT '#ffffff',

    CONSTRAINT "slider_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stock_reservations" (
    "order_id" INTEGER NOT NULL,
    "resource_type" VARCHAR(24) NOT NULL,
    "resource_id" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,

    CONSTRAINT "stock_reservations_pkey" PRIMARY KEY ("order_id","resource_type","resource_id")
);

-- CreateTable
CREATE TABLE "storage_settings" (
    "id" SERIAL NOT NULL,
    "storage" VARCHAR(255) DEFAULT 'local',
    "aws_key" VARCHAR(255),
    "aws_secret" VARCHAR(255),
    "aws_bucket" VARCHAR(255),
    "aws_region" VARCHAR(255) DEFAULT 'us-west-2',

    CONSTRAINT "storage_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscribers" (
    "id" SERIAL NOT NULL,
    "email" VARCHAR(255),
    "token" VARCHAR(255),
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscribers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_subtickets" (
    "id" SERIAL NOT NULL,
    "ticket_id" INTEGER,
    "user_id" INTEGER,
    "message" TEXT,
    "attachments" TEXT,
    "is_support_reply" BOOLEAN DEFAULT false,
    "storage" VARCHAR(20) DEFAULT 'local',
    "created_at" TIMESTAMP(0),

    CONSTRAINT "support_subtickets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_tickets" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER,
    "name" VARCHAR(255),
    "email" VARCHAR(255),
    "subject" VARCHAR(500),
    "is_guest" BOOLEAN DEFAULT false,
    "status" SMALLINT DEFAULT 1,
    "updated_at" TIMESTAMP(0),
    "created_at" TIMESTAMP(0),

    CONSTRAINT "support_tickets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "taxes" (
    "id" SERIAL NOT NULL,
    "name_data" TEXT,
    "tax_rate" DOUBLE PRECISION NOT NULL,
    "is_all_countries" BOOLEAN DEFAULT false,
    "country_ids" TEXT,
    "state_ids" TEXT,
    "product_sales" BOOLEAN DEFAULT true,
    "service_payments" BOOLEAN DEFAULT true,
    "status" BOOLEAN DEFAULT true,
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "taxes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transactions" (
    "id" SERIAL NOT NULL,
    "payment_method" VARCHAR(50),
    "payment_id" VARCHAR(100),
    "order_id" INTEGER,
    "user_id" INTEGER,
    "user_type" VARCHAR(30),
    "currency" VARCHAR(20),
    "payment_amount" VARCHAR(50),
    "payment_status" VARCHAR(50),
    "ip_address" VARCHAR(100),
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_login_activities" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER,
    "ip_address" VARCHAR(100),
    "user_agent" TEXT,
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_login_activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" SERIAL NOT NULL,
    "username" VARCHAR(255),
    "slug" VARCHAR(255),
    "email" VARCHAR(255) DEFAULT 'name@domain.com',
    "email_status" BOOLEAN DEFAULT false,
    "token" VARCHAR(500),
    "password" VARCHAR(255),
    "role_id" SMALLINT DEFAULT 3,
    "balance" BIGINT DEFAULT 0,
    "number_of_sales" INTEGER DEFAULT 0,
    "user_type" VARCHAR(20) DEFAULT 'registered',
    "facebook_id" VARCHAR(255),
    "google_id" VARCHAR(255),
    "vkontakte_id" VARCHAR(255),
    "avatar" VARCHAR(255),
    "cover_image" VARCHAR(255),
    "cover_image_type" VARCHAR(30) DEFAULT 'full_width',
    "banned" BOOLEAN DEFAULT false,
    "first_name" VARCHAR(100),
    "last_name" VARCHAR(100),
    "about_me" VARCHAR(5000),
    "phone_number" VARCHAR(50),
    "country_id" INTEGER,
    "state_id" INTEGER,
    "city_id" INTEGER,
    "address" VARCHAR(500),
    "zip_code" VARCHAR(50),
    "show_email" BOOLEAN DEFAULT false,
    "show_phone" BOOLEAN DEFAULT false,
    "show_location" BOOLEAN DEFAULT false,
    "social_media_data" TEXT,
    "last_seen" TIMESTAMP(0),
    "show_rss_feeds" BOOLEAN DEFAULT false,
    "send_email_new_message" BOOLEAN DEFAULT false,
    "is_active_shop_request" BOOLEAN DEFAULT false,
    "shop_request_reject_reason" TEXT,
    "shop_request_date" TIMESTAMP(0),
    "vendor_documents" VARCHAR(1000),
    "is_membership_plan_expired" BOOLEAN DEFAULT false,
    "is_used_free_plan" BOOLEAN DEFAULT false,
    "cash_on_delivery" BOOLEAN DEFAULT false,
    "is_fixed_vat" BOOLEAN DEFAULT false,
    "fixed_vat_rate" DOUBLE PRECISION DEFAULT 0,
    "vat_rates_data" TEXT,
    "vat_rates_data_state" TEXT,
    "is_affiliate" BOOLEAN DEFAULT false,
    "vendor_affiliate_status" BOOLEAN DEFAULT false,
    "affiliate_commission_rate" DOUBLE PRECISION DEFAULT 0,
    "affiliate_discount_rate" DOUBLE PRECISION DEFAULT 0,
    "tax_registration_number" VARCHAR(255),
    "vacation_mode" BOOLEAN DEFAULT false,
    "vacation_message" TEXT,
    "commission_debt" BIGINT,
    "account_delete_req" BOOLEAN DEFAULT false,
    "account_delete_req_date" TIMESTAMP(0),
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users_membership_plans" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER,
    "plan_id" INTEGER,
    "plan_title" VARCHAR(500),
    "number_of_ads" INTEGER,
    "number_of_days" INTEGER,
    "price" BIGINT,
    "currency" VARCHAR(20) DEFAULT 'BRL',
    "is_free" BOOLEAN DEFAULT false,
    "is_unlimited_number_of_ads" BOOLEAN DEFAULT false,
    "is_unlimited_time" BOOLEAN DEFAULT false,
    "payment_method" VARCHAR(50),
    "payment_status" VARCHAR(50),
    "plan_status" BOOLEAN DEFAULT false,
    "plan_start_date" TIMESTAMP(0),
    "plan_end_date" TIMESTAMP(0),

    CONSTRAINT "users_membership_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users_payout_accounts" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER,
    "payout_paypal_email" VARCHAR(255),
    "payout_bitcoin_address" VARCHAR(500),
    "iban_full_name" VARCHAR(255),
    "iban_country_id" VARCHAR(20),
    "iban_bank_name" VARCHAR(255),
    "iban_number" VARCHAR(500),
    "swift_full_name" VARCHAR(255),
    "swift_address" VARCHAR(500),
    "swift_state" VARCHAR(255),
    "swift_city" VARCHAR(255),
    "swift_postcode" VARCHAR(100),
    "swift_country_id" VARCHAR(20),
    "swift_bank_account_holder_name" VARCHAR(255),
    "swift_iban" VARCHAR(255),
    "swift_code" VARCHAR(255),
    "swift_bank_name" VARCHAR(255),
    "swift_bank_branch_city" VARCHAR(255),
    "swift_bank_branch_country_id" VARCHAR(20),

    CONSTRAINT "users_payout_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "variation_options" (
    "id" SERIAL NOT NULL,
    "variation_id" INTEGER,
    "product_id" BIGINT DEFAULT 0,
    "parent_id" INTEGER DEFAULT 0,
    "option_names" TEXT,
    "sku" VARCHAR(100),
    "stock" INTEGER,
    "color" VARCHAR(30),
    "price" BIGINT,
    "price_discounted" BIGINT,
    "discount_rate" SMALLINT,
    "is_default" BOOLEAN DEFAULT false,
    "use_default_price" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "variation_options_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "variations" (
    "id" SERIAL NOT NULL,
    "product_id" BIGINT,
    "user_id" INTEGER,
    "parent_id" INTEGER DEFAULT 0,
    "label_names" TEXT,
    "variation_type" VARCHAR(50),
    "insert_type" VARCHAR(10) DEFAULT 'new',
    "option_display_type" VARCHAR(30) DEFAULT 'text',
    "show_images_on_slider" BOOLEAN DEFAULT false,
    "use_different_price" BOOLEAN DEFAULT false,
    "is_visible" BOOLEAN DEFAULT true,

    CONSTRAINT "variations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wallet_deposits" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER,
    "payment_method" VARCHAR(50),
    "payment_id" VARCHAR(100),
    "deposit_amount" VARCHAR(30),
    "currency" VARCHAR(20) DEFAULT 'BRL',
    "payment_status" BOOLEAN DEFAULT false,
    "ip_address" VARCHAR(100),
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wallet_deposits_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wallet_expenses" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER,
    "payment_id" VARCHAR(100),
    "expense_item_id" VARCHAR(30),
    "expense_type" VARCHAR(255),
    "expense_amount" BIGINT,
    "expense_detail" VARCHAR(255),
    "currency" VARCHAR(20) DEFAULT 'BRL',
    "created_at" TIMESTAMP(0) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wallet_expenses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wishlist" (
    "id" SERIAL NOT NULL,
    "product_id" BIGINT,
    "user_id" INTEGER,

    CONSTRAINT "wishlist_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "asaas_accounts_document_hash_environment" ON "asaas_accounts"("document_hash", "environment");

-- CreateIndex
CREATE UNIQUE INDEX "asaas_accounts_wallet_id_environment" ON "asaas_accounts"("wallet_id", "environment");

-- CreateIndex
CREATE INDEX "asaas_order_splits_order_id" ON "asaas_order_splits"("order_id");

-- CreateIndex
CREATE UNIQUE INDEX "asaas_payments_external_reference" ON "asaas_payments"("external_reference");

-- CreateIndex
CREATE UNIQUE INDEX "asaas_payments_payment_id" ON "asaas_payments"("payment_id");

-- CreateIndex
CREATE UNIQUE INDEX "asaas_payouts_external_reference" ON "asaas_payouts"("external_reference");

-- CreateIndex
CREATE UNIQUE INDEX "asaas_payouts_transfer_id" ON "asaas_payouts"("transfer_id");

-- CreateIndex
CREATE INDEX "asaas_payouts_status_checked_at" ON "asaas_payouts"("status", "checked_at");

-- CreateIndex
CREATE UNIQUE INDEX "asaas_payouts_order_id_seller_id" ON "asaas_payouts"("order_id", "seller_id");

-- CreateIndex
CREATE INDEX "blog_categories_idx_lang_id" ON "blog_categories"("lang_id");

-- CreateIndex
CREATE INDEX "blog_comments_idx_post_id" ON "blog_comments"("post_id");

-- CreateIndex
CREATE INDEX "blog_comments_idx_user_id" ON "blog_comments"("user_id");

-- CreateIndex
CREATE INDEX "blog_posts_idx_category_id" ON "blog_posts"("category_id");

-- CreateIndex
CREATE INDEX "blog_posts_idx_lang_id" ON "blog_posts"("lang_id");

-- CreateIndex
CREATE INDEX "blog_tags_idx_post_id" ON "blog_tags"("post_id");

-- CreateIndex
CREATE INDEX "bulk_product_image_batch_items_idx_bulk_image_items_progress" ON "bulk_product_image_batch_items"("batch_id", "status");

-- CreateIndex
CREATE INDEX "bulk_product_image_batch_items_idx_bulk_image_items_sku" ON "bulk_product_image_batch_items"("batch_id", "sku", "image_order");

-- CreateIndex
CREATE INDEX "bulk_product_image_batch_products_idx_bulk_image_batch_8b4aa50a" ON "bulk_product_image_batch_products"("batch_id", "sku");

-- CreateIndex
CREATE INDEX "bulk_product_image_batches_idx_bulk_image_batches_claim" ON "bulk_product_image_batches"("status", "lease_until");

-- CreateIndex
CREATE INDEX "bulk_product_image_batches_idx_bulk_image_batches_seller" ON "bulk_product_image_batches"("seller_id", "id");

-- CreateIndex
CREATE INDEX "categories_idx_category_order" ON "categories"("category_order");

-- CreateIndex
CREATE INDEX "categories_idx_featured_order" ON "categories"("featured_order");

-- CreateIndex
CREATE INDEX "categories_idx_is_featured" ON "categories"("is_featured");

-- CreateIndex
CREATE INDEX "categories_idx_level" ON "categories"("level");

-- CreateIndex
CREATE INDEX "categories_idx_parent_id" ON "categories"("parent_id");

-- CreateIndex
CREATE INDEX "categories_idx_parent_tree" ON "categories"("parent_tree");

-- CreateIndex
CREATE INDEX "categories_idx_show_on_main_menu" ON "categories"("show_on_main_menu");

-- CreateIndex
CREATE INDEX "categories_idx_show_products_on_index" ON "categories"("show_products_on_index");

-- CreateIndex
CREATE INDEX "categories_idx_slug" ON "categories"("slug");

-- CreateIndex
CREATE INDEX "categories_idx_tree_id" ON "categories"("tree_id");

-- CreateIndex
CREATE INDEX "categories_idx_visibility" ON "categories"("visibility");

-- CreateIndex
CREATE INDEX "categories_lang_idx_category_id" ON "categories_lang"("category_id");

-- CreateIndex
CREATE INDEX "categories_lang_idx_lang_id" ON "categories_lang"("lang_id");

-- CreateIndex
CREATE INDEX "chat_idx_receiver_id" ON "chat"("receiver_id");

-- CreateIndex
CREATE INDEX "chat_idx_sender_id" ON "chat"("sender_id");

-- CreateIndex
CREATE INDEX "chat_messages_idx_conversation_id" ON "chat_messages"("chat_id");

-- CreateIndex
CREATE INDEX "chat_messages_idx_deleted_user_id" ON "chat_messages"("deleted_user_id");

-- CreateIndex
CREATE INDEX "chat_messages_idx_is_read" ON "chat_messages"("is_read");

-- CreateIndex
CREATE INDEX "chat_messages_idx_receiver_id" ON "chat_messages"("receiver_id");

-- CreateIndex
CREATE INDEX "chat_messages_idx_sender_id" ON "chat_messages"("sender_id");

-- CreateIndex
CREATE INDEX "ci_sessions_ci_sessions_timestamp" ON "ci_sessions"("timestamp");

-- CreateIndex
CREATE INDEX "ci_sessions_idx_session_id" ON "ci_sessions"("id");

-- CreateIndex
CREATE INDEX "comments_idx_parent_id" ON "comments"("parent_id");

-- CreateIndex
CREATE INDEX "comments_idx_product_id" ON "comments"("product_id");

-- CreateIndex
CREATE INDEX "comments_idx_status" ON "comments"("status");

-- CreateIndex
CREATE INDEX "comments_idx_user_id" ON "comments"("user_id");

-- CreateIndex
CREATE INDEX "coupon_products_idx_coupon_id" ON "coupon_products"("coupon_id");

-- CreateIndex
CREATE INDEX "coupon_products_idx_product_id" ON "coupon_products"("product_id");

-- CreateIndex
CREATE INDEX "custom_fields_idx_field_order" ON "custom_fields"("field_order");

-- CreateIndex
CREATE INDEX "custom_fields_idx_is_product_filter" ON "custom_fields"("is_product_filter");

-- CreateIndex
CREATE INDEX "custom_fields_idx_status" ON "custom_fields"("status");

-- CreateIndex
CREATE INDEX "custom_fields_idx_where_to_display" ON "custom_fields"("where_to_display");

-- CreateIndex
CREATE INDEX "custom_fields_category_idx_category_id" ON "custom_fields_category"("category_id");

-- CreateIndex
CREATE INDEX "custom_fields_category_idx_field_id" ON "custom_fields_category"("field_id");

-- CreateIndex
CREATE INDEX "custom_fields_options_idx_field_id" ON "custom_fields_options"("field_id");

-- CreateIndex
CREATE INDEX "custom_fields_options_idx_option_key" ON "custom_fields_options"("option_key");

-- CreateIndex
CREATE INDEX "custom_fields_product_idx_field_id" ON "custom_fields_product"("field_id");

-- CreateIndex
CREATE INDEX "custom_fields_product_idx_product_filter_key" ON "custom_fields_product"("product_filter_key");

-- CreateIndex
CREATE INDEX "custom_fields_product_idx_product_id" ON "custom_fields_product"("product_id");

-- CreateIndex
CREATE INDEX "custom_fields_product_idx_selected_option_id" ON "custom_fields_product"("selected_option_id");

-- CreateIndex
CREATE INDEX "digital_files_idx_product_id" ON "digital_files"("product_id");

-- CreateIndex
CREATE INDEX "digital_files_idx_user_id" ON "digital_files"("user_id");

-- CreateIndex
CREATE INDEX "digital_sales_idx_buyer_id" ON "digital_sales"("buyer_id");

-- CreateIndex
CREATE INDEX "digital_sales_idx_order_id" ON "digital_sales"("order_id");

-- CreateIndex
CREATE INDEX "digital_sales_idx_product_id" ON "digital_sales"("product_id");

-- CreateIndex
CREATE INDEX "digital_sales_idx_seller_id" ON "digital_sales"("seller_id");

-- CreateIndex
CREATE INDEX "earnings_idx_user_id" ON "earnings"("user_id");

-- CreateIndex
CREATE INDEX "erp_categories_idx_category_id" ON "erp_categories"("category_id");

-- CreateIndex
CREATE INDEX "erp_categories_idx_erp_category_id" ON "erp_categories"("erp_category_id");

-- CreateIndex
CREATE INDEX "erp_categories_idx_erp_id" ON "erp_categories"("erp_id");

-- CreateIndex
CREATE INDEX "erp_settings_idx_user_id" ON "erp_settings"("user_id");

-- CreateIndex
CREATE INDEX "followers_idx_follower_id" ON "followers"("follower_id");

-- CreateIndex
CREATE INDEX "followers_idx_following_id" ON "followers"("following_id");

-- CreateIndex
CREATE INDEX "images_idx_is_main" ON "images"("is_main");

-- CreateIndex
CREATE INDEX "images_idx_product_id" ON "images"("product_id");

-- CreateIndex
CREATE INDEX "images_file_manager_idx_user_id" ON "images_file_manager"("user_id");

-- CreateIndex
CREATE INDEX "images_variation_idx_is_main" ON "images_variation"("is_main");

-- CreateIndex
CREATE INDEX "images_variation_idx_product_id" ON "images_variation"("product_id");

-- CreateIndex
CREATE INDEX "images_variation_idx_variation_option_id" ON "images_variation"("variation_option_id");

-- CreateIndex
CREATE INDEX "invoices_idx_order_id" ON "invoices"("order_id");

-- CreateIndex
CREATE INDEX "language_translations_idx_lang_id" ON "language_translations"("lang_id");

-- CreateIndex
CREATE INDEX "location_cities_idx_country_id" ON "location_cities"("country_id");

-- CreateIndex
CREATE INDEX "location_cities_idx_state_id" ON "location_cities"("state_id");

-- CreateIndex
CREATE INDEX "location_countries_idx_status" ON "location_countries"("status");

-- CreateIndex
CREATE INDEX "location_states_idx_country_id" ON "location_states"("country_id");

-- CreateIndex
CREATE INDEX "media_idx_product_id" ON "media"("product_id");

-- CreateIndex
CREATE INDEX "order_products_idx_buyer_id" ON "order_products"("buyer_id");

-- CreateIndex
CREATE INDEX "order_products_idx_order_id" ON "order_products"("order_id");

-- CreateIndex
CREATE INDEX "order_products_idx_order_status" ON "order_products"("order_status");

-- CreateIndex
CREATE INDEX "order_products_idx_product_id" ON "order_products"("product_id");

-- CreateIndex
CREATE INDEX "order_products_idx_seller_id" ON "order_products"("seller_id");

-- CreateIndex
CREATE INDEX "order_products_idx_shipping_tracking_id" ON "order_products"("shipping_tracking_id");

-- CreateIndex
CREATE INDEX "order_products_idx_shipping_tracking_number" ON "order_products"("shipping_tracking_number");

-- CreateIndex
CREATE INDEX "order_seller_invoices_idx_invoice_key" ON "order_seller_invoices"("invoice_key");

-- CreateIndex
CREATE INDEX "order_seller_invoices_idx_order_id" ON "order_seller_invoices"("order_id");

-- CreateIndex
CREATE INDEX "order_seller_invoices_idx_seller_id" ON "order_seller_invoices"("seller_id");

-- CreateIndex
CREATE INDEX "order_seller_invoices_idx_uploaded_by" ON "order_seller_invoices"("uploaded_by");

-- CreateIndex
CREATE INDEX "orders_idx_buyer_id" ON "orders"("buyer_id");

-- CreateIndex
CREATE INDEX "orders_idx_created_at" ON "orders"("created_at");

-- CreateIndex
CREATE INDEX "orders_idx_order_number" ON "orders"("order_number");

-- CreateIndex
CREATE INDEX "orders_idx_payment_status" ON "orders"("payment_status");

-- CreateIndex
CREATE INDEX "orders_idx_status" ON "orders"("status");

-- CreateIndex
CREATE INDEX "orders_idx_stock_reservation_due" ON "orders"("stock_reservation_state", "stock_reserved_until");

-- CreateIndex
CREATE INDEX "orders_idx_updated_at" ON "orders"("updated_at");

-- CreateIndex
CREATE INDEX "pages_vendor_idx_user_id" ON "pages_vendor"("user_id");

-- CreateIndex
CREATE INDEX "payments_idx_payment_id" ON "payments"("payment_id");

-- CreateIndex
CREATE INDEX "payments_idx_product_id" ON "payments"("product_id");

-- CreateIndex
CREATE INDEX "payments_idx_user_id" ON "payments"("user_id");

-- CreateIndex
CREATE INDEX "payouts_idx_user_id" ON "payouts"("user_id");

-- CreateIndex
CREATE INDEX "product_details_idx_lang_id" ON "product_details"("lang_id");

-- CreateIndex
CREATE INDEX "product_details_idx_product_id" ON "product_details"("product_id");

-- CreateIndex
CREATE INDEX "product_license_keys_idx_is_used" ON "product_license_keys"("is_used");

-- CreateIndex
CREATE INDEX "product_license_keys_idx_product_id" ON "product_license_keys"("product_id");

-- CreateIndex
CREATE INDEX "product_search_indexes_idx_lang_id" ON "product_search_indexes"("lang_id");

-- CreateIndex
CREATE INDEX "product_search_indexes_idx_product_id" ON "product_search_indexes"("product_id");

-- CreateIndex
CREATE INDEX "product_tags_idx_lang_id" ON "product_tags"("lang_id");

-- CreateIndex
CREATE INDEX "product_tags_idx_product_id" ON "product_tags"("product_id");

-- CreateIndex
CREATE INDEX "product_tags_idx_tag" ON "product_tags"("tag");

-- CreateIndex
CREATE INDEX "products_idx_brand_id" ON "products"("brand_id");

-- CreateIndex
CREATE INDEX "products_idx_category_id" ON "products"("category_id");

-- CreateIndex
CREATE INDEX "products_idx_city_id" ON "products"("city_id");

-- CreateIndex
CREATE INDEX "products_idx_country_id" ON "products"("country_id");

-- CreateIndex
CREATE INDEX "products_idx_discount_rate" ON "products"("discount_rate");

-- CreateIndex
CREATE INDEX "products_idx_is_active" ON "products"("is_active");

-- CreateIndex
CREATE INDEX "products_idx_is_deleted" ON "products"("is_deleted");

-- CreateIndex
CREATE INDEX "products_idx_is_draft" ON "products"("is_draft");

-- CreateIndex
CREATE INDEX "products_idx_is_edited" ON "products"("is_edited");

-- CreateIndex
CREATE INDEX "products_idx_is_promoted" ON "products"("is_promoted");

-- CreateIndex
CREATE INDEX "products_idx_is_sold" ON "products"("is_sold");

-- CreateIndex
CREATE INDEX "products_idx_is_special_offer" ON "products"("is_special_offer");

-- CreateIndex
CREATE INDEX "products_idx_price" ON "products"("price");

-- CreateIndex
CREATE INDEX "products_idx_price_discounted" ON "products"("price_discounted");

-- CreateIndex
CREATE INDEX "products_idx_rating" ON "products"("rating");

-- CreateIndex
CREATE INDEX "products_idx_sku" ON "products"("sku");

-- CreateIndex
CREATE INDEX "products_idx_slug" ON "products"("slug");

-- CreateIndex
CREATE INDEX "products_idx_state_id" ON "products"("state_id");

-- CreateIndex
CREATE INDEX "products_idx_status" ON "products"("status");

-- CreateIndex
CREATE INDEX "products_idx_user_id" ON "products"("user_id");

-- CreateIndex
CREATE INDEX "products_idx_visibility" ON "products"("visibility");

-- CreateIndex
CREATE INDEX "quote_requests_idx_buyer_id" ON "quote_requests"("buyer_id");

-- CreateIndex
CREATE INDEX "quote_requests_idx_is_buyer_deleted" ON "quote_requests"("is_buyer_deleted");

-- CreateIndex
CREATE INDEX "quote_requests_idx_is_seller_deleted" ON "quote_requests"("is_seller_deleted");

-- CreateIndex
CREATE INDEX "quote_requests_idx_product_id" ON "quote_requests"("product_id");

-- CreateIndex
CREATE INDEX "quote_requests_idx_seller_id" ON "quote_requests"("seller_id");

-- CreateIndex
CREATE INDEX "refund_requests_idx_buyer_id" ON "refund_requests"("buyer_id");

-- CreateIndex
CREATE INDEX "refund_requests_idx_seller_id" ON "refund_requests"("seller_id");

-- CreateIndex
CREATE INDEX "reviews_idx_product_id" ON "reviews"("product_id");

-- CreateIndex
CREATE INDEX "reviews_idx_user_id" ON "reviews"("user_id");

-- CreateIndex
CREATE INDEX "shipping_addresses_idx_user_id" ON "shipping_addresses"("user_id");

-- CreateIndex
CREATE INDEX "shipping_classes_idx_status" ON "shipping_classes"("status");

-- CreateIndex
CREATE INDEX "shipping_classes_idx_user_id" ON "shipping_classes"("user_id");

-- CreateIndex
CREATE INDEX "shipping_delivery_times_idx_user_id" ON "shipping_delivery_times"("user_id");

-- CreateIndex
CREATE INDEX "shipping_integrations_idx_user_id" ON "shipping_integrations"("user_id");

-- CreateIndex
CREATE INDEX "shipping_rate_tables_user_id_is_active" ON "shipping_rate_tables"("user_id", "is_active");

-- CreateIndex
CREATE INDEX "shipping_zone_locations_idx_user_id" ON "shipping_zone_locations"("user_id");

-- CreateIndex
CREATE INDEX "shipping_zone_locations_idx_zone_id" ON "shipping_zone_locations"("zone_id");

-- CreateIndex
CREATE INDEX "shipping_zone_methods_idx_user_id" ON "shipping_zone_methods"("user_id");

-- CreateIndex
CREATE INDEX "shipping_zone_methods_idx_zone_id" ON "shipping_zone_methods"("zone_id");

-- CreateIndex
CREATE INDEX "shipping_zones_idx_user_id" ON "shipping_zones"("user_id");

-- CreateIndex
CREATE INDEX "support_subtickets_idx_is_support_reply" ON "support_subtickets"("is_support_reply");

-- CreateIndex
CREATE INDEX "support_subtickets_idx_ticket_id" ON "support_subtickets"("ticket_id");

-- CreateIndex
CREATE INDEX "support_subtickets_idx_user_id" ON "support_subtickets"("user_id");

-- CreateIndex
CREATE INDEX "support_tickets_idx_status" ON "support_tickets"("status");

-- CreateIndex
CREATE INDEX "support_tickets_idx_user_id" ON "support_tickets"("user_id");

-- CreateIndex
CREATE INDEX "transactions_idx_order_id" ON "transactions"("order_id");

-- CreateIndex
CREATE INDEX "transactions_idx_payment_id" ON "transactions"("payment_id");

-- CreateIndex
CREATE INDEX "transactions_idx_user_id" ON "transactions"("user_id");

-- CreateIndex
CREATE INDEX "user_login_activities_idx_user_id" ON "user_login_activities"("user_id");

-- CreateIndex
CREATE INDEX "users_idx_banned" ON "users"("banned");

-- CreateIndex
CREATE INDEX "users_idx_city_id" ON "users"("city_id");

-- CreateIndex
CREATE INDEX "users_idx_country_id" ON "users"("country_id");

-- CreateIndex
CREATE INDEX "users_idx_is_membership_plan_expired" ON "users"("is_membership_plan_expired");

-- CreateIndex
CREATE INDEX "users_idx_state_id" ON "users"("state_id");

-- CreateIndex
CREATE INDEX "users_idx_vacation_mode" ON "users"("vacation_mode");

-- CreateIndex
CREATE INDEX "users_payout_accounts_idx_user_id" ON "users_payout_accounts"("user_id");

-- CreateIndex
CREATE INDEX "variation_options_idx_parent_id" ON "variation_options"("parent_id");

-- CreateIndex
CREATE INDEX "variation_options_idx_sku" ON "variation_options"("sku");

-- CreateIndex
CREATE INDEX "variation_options_idx_variation_id" ON "variation_options"("variation_id");

-- CreateIndex
CREATE INDEX "variations_idx_is_visible" ON "variations"("is_visible");

-- CreateIndex
CREATE INDEX "variations_idx_parent_id" ON "variations"("parent_id");

-- CreateIndex
CREATE INDEX "variations_idx_product_id" ON "variations"("product_id");

-- CreateIndex
CREATE INDEX "variations_idx_user_id" ON "variations"("user_id");

-- CreateIndex
CREATE INDEX "wishlist_idx_product_id" ON "wishlist"("product_id");

-- CreateIndex
CREATE INDEX "wishlist_idx_user_id" ON "wishlist"("user_id");
