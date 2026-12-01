import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { unreadCount } from "@/lib/messages";

export const dynamic = "force-dynamic";

/** Nombre de messages non lus (badge rouge du menu). */
export async function GET() {
  const u = await getUser();
  return NextResponse.json({ n: u ? await unreadCount(u.id) : 0 }, { headers: { "Cache-Control": "no-store" } });
}
