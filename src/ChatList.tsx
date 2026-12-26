import { useState } from "react";
import { Search, MessageSquarePlus } from "lucide-react";
import { Photo } from "./Photo";
import type { Row } from "./Photo";
export function ChatList({
  chats,
  uid,
  open,
  create,
}: {
  chats: Row[];
  uid: string;
  open: (c: Row) => void;
  create: () => void;
}) {
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("Tutte");
  const rows = chats
    .map((c): Row => {
      const peers = c.conversation_members.filter(
        (m: Row) => m.user_id !== uid,
      );
      return {
        ...c,
        name:
          c.title ||
          peers.map((m: Row) => m.profiles?.name || "Partecipante").join(", "),
        avatar: peers[0]?.profiles?.avatar_path,
      };
    })
    .filter(
      (c) =>
        c.name.toLocaleLowerCase().includes(query.toLocaleLowerCase()) &&
        (filter !== "Non lette" || c.unread > 0) &&
        (filter !== "Preferiti" || c.favorite) &&
        (filter !== "Gruppi" || c.is_group),
    );
  return (
    <section className="chat-list">
      <label className="wa-search">
        <Search size={20} />
        <input
          id="chat-search"
          aria-label="Cerca chat"
          placeholder="Cerca..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="wa-filters">
        {["Tutte", "Non lette", "Preferiti", "Gruppi"].map((f) => (
          <button
            key={f}
            aria-pressed={filter === f}
            className={filter === f ? "selected" : ""}
            onClick={() => setFilter(f)}
          >
            {f}
          </button>
        ))}
      </div>
      <div className="wa-rows">
        {rows.map((c) => (
          <button
            className="wa-chat"
            key={c.id}
            onClick={() => open({ ...c, title: c.name })}
          >
            <Photo bucket="avatars" path={c.avatar} alt="" />
            <span className="wa-chat-copy">
              <strong>{c.name}</strong>
              <small>
                {c.last?.body || (c.last?.media_path ? "Foto" : "")}
              </small>
            </span>
            <span className={"wa-chat-meta " + (c.unread ? "has-unread" : "")}>
              <time>
                {c.last
                  ? new Date(c.last.created_at).toLocaleTimeString("it-IT", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : ""}
              </time>
              {c.unread > 0 && <b>{c.unread}</b>}
            </span>
          </button>
        ))}
        {!rows.length && (
          <p className="wa-empty">
            Nessuna chat
            {query
              ? " trovata"
              : filter === "Tutte"
                ? ""
                : ` in ${filter.toLowerCase()}`}
            .
          </p>
        )}
      </div>
      <button className="wa-fab" aria-label="Nuovo messaggio" onClick={create}>
        <MessageSquarePlus size={24} />
      </button>
    </section>
  );
}
