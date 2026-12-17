ALTER TABLE "investors" ADD COLUMN "savings_property_id" uuid;--> statement-breakpoint
ALTER TABLE "investors" ADD COLUMN "savings_monthly_minor" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "investors" ADD COLUMN "savings_cash_minor" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "properties" ADD COLUMN "kind" text DEFAULT 'bestand' NOT NULL;--> statement-breakpoint
ALTER TABLE "investors" ADD CONSTRAINT "investors_savings_property_id_properties_id_fk" FOREIGN KEY ("savings_property_id") REFERENCES "public"."properties"("id") ON DELETE no action ON UPDATE no action;