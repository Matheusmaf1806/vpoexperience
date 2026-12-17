CREATE TABLE "favorites" (
	"customer_id" uuid NOT NULL,
	"supplier_code" text NOT NULL,
	"product_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "favorites_customer_id_supplier_code_product_id_pk" PRIMARY KEY("customer_id","supplier_code","product_id")
);
--> statement-breakpoint
CREATE TABLE "luxury_houses" (
	"supplier_code" text NOT NULL,
	"product_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "luxury_houses_supplier_code_product_id_pk" PRIMARY KEY("supplier_code","product_id")
);
--> statement-breakpoint
ALTER TABLE "carts" ADD COLUMN "extras" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "extras" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "favorites" ADD CONSTRAINT "favorites_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;