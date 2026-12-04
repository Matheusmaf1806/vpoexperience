CREATE TABLE IF NOT EXISTS "house_photos" (
	"supplier_code" text NOT NULL,
	"product_id" text NOT NULL,
	"photos" jsonb NOT NULL,
	"cover" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "house_photos_supplier_code_product_id_pk" PRIMARY KEY("supplier_code","product_id")
);
