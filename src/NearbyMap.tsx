import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { db, check, signed } from "./backend";
import { Photo, type Row } from "./Photo";
export function distance(a: number, b: number, c: number, d: number) {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((c - a) * rad) / 2) ** 2 +
    Math.cos(a * rad) * Math.cos(c * rad) * Math.sin(((d - b) * rad) / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}
export function NearbyMap({
  uid,
  onChat,
  settings,
  search,
}: {
  uid: string;
  onChat: (id: string) => void;
  settings: boolean;
  search: boolean;
}) {
  const el = useRef<HTMLDivElement>(null),
    map = useRef<L.Map | null>(null),
    cards = useRef(new Map<string, HTMLDivElement>());
  const [pos, setPos] = useState<[number, number] | null>(null),
    [people, setPeople] = useState<Row[]>([]),
    [selected, setSelected] = useState(""),
    [status, setStatus] = useState("Ricerca della posizione…"),
    [sharing, setSharing] = useState(false),
    [query, setQuery] = useState("");
  useEffect(() => {
    if (!el.current) return;
    const m = L.map(el.current, { zoomControl: false }).setView([20, 0], 2);
    map.current = m;
    m.attributionControl.setPrefix(false);
    const tiles = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      },
    ).addTo(m);
    tiles.on("tileerror", () =>
      setStatus("Mappa non disponibile. Controlla la connessione."),
    );
    return () => {
      m.remove();
      map.current = null;
    };
  }, []);
  useEffect(() => {
    let active = true;
    if (!navigator.geolocation) {
      setStatus("Geolocalizzazione non disponibile.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        if (active) {
          setPos([p.coords.latitude, p.coords.longitude]);
          setStatus("");
        }
      },
      (e) => {
        if (active)
          setStatus(
            e.code === 1
              ? "Posizione non consentita. Puoi abilitarla nelle impostazioni del browser."
              : "Posizione non disponibile. Riapri Mappa per riprovare.",
          );
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!pos || !map.current) return;
    const m = map.current;
    m.setView(pos, 15);
    const halo = L.circleMarker(pos, {
      radius: 18,
      color: "#4285f4",
      fillColor: "#4285f4",
      fillOpacity: 0.18,
      weight: 0,
    }).addTo(m);
    const dot = L.circleMarker(pos, {
      radius: 7,
      color: "white",
      weight: 2,
      fillColor: "#4285f4",
      fillOpacity: 1,
    }).addTo(m);
    return () => {
      halo.remove();
      dot.remove();
    };
  }, [pos]);
  useEffect(() => {
    if (!pos) return;
    let active = true;
    void (async () => {
      const own = await db
        .from("nearby_locations")
        .select("user_id")
        .eq("user_id", uid)
        .maybeSingle();
      if (!active) return;
      setSharing(!!own.data);
      if (own.data) {
        const save = await db.rpc("share_location", {
          lat: pos[0],
          lng: pos[1],
        });
        check(save.error);
      }
      const r = await db.rpc("nearby_people", { lat: pos[0], lng: pos[1] });
      if (!active) return;
      if (r.error) {
        setStatus(
          "Persone vicine non disponibili: configurazione mappa da completare.",
        );
        return;
      }
      setPeople(
        (r.data || [])
          .map((p: Row) => ({
            ...p,
            km: distance(pos[0], pos[1], p.latitude, p.longitude),
          }))
          .sort((a: Row, b: Row) => a.km - b.km),
      );
    })().catch(() => {
      if (active) setStatus("Impossibile aggiornare le persone vicine.");
    });
    return () => {
      active = false;
    };
  }, [pos, uid]);
  useEffect(() => {
    const layer = L.layerGroup();
    let active = true;
    const m = map.current;
    if (!m) return;
    layer.addTo(m);
    for (const p of people) {
      void (async () => {
        let url = "";
        if (p.avatar_path)
          try {
            url = await signed("avatars", p.avatar_path);
          } catch {
            /* fallback */
          }
        if (!active) return;
        const node = document.createElement("div");
        node.className = "map-pin";
        if (url) {
          const img = document.createElement("img");
          img.src = url;
          img.alt = p.name;
          node.append(img);
        } else node.textContent = p.name.slice(0, 1);
        const marker = L.marker([p.latitude, p.longitude], {
          icon: L.divIcon({
            html: node,
            className: "person-marker",
            iconSize: [48, 56],
            iconAnchor: [24, 56],
          }),
          title: p.name,
          keyboard: true,
        }).addTo(layer);
        marker.on("click", () => {
          setSelected(p.id);
          cards.current.get(p.id)?.scrollIntoView({
            behavior: "smooth",
            block: "nearest",
            inline: "center",
          });
        });
      })();
    }
    return () => {
      active = false;
      layer.remove();
    };
  }, [people]);
  async function toggle(enabled: boolean) {
    try {
      if (enabled && pos) {
        check(
          (await db.rpc("share_location", { lat: pos[0], lng: pos[1] })).error,
        );
      } else
        check(
          (await db.from("nearby_locations").delete().eq("user_id", uid)).error,
        );
      setSharing(enabled);
      setStatus("");
    } catch {
      setStatus(
        "Condivisione non aggiornata. Configurazione mappa da completare.",
      );
    }
  }
  return (
    <section className="map-screen">
      <div
        ref={el}
        className="real-map"
        aria-label="Mappa delle persone vicine"
      />
      {search && (
        <label className="map-search wa-search">
          <input
            aria-label="Cerca persone sulla mappa"
            placeholder="Cerca..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      )}
      {settings && (
        <div className="map-settings">
          <label>
            <input
              type="checkbox"
              checked={sharing}
              disabled={!pos}
              onChange={(e) => void toggle(e.target.checked)}
            />
            Condividi la posizione approssimata per un’ora
          </label>
          <small>
            Visibile alle persone entro 20 km. Disattiva per rimuoverla.
          </small>
        </div>
      )}
      {status && !settings && !search && (
        <p className="map-status" role="status">
          {status}
        </p>
      )}
      <div className="nearby-strip">
        {people
          .filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
          .map((p) => (
            <div
              ref={(node) => {
                if (node) cards.current.set(p.id, node);
                else cards.current.delete(p.id);
              }}
              key={p.id}
              className={"nearby-card " + (selected === p.id ? "selected" : "")}
            >
              <Photo bucket="avatars" path={p.avatar_path} alt="" />
              <span>
                <strong>{p.name}</strong>
                <small>
                  {p.age != null ? `${p.age} anni • ` : ""}
                  {p.km.toLocaleString("it-IT", {
                    maximumFractionDigits: 1,
                  })}{" "}
                  km
                </small>
              </span>
              <button onClick={() => onChat(p.id)}>Chat</button>
            </div>
          ))}
        {!people.length && !status && (
          <p className="nearby-empty">Nessuna persona vicina.</p>
        )}
      </div>
    </section>
  );
}
