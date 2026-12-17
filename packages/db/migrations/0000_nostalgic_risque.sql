CREATE TYPE "public"."trade_kind" AS ENUM('buy', 'sell');--> statement-breakpoint
CREATE TABLE "holdings" (
	"investor_id" uuid NOT NULL,
	"property_id" uuid NOT NULL,
	"shares" integer NOT NULL,
	"earned_minor" bigint DEFAULT 0 NOT NULL,
	CONSTRAINT "holdings_investor_id_property_id_pk" PRIMARY KEY("investor_id","property_id"),
	CONSTRAINT "shares_not_negative" CHECK ("holdings"."shares" >= 0)
);
--> statement-breakpoint
CREATE TABLE "investors" (
	"id" uuid PRIMARY KEY NOT NULL,
	"display_name" text,
	"simulated_months" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "properties" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"street" text NOT NULL,
	"postal_code" text NOT NULL,
	"city" text NOT NULL,
	"summary" text NOT NULL,
	"built_year" integer NOT NULL,
	"floors" integer NOT NULL,
	"units_per_floor" integer NOT NULL,
	"palette" text NOT NULL,
	"value_minor" bigint NOT NULL,
	"mortgage_minor" bigint NOT NULL,
	"mortgage_rate_bp" integer NOT NULL,
	"seller_stake_minor" bigint NOT NULL,
	"annual_rent_minor" bigint NOT NULL,
	"annual_costs_minor" bigint NOT NULL,
	"share_price_minor" bigint NOT NULL,
	"shares_offered" integer NOT NULL,
	"shares_minimum" integer NOT NULL,
	"shares_sold" integer NOT NULL,
	"bell_names" text[] NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "properties_slug_unique" UNIQUE("slug"),
	CONSTRAINT "shares_sold_in_range" CHECK ("properties"."shares_sold" >= 0 and "properties"."shares_sold" <= "properties"."shares_offered"),
	CONSTRAINT "shares_minimum_in_range" CHECK ("properties"."shares_minimum" > 0 and "properties"."shares_minimum" <= "properties"."shares_offered"),
	CONSTRAINT "capital_adds_up" CHECK (
      "properties"."value_minor" = "properties"."mortgage_minor" + "properties"."seller_stake_minor" + "properties"."shares_offered" * "properties"."share_price_minor"
    )
);
--> statement-breakpoint
CREATE TABLE "trades" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"request_key" uuid NOT NULL,
	"investor_id" uuid NOT NULL,
	"property_id" uuid NOT NULL,
	"kind" "trade_kind" NOT NULL,
	"shares" integer NOT NULL,
	"gross_minor" bigint NOT NULL,
	"fee_minor" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "trades_request_key_unique" UNIQUE("request_key"),
	CONSTRAINT "trade_shares_positive" CHECK ("trades"."shares" > 0)
);
--> statement-breakpoint
ALTER TABLE "holdings" ADD CONSTRAINT "holdings_investor_id_investors_id_fk" FOREIGN KEY ("investor_id") REFERENCES "public"."investors"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "holdings" ADD CONSTRAINT "holdings_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trades" ADD CONSTRAINT "trades_investor_id_investors_id_fk" FOREIGN KEY ("investor_id") REFERENCES "public"."investors"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trades" ADD CONSTRAINT "trades_property_id_properties_id_fk" FOREIGN KEY ("property_id") REFERENCES "public"."properties"("id") ON DELETE no action ON UPDATE no action;