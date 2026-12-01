import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/db";

/** Nombre de messages reçus et pas encore lus, toutes demandes confondues (client et GP). */
export async function unreadCount(userId: number): Promise<number> {
  const res = await db.execute<{ n: number }>(sql`
    SELECT count(*)::int AS n
    FROM messages m
    JOIN requests r ON r.id = m.request_id
    JOIN trips t ON t.id = r.trip_id
    LEFT JOIN message_reads mr ON mr.user_id = ${userId} AND mr.request_id = m.request_id
    WHERE (r.client_id = ${userId} OR t.gp_id = ${userId})
      AND m.sender_id <> ${userId}
      AND m.id > coalesce(mr.last_read_id, 0)
  `);
  return res.rows[0]?.n ?? 0;
}

/** Note que l'utilisateur a lu la discussion jusqu'au message `lastId` (ne recule jamais). */
export async function markRead(userId: number, requestId: number, lastId: number) {
  if (!lastId) return;
  await db.execute(sql`
    INSERT INTO message_reads (user_id, request_id, last_read_id)
    VALUES (${userId}, ${requestId}, ${lastId})
    ON CONFLICT (user_id, request_id)
    DO UPDATE SET last_read_id = greatest(message_reads.last_read_id, excluded.last_read_id)
  `);
}

export type Conversation = {
  requestId: number;
  status: string;
  fromCity: string;
  toCity: string;
  departureDate: string;
  side: "client" | "gp";
  otherName: string;
  lastBody: string;
  lastMine: boolean;
  lastAt: Date;
  unread: number;
};

/** Toutes les discussions de l'utilisateur (en cours et terminées), la plus récente en premier. */
export async function conversations(userId: number): Promise<Conversation[]> {
  const res = await db.execute<{
    request_id: number;
    status: string;
    from_city: string;
    to_city: string;
    departure_date: string;
    is_client: boolean;
    other_name: string;
    last_body: string;
    last_sender: number;
    last_at: Date | string;
    unread: number;
  }>(sql`
    SELECT r.id AS request_id, r.status, t.from_city, t.to_city, t.departure_date::text AS departure_date,
           (r.client_id = ${userId}) AS is_client,
           o.name AS other_name,
           l.body AS last_body, l.sender_id AS last_sender, l.created_at AS last_at,
           (SELECT count(*)::int FROM messages m2
             WHERE m2.request_id = r.id AND m2.sender_id <> ${userId}
               AND m2.id > coalesce(mr.last_read_id, 0)) AS unread
    FROM requests r
    JOIN trips t ON t.id = r.trip_id
    JOIN LATERAL (
      SELECT id, body, sender_id, created_at FROM messages WHERE request_id = r.id ORDER BY id DESC LIMIT 1
    ) l ON true
    JOIN users o ON o.id = CASE WHEN r.client_id = ${userId} THEN t.gp_id ELSE r.client_id END
    LEFT JOIN message_reads mr ON mr.user_id = ${userId} AND mr.request_id = r.id
    WHERE r.client_id = ${userId} OR t.gp_id = ${userId}
    ORDER BY l.id DESC
    LIMIT 300
  `);
  return res.rows.map((x) => ({
    requestId: x.request_id,
    status: x.status,
    fromCity: x.from_city,
    toCity: x.to_city,
    departureDate: x.departure_date,
    side: x.is_client ? "client" : "gp",
    otherName: x.other_name,
    lastBody: x.last_body,
    lastMine: x.last_sender === userId,
    lastAt: new Date(x.last_at),
    unread: x.unread,
  }));
}
