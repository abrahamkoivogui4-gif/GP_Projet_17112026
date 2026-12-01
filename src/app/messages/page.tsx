import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { conversations, type Conversation } from "@/lib/messages";
import { STATUS_LABELS } from "@/lib/format";
import { LocalTime } from "@/components/LocalTime";

export const metadata = { title: "Messages" };
export const dynamic = "force-dynamic";

function Row({ c }: { c: Conversation }) {
  const unread = c.unread > 0;
  return (
    <Link href={`/demandes/${c.requestId}`} className={`convo${unread ? " convo-new" : ""}`}>
      <span className="convo-avatar" aria-hidden>
        {c.otherName.trim().charAt(0).toUpperCase() || "?"}
      </span>
      <span className="convo-main">
        <span className="convo-top">
          <b>{c.otherName}</b>
          <small>
            <LocalTime iso={c.lastAt.toISOString()} />
          </small>
        </span>
        <span className="convo-sub">
          {c.side === "gp" ? "Client" : "GP"} · {c.fromCity} → {c.toCity} · {STATUS_LABELS[c.status] ?? c.status}
        </span>
        <span className="convo-last">
          {c.lastMine ? "Vous : " : ""}
          {c.lastBody}
        </span>
      </span>
      {unread && (
        <span className="convo-badge" aria-label={`${c.unread} non lu${c.unread > 1 ? "s" : ""}`}>
          {c.unread > 99 ? "99+" : c.unread}
        </span>
      )}
    </Link>
  );
}

export default async function Page() {
  const u = await requireUser("/messages");
  const list = await conversations(u.id);
  const unread = list.reduce((s, c) => s + c.unread, 0);

  return (
    <>
      <h1>Messages</h1>
      <p className="tag">
        {unread ? `${unread} message${unread > 1 ? "s" : ""} non lu${unread > 1 ? "s" : ""}. ` : ""}
        Toutes vos discussions sont conservées, y compris celles des demandes terminées.
      </p>
      {list.length ? (
        <div className="convos">
          {list.map((c) => (
            <Row key={c.requestId} c={c} />
          ))}
        </div>
      ) : (
        <div className="card empty">
          Aucune discussion pour l&apos;instant. Elles apparaîtront ici dès que vous échangerez avec un GP ou un client.
          <br />
          <br />
          <Link className="btn" href="/">
            Trouver un GP
          </Link>
        </div>
      )}
    </>
  );
}
