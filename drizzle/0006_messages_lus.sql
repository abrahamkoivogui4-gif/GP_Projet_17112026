CREATE TABLE "message_reads" (
	"user_id" integer NOT NULL,
	"request_id" integer NOT NULL,
	"last_read_id" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "message_reads_user_id_request_id_pk" PRIMARY KEY("user_id","request_id")
);
--> statement-breakpoint
ALTER TABLE "message_reads" ADD CONSTRAINT "message_reads_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_reads" ADD CONSTRAINT "message_reads_request_id_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- Les messages déjà échangés avant cette version sont considérés comme lus (pas de badge rouge surprise à la mise à jour).
INSERT INTO "message_reads" ("user_id", "request_id", "last_read_id")
SELECT p.user_id, p.request_id, max(m.id)
FROM (
	SELECT r.id AS request_id, r.client_id AS user_id FROM "requests" r
	UNION
	SELECT r.id, t.gp_id FROM "requests" r JOIN "trips" t ON t.id = r.trip_id
) p
JOIN "messages" m ON m.request_id = p.request_id
GROUP BY p.user_id, p.request_id
ON CONFLICT DO NOTHING;
