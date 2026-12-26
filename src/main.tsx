import { InstallBanner } from "./pwa";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Home,
  Search,
  MessageCircle,
  Bell,
  Plus,
  ArrowUpRight,
  ArrowLeft,
  Heart,
  Send,
  ImagePlus,
  LogOut,
  Settings,
  Trash2,
  CheckCheck,
  X,
  Compass,
  Sparkles,
  Star,
  Camera,
  MoreVertical,
  MapPin,
  Phone,
  CircleDashed,
} from "lucide-react";
import type { User as AuthUser } from "@supabase/supabase-js";
import { db, configured, check, upload } from "./backend";
import "./style.css";
import "./whatsapp.css";
import { ChatList } from "./ChatList";
import { NearbyMap } from "./NearbyMap";
import { Photo, type Row } from "./Photo";
import "@fontsource/manrope/latin-400.css";
import "@fontsource/manrope/latin-600.css";
import "@fontsource/manrope/latin-700.css";
import "@fontsource/manrope/latin-800.css";
import { Capacitor } from "@capacitor/core";
import { App as NativeApp } from "@capacitor/app";
const authRedirect = Capacitor.isNativePlatform()
  ? "myway://auth-callback"
  : "https://fbxyz13.github.io/myway-app/";

function Empty({
  icon: Icon = Compass,
  title,
  children,
  action,
}: {
  icon?: typeof Compass;
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon size={32} />
      </div>
      <h2>{title}</h2>
      <p>{children}</p>
      {action}
    </div>
  );
}
function App() {
  const [user, setUser] = useState<AuthUser | null>(null),
    [ready, setReady] = useState(false),
    [profileLoading, setProfileLoading] = useState(true),
    [profile, setProfile] = useState<Row | null>(null),
    [tab, setTab] = useState("Chat"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [mode, setMode] = useState("login"),
    [recovery, setRecovery] = useState(false);
  const [posts, setPosts] = useState<Row[]>([]),
    [stories, setStories] = useState<Row[]>([]),
    [people, setPeople] = useState<Row[]>([]),
    [query, setQuery] = useState(""),
    [view, setView] = useState<Row | null>(null),
    [follows, setFollows] = useState<Row[]>([]),
    [counts, setCounts] = useState([0, 0]),
    [chats, setChats] = useState<Row[]>([]),
    [chat, setChat] = useState<Row | null>(null),
    [messages, setMessages] = useState<Row[]>([]),
    [notifications, setNotifications] = useState<Row[]>([]),
    [compose, setCompose] = useState(false),
    [blocks, setBlocks] = useState<Row[]>([]),
    [report, setReport] = useState<Row | null>(null),
    [story, setStory] = useState<Row | null>(null),
    [comments, setComments] = useState<Row[] | null>(null),
    [postId, setPostId] = useState("");
  const [mapSettings, setMapSettings] = useState(false),
    [mapSearch, setMapSearch] = useState(false),
    [menu, setMenu] = useState(false);
  const [cameraFile, setCameraFile] = useState<File | null>(null);
  const cameraInput = React.useRef<HTMLInputElement>(null);
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Si è verificato un errore. Riprova.",
      );
    } finally {
      setBusy(false);
    }
  };
  const loadProfile = async (id: string) => {
    const { data, error } = await db
      .from("profiles")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    check(error);
    setProfile(data);
  };
  useEffect(() => {
    if (!configured) {
      setReady(true);
      return;
    }
    db.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setReady(true);
    });
    const handled = new Set<string>();
    const callback = async (url: string) => {
      if (!url.startsWith("myway://auth-callback")) return;
      const parsed = new URL(url);
      if (
        parsed.protocol !== "myway:" ||
        parsed.host !== "auth-callback" ||
        handled.has(url)
      )
        return;
      handled.add(url);
      const code = parsed.searchParams.get("code");
      if (code) {
        const { error } = await db.auth.exchangeCodeForSession(code);
        if (error)
          setError(
            "Link non valido o aperto su un dispositivo diverso. Richiedi un nuovo link da questa app.",
          );
      } else if (parsed.searchParams.get("error"))
        setError("Il link è scaduto o non è valido. Richiedine uno nuovo.");
    };
    const listener = NativeApp.addListener(
      "appUrlOpen",
      ({ url }) => void callback(url),
    );
    void NativeApp.getLaunchUrl().then((result) => {
      if (result) void callback(result.url);
    });
    const { data } = db.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
    });
    return () => {
      data.subscription.unsubscribe();
      void listener.then((l) => l.remove());
    };
  }, []);
  useEffect(() => {
    if (user) {
      setProfileLoading(true);
      void run(async () => {
        try {
          await loadProfile(user.id);
        } finally {
          setProfileLoading(false);
        }
      });
    } else {
      setProfile(null);
      setProfileLoading(false);
    }
  }, [user?.id]);
  async function load() {
    if (!profile) return;
    const results = await Promise.all([
      db
        .from("posts")
        .select(
          "*,profiles!author_id(*),post_media(*),likes(user_id),comments(id)",
        )
        .order("created_at", { ascending: false })
        .limit(50),
      db
        .from("stories")
        .select("*,profiles!author_id(*)")
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false }),
      db.from("follows").select("*").eq("follower_id", profile.id),
      db
        .from("conversations")
        .select("*,conversation_members(user_id,profiles(*))")
        .order("created_at", { ascending: false }),
      db
        .from("notifications")
        .select("*,profiles!actor_id(*)")
        .order("created_at", { ascending: false })
        .limit(100),
    ]);
    results.forEach((r) => check(r.error));
    setPosts(results[0].data || []);
    setStories(results[1].data || []);
    setFollows(results[2].data || []);
    const conversations = results[3].data || [];
    const summaries = await db.rpc("chat_summaries");
    check(summaries.error);
    let favorites: string[] = [];
    try {
      favorites = JSON.parse(
        localStorage.getItem(`favorites-${profile.id}`) || "[]",
      );
    } catch {
      /* unavailable storage */
    }
    setChats(
      conversations
        .map((c) => {
          const summary = summaries.data?.find(
            (x: Row) => x.conversation_id === c.id,
          );
          return {
            ...c,
            last: summary?.last_message,
            unread: Number(summary?.unread || 0),
            favorite: Array.isArray(favorites) && favorites.includes(c.id),
          };
        })
        .sort(
          (a, b) =>
            new Date(b.last?.created_at || b.created_at).getTime() -
            new Date(a.last?.created_at || a.created_at).getTime(),
        ),
    );
    setNotifications(results[4].data || []);
    const blocked = await db.from("user_blocks").select("*");
    check(blocked.error);
    setBlocks(blocked.data || []);
  }
  useEffect(() => {
    if (!profile) return;
    void run(load);
    const channel = db
      .channel("activity")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `recipient_id=eq.${profile.id}`,
        },
        () => void run(load),
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "conversation_members",
          filter: `user_id=eq.${profile.id}`,
        },
        () => void run(load),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "messages" },
        () => void run(load),
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "message_reads" },
        () => void run(load),
      )
      .subscribe();
    return () => {
      void db.removeChannel(channel);
    };
  }, [profile?.id]);
  useEffect(() => {
    if (!profile || tab !== "Cerca") return;
    let active = true;
    const timer = setTimeout(() => {
      db.from("profiles")
        .select("*")
        .ilike("username", `%${query.replace(/[\\%_]/g, "\\$&")}%`)
        .neq("id", profile.id)
        .limit(30)
        .then(({ data, error }) => {
          if (active) {
            if (error) setError(error.message);
            else setPeople(data || []);
          }
        });
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, tab, profile?.id]);
  useEffect(() => {
    if (!chat || !profile) return;
    const refresh = async () => {
      const { data, error } = await db
        .from("messages")
        .select("*,message_reads(user_id)")
        .eq("conversation_id", chat.id)
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) {
        setError(error.message);
        return;
      }
      setMessages([...(data || [])].reverse());
      const unread = (data || []).filter(
        (m) =>
          m.sender_id !== profile.id &&
          !m.message_reads.some((r: Row) => r.user_id === profile.id),
      );
      if (unread.length) {
        const result = await db.from("message_reads").upsert(
          unread.map((m) => ({ message_id: m.id, user_id: profile.id })),
          { onConflict: "message_id,user_id", ignoreDuplicates: true },
        );
        if (result.error) setError(result.error.message);
      }
    };
    void refresh();
    const c = db
      .channel(`chat-${chat.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${chat.id}`,
        },
        () => void refresh(),
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "message_reads" },
        () => void refresh(),
      )
      .subscribe();
    return () => {
      void db.removeChannel(c);
    };
  }, [chat?.id, profile?.id]);
  useEffect(() => {
    const target = view || profile;
    if (!target) return;
    void Promise.all([
      db
        .from("follows")
        .select("*", { head: true, count: "exact" })
        .eq("following_id", target.id),
      db
        .from("follows")
        .select("*", { head: true, count: "exact" })
        .eq("follower_id", target.id),
    ]).then((r) => setCounts([r[0].count || 0, r[1].count || 0]));
  }, [view, profile, follows]);
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const listener = NativeApp.addListener("backButton", () => {
      if (report) setReport(null);
      else if (compose) setCompose(false);
      else if (story) setStory(null);
      else if (comments) setComments(null);
      else if (chat) setChat(null);
      else if (view) setView(null);
      else if (tab !== "Chat") setTab("Chat");
      else void NativeApp.exitApp();
    });
    return () => {
      void listener.then((l) => l.remove());
    };
  }, [report, compose, story, comments, chat, view, tab]);
  const go = (t: string) => {
    setTab(t);
    setView(null);
    setChat(null);
    setError("");
  };
  const person = (p: Row) => {
    setView(p);
    setTab("Profilo");
  };
  const start = async (ids: string[], title?: string) => {
    if (!profile) return;
    const { data, error } = await db.rpc("start_conversation", {
      members: ids,
      group_title: title || null,
    });
    check(error);
    await load();
    const conversation = await db
      .from("conversations")
      .select("*,conversation_members(user_id,profiles(*))")
      .eq("id", data)
      .single();
    check(conversation.error);
    setMessages([]);
    setChat({
      ...conversation.data,
      title:
        conversation.data!.title ||
        conversation
          .data!.conversation_members.filter(
            (m: Row) => m.user_id !== profile.id,
          )
          .map((m: Row) => m.profiles?.name || "Partecipante")
          .join(", "),
    });
    setView(null);
    setTab("Chat");
  };
  const fileInput = (name: string, required = false) => (
    <label className="file">
      <ImagePlus size={20} /> Scegli una foto
      <input
        type="file"
        name={name}
        accept="image/jpeg,image/png,image/webp"
        required={required}
      />
    </label>
  );
  const field = (
    name: string,
    label: string,
    type = "text",
    required = true,
    value?: string,
  ) => (
    <label>
      {label}
      <input
        name={name}
        type={type}
        required={required}
        defaultValue={value}
        autoComplete={
          name === "email"
            ? "email"
            : name === "password"
              ? "current-password"
              : "off"
        }
        maxLength={name === "username" ? 24 : undefined}
      />
    </label>
  );
  if (!ready)
    return (
      <main>
        <div className="skeleton" />
        <div className="skeleton" />
      </main>
    );
  if (!configured)
    return (
      <main className="welcome">
        <div className="wordmark">
          my way<span>✳</span>
        </div>
        <div className="hero-art">
          <div className="orbit one" />
          <div className="orbit two" />
          <span>
            m<span className="dot">.</span>
          </span>
        </div>
        <div className="eyebrow">IL TUO SPAZIO. LE TUE PERSONE.</div>
        <h1>
          Ogni connessione,
          <br />
          <em>a modo tuo.</em>
        </h1>
        <p>
          Momenti da condividere. Conversazioni da vivere.
          <br />
          Un posto tutto tuo, senza rumore.
        </p>
        <section className="setup">
          <Settings size={22} />
          <div>
            <strong>Il tuo mondo sta per iniziare</strong>
            <p>
              Collega Supabase per creare il tuo account e trovare le tue
              persone.
            </p>
          </div>
        </section>
        <details>
          <summary>Configura My Way</summary>
          <p>
            Imposta VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY nel file .env,
            applica la migrazione SQL e ricompila l’app. Trovi tutti i passaggi
            nel README del progetto.
          </p>
        </details>
        <small>Account reali. Nessun contenuto dimostrativo.</small>
      </main>
    );
  if (!user || recovery)
    return (
      <main className="welcome auth">
        <div className="wordmark">
          my way<span>✳</span>
        </div>
        <div className="eyebrow">LE CONNESSIONI CHE CONTANO</div>
        <h1>
          {recovery
            ? "Una nuova password."
            : mode === "signup"
              ? "Il tuo mondo\ninizia qui."
              : mode === "reset"
                ? "Ritrova il tuo spazio."
                : "Bello ritrovarti."}
        </h1>
        <p>
          {mode === "signup"
            ? "Crea un account e segui la tua strada."
            : "Le tue persone sono a un messaggio da te."}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void run(async () => {
              const email = String(f.get("email")),
                password = String(f.get("password"));
              if (recovery) {
                check((await db.auth.updateUser({ password })).error);
                setRecovery(false);
                setNotice("Password aggiornata.");
              } else if (mode === "signup") {
                const { data, error } = await db.auth.signUp({
                  email,
                  password,
                  options: { emailRedirectTo: authRedirect },
                });
                check(error);
                if (!data.session)
                  setNotice(
                    "Controlla la tua email e conferma il tuo account.",
                  );
              } else if (mode === "reset") {
                check(
                  (
                    await db.auth.resetPasswordForEmail(email, {
                      redirectTo: authRedirect,
                    })
                  ).error,
                );
                setNotice(
                  "Se l’indirizzo è registrato, riceverai un link per il recupero.",
                );
              } else
                check(
                  (await db.auth.signInWithPassword({ email, password })).error,
                );
            });
          }}
        >
          {!recovery && field("email", "Email", "email")}
          {(recovery || mode !== "reset") && (
            <label>
              Password
              <input
                name="password"
                type="password"
                minLength={8}
                required
                autoComplete={
                  mode === "signup" || recovery
                    ? "new-password"
                    : "current-password"
                }
              />
            </label>
          )}
          {mode === "signup" && !recovery && (
            <label className="consent">
              <input type="checkbox" required />
              Ho letto l’informativa privacy e accetto le regole della
              community.
            </label>
          )}
          <button className="primary" disabled={busy}>
            {busy
              ? "Un momento…"
              : recovery
                ? "Aggiorna password"
                : mode === "signup"
                  ? "Crea account"
                  : mode === "reset"
                    ? "Invia il link"
                    : "Entra nel tuo mondo"}
            <ArrowUpRight size={18} />
          </button>
        </form>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        {notice && <p role="status">{notice}</p>}
        <button
          className="text"
          onClick={() => {
            setMode(mode === "signup" ? "login" : "signup");
            setNotice("");
            setError("");
          }}
        >
          {mode === "signup"
            ? "Hai già un account? Accedi"
            : "Non hai un account? Registrati"}
        </button>
        <button className="text muted" onClick={() => setMode("reset")}>
          Password dimenticata?
        </button>
        <small>
          Leggi la{" "}
          <a
            href={`${import.meta.env.BASE_URL}privacy-policy.html`}
            target="_blank"
            rel="noreferrer"
          >
            privacy
          </a>{" "}
          e le{" "}
          <a
            href={`${import.meta.env.BASE_URL}community-guidelines.html`}
            target="_blank"
            rel="noreferrer"
          >
            regole della community
          </a>
          .
        </small>
      </main>
    );
  if (profileLoading)
    return (
      <main className="welcome">
        <div className="wordmark">
          my way<span>✳</span>
        </div>
        <div className="skeleton" />
        <div className="skeleton" />
      </main>
    );
  if (!profile)
    return (
      <main className="welcome auth">
        <div className="wordmark">
          my way<span>✳</span>
        </div>
        <h1>
          Piacere di
          <br />
          <em>conoscerti.</em>
        </h1>
        <p>Scegli come presentarti al tuo mondo.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void run(async () => {
              const username = String(f.get("username")).toLowerCase();
              if (!/^[a-z0-9_]{3,24}$/.test(username))
                throw Error("Username: 3–24 lettere minuscole, numeri o _.");
              let path = null;
              const file = f.get("avatar") as File;
              if (file?.size) path = await upload("avatars", file, user.id);
              check(
                (
                  await db.from("profiles").insert({
                    id: user.id,
                    username,
                    name: f.get("name"),
                    avatar_path: path,
                  })
                ).error,
              );
              await loadProfile(user.id);
            });
          }}
        >
          {field("name", "Il tuo nome")}
          {field("username", "Username univoco")}
          {fileInput("avatar")}
          <button disabled={busy} className="primary">
            Inizia il tuo viaggio <ArrowUpRight size={18} />
          </button>
        </form>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button className="text" onClick={() => void db.auth.signOut()}>
          Esci
        </button>
      </main>
    );
  const target = view || profile;
  const personRow = (p: Row) => (
    <button className="person" key={p.id} onClick={() => person(p)}>
      <Photo bucket="avatars" path={p.avatar_path} alt="" />
      <span>
        <strong>{p.name}</strong>
        <small>@{p.username}</small>
      </span>
      <ArrowUpRight size={18} />
    </button>
  );
  return (
    <div className={`shell wa-shell ${tab === "Mappa" ? "map-tab" : ""}`}>
      <header className="wa-header">
        <strong>
          {tab === "Chat" ? "WhatsApp" : tab === "Home" ? "Aggiornamenti" : tab}
        </strong>
        <div>
          {tab === "Chat" && (
            <button
              aria-label="Fotocamera"
              onClick={() => cameraInput.current?.click()}
            >
              <Camera size={23} />
            </button>
          )}
          {(tab === "Chat" || tab === "Mappa") && (
            <button
              aria-label="Cerca"
              onClick={() =>
                tab === "Mappa"
                  ? (setMapSearch(!mapSearch), setMapSettings(false))
                  : document.getElementById("chat-search")?.focus()
              }
            >
              <Search size={23} />
            </button>
          )}
          {tab === "Mappa" ? (
            <button
              aria-label="Impostazioni mappa"
              onClick={() => {
                setMapSettings(!mapSettings);
                setMapSearch(false);
              }}
            >
              <Settings size={23} />
            </button>
          ) : (
            <button aria-label="Menu" onClick={() => setMenu(!menu)}>
              <MoreVertical size={23} />
            </button>
          )}
        </div>
      </header>
      <input
        ref={cameraInput}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          if (e.target.files?.length) {
            setCompose(true);
            setCameraFile(e.target.files[0]);
          }
        }}
      />
      {menu && (
        <div className="wa-menu">
          <button
            onClick={() => {
              go("Profilo");
              setMenu(false);
            }}
          >
            Profilo e impostazioni
          </button>
          <button
            onClick={() => {
              go("Notifiche");
              setMenu(false);
            }}
          >
            Notifiche
          </button>
          <button
            onClick={() => {
              go("Cerca");
              setMenu(false);
            }}
          >
            Nuova conversazione o gruppo
          </button>
        </div>
      )}
      <main className="content" aria-busy={busy}>
        {error && (
          <div className="error" role="alert">
            {error}
            <button aria-label="Chiudi errore" onClick={() => setError("")}>
              <X size={16} />
            </button>
          </div>
        )}
        {notice && (
          <p role="status" onClick={() => setNotice("")}>
            {notice}
          </p>
        )}
        {tab === "Home" && (
          <>
            <div className="section-title">
              <div>
                <h1>Aggiornamenti</h1>
              </div>
              <Sparkles size={24} />
            </div>
            <div className="stories">
              <label className="story add">
                <span>
                  <Plus />
                </span>
                <small>La tua storia</small>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file)
                      void run(async () => {
                        const path = await upload("stories", file, profile.id);
                        check(
                          (
                            await db
                              .from("stories")
                              .insert({ author_id: profile.id, path })
                          ).error,
                        );
                        await load();
                      });
                  }}
                />
              </label>
              {stories.map((s) => (
                <button
                  className="story"
                  key={s.id}
                  onClick={() => setStory(s)}
                >
                  <span>
                    <Photo
                      bucket="avatars"
                      path={s.profiles.avatar_path}
                      alt=""
                    />
                  </span>
                  <small>{s.profiles.username}</small>
                </button>
              ))}
            </div>
            <div className="feed-label">
              <strong>Il tuo feed</strong>
              <button className="text" onClick={() => void run(load)}>
                Aggiorna ↗
              </button>
            </div>
            {!posts.length ? (
              <Empty
                title="Le cose belle iniziano da qualcuno."
                action={
                  <button className="primary" onClick={() => go("Cerca")}>
                    Trova le tue persone <ArrowUpRight size={18} />
                  </button>
                }
              >
                Qui prenderanno vita i momenti della community.
                <br />
                Cerca un amico o condividi il primo ricordo.
              </Empty>
            ) : (
              posts.map((p) => (
                <article className="post" key={p.id}>
                  <div className="post-head">
                    <button onClick={() => person(p.profiles)}>
                      <Photo
                        bucket="avatars"
                        path={p.profiles.avatar_path}
                        alt=""
                      />
                      <span>
                        <strong>{p.profiles.name}</strong>
                        <small>
                          @{p.profiles.username} ·{" "}
                          {new Date(p.created_at).toLocaleDateString("it-IT")}
                        </small>
                      </span>
                    </button>
                    {p.author_id === profile.id && (
                      <button
                        aria-label="Elimina post"
                        onClick={() => {
                          if (confirm("Eliminare questo post?"))
                            void run(async () => {
                              check(
                                (await db.from("posts").delete().eq("id", p.id))
                                  .error,
                              );
                              for (const m of p.post_media)
                                await db.storage.from("posts").remove([m.path]);
                              await load();
                            });
                        }}
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>
                  {p.post_media.map((m: Row) => (
                    <Photo
                      key={m.id}
                      bucket="posts"
                      path={m.path}
                      alt={p.caption || "Foto del post"}
                      className="post-image"
                    />
                  ))}
                  <div className="post-body">
                    {p.author_id !== profile.id && (
                      <button
                        className="text report-post"
                        onClick={() =>
                          setReport({ target_id: p.author_id, post_id: p.id })
                        }
                      >
                        Segnala
                      </button>
                    )}
                    <div className="post-actions">
                      <button
                        className={
                          p.likes.some((l: Row) => l.user_id === profile.id)
                            ? "liked"
                            : ""
                        }
                        onClick={() =>
                          void run(async () => {
                            const liked = p.likes.some(
                              (l: Row) => l.user_id === profile.id,
                            );
                            check(
                              (
                                await (liked
                                  ? db
                                      .from("likes")
                                      .delete()
                                      .eq("post_id", p.id)
                                      .eq("user_id", profile.id)
                                  : db.from("likes").insert({
                                      post_id: p.id,
                                      user_id: profile.id,
                                    }))
                              ).error,
                            );
                            await load();
                          })
                        }
                      >
                        <Heart size={23} />
                        {p.likes.length}
                      </button>
                      <button
                        onClick={() =>
                          void run(async () => {
                            const { data, error } = await db
                              .from("comments")
                              .select("*,profiles!author_id(*)")
                              .eq("post_id", p.id)
                              .order("created_at");
                            check(error);
                            setPostId(p.id);
                            setComments(data || []);
                          })
                        }
                      >
                        <MessageCircle size={23} />
                        {p.comments.length}
                      </button>
                    </div>
                    <p>
                      <strong>{p.profiles.username}</strong> {p.caption}
                    </p>
                  </div>
                </article>
              ))
            )}
          </>
        )}
        {tab === "Cerca" && (
          <>
            <div className="eyebrow">NUOVE CONNESSIONI</div>
            <h1>Trova la tua gente.</h1>
            <label className="search">
              <Search size={20} />
              <input
                aria-label="Cerca per username"
                placeholder="Cerca per username"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            {people.length ? (
              people.map(personRow)
            ) : (
              <Empty icon={Search} title="Un incontro inizia qui.">
                Cerca il nome utente di un amico. I profili reali appariranno
                qui.
              </Empty>
            )}
          </>
        )}
        {tab === "Cerca" && (
          <>
            {" "}
            <details>
              <summary>Crea un gruppo</summary>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  void run(async () => {
                    const names = String(f.get("users"))
                      .split(",")
                      .map((s) => s.trim().replace(/^@/, ""));
                    const { data, error } = await db
                      .from("profiles")
                      .select("id")
                      .in("username", names);
                    check(error);
                    if (!data || data.length !== new Set(names).size)
                      throw Error(
                        "Controlla gli username: alcuni non sono stati trovati.",
                      );
                    await start(
                      data.map((x) => x.id),
                      String(f.get("title")),
                    );
                  });
                }}
              >
                {field("title", "Nome del gruppo")}
                {field(
                  "users",
                  "Username dei partecipanti, separati da virgole",
                )}
                <button className="primary" disabled={busy}>
                  Crea gruppo
                </button>
              </form>
            </details>
          </>
        )}
        {tab === "Mappa" && (
          <NearbyMap
            uid={profile.id}
            onChat={(id) => void run(() => start([id]))}
            settings={mapSettings}
            search={mapSearch}
          />
        )}
        {tab === "Chiamate" && (
          <p className="wa-empty">Le chiamate non sono ancora disponibili.</p>
        )}
        {tab === "Chat" &&
          (chat ? (
            <>
              <div className="chat-title">
                <button
                  aria-label="Torna alle chat"
                  onClick={() => setChat(null)}
                >
                  <ArrowLeft />
                </button>
                <h2>{chat.title || "Conversazione"}</h2>
                <button
                  aria-label="Preferito"
                  aria-pressed={!!chats.find((c) => c.id === chat.id)?.favorite}
                  onClick={() => {
                    const next = chats.map((c) =>
                      c.id === chat.id ? { ...c, favorite: !c.favorite } : c,
                    );
                    setChats(next);
                    try {
                      localStorage.setItem(
                        `favorites-${profile.id}`,
                        JSON.stringify(
                          next.filter((c) => c.favorite).map((c) => c.id),
                        ),
                      );
                    } catch {
                      setError(
                        "Preferiti non salvati: memoria del browser non disponibile.",
                      );
                    }
                  }}
                >
                  <Star
                    size={20}
                    fill={
                      chats.find((c) => c.id === chat.id)?.favorite
                        ? "currentColor"
                        : "none"
                    }
                  />
                </button>
              </div>
              <div className="messages">
                {messages.length ? (
                  messages.map((m) => (
                    <div
                      key={m.id}
                      className={`bubble ${m.sender_id === profile.id ? "mine" : ""}`}
                    >
                      {chat.is_group && (
                        <small>
                          {chat.conversation_members?.find(
                            (x: Row) => x.user_id === m.sender_id,
                          )?.profiles?.name || "Partecipante"}
                        </small>
                      )}
                      {m.media_path && (
                        <Photo
                          bucket="chat-media"
                          path={m.media_path}
                          alt="Foto ricevuta"
                          className="chat-photo"
                        />
                      )}
                      <p>{m.body}</p>
                      <small>
                        {new Date(m.created_at).toLocaleTimeString("it-IT", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        {m.sender_id === profile.id &&
                          (m.message_reads.some(
                            (r: Row) => r.user_id !== profile.id,
                          ) ? (
                            <>
                              <CheckCheck size={13} /> Letto
                            </>
                          ) : (
                            "Inviato"
                          ))}
                      </small>
                    </div>
                  ))
                ) : (
                  <Empty icon={MessageCircle} title="Rompi il ghiaccio.">
                    Invia il primo messaggio. Le parole giuste sono le tue.
                  </Empty>
                )}
              </div>
              <form
                className="send"
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.currentTarget,
                    f = new FormData(form);
                  void run(async () => {
                    const file = f.get("photo") as File;
                    const body = String(f.get("body") || "").trim();
                    if (!body && !file?.size) return;
                    const path = file?.size
                      ? await upload(
                          "chat-media",
                          file,
                          `${chat.id}/${profile.id}`,
                        )
                      : null;
                    const sent = await db
                      .from("messages")
                      .insert({
                        conversation_id: chat.id,
                        sender_id: profile.id,
                        body,
                        media_path: path,
                      })
                      .select("*,message_reads(user_id)")
                      .single();
                    if (sent.error && path)
                      await db.storage.from("chat-media").remove([path]);
                    check(sent.error);
                    setMessages((previous) =>
                      [
                        ...previous.filter((m) => m.id !== sent.data!.id),
                        sent.data!,
                      ].sort((a, b) =>
                        a.created_at.localeCompare(b.created_at),
                      ),
                    );
                    form.reset();
                  });
                }}
              >
                <label aria-label="Allega foto">
                  <ImagePlus />
                  <input
                    name="photo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                  />
                </label>
                <input
                  name="body"
                  placeholder="Scrivi un messaggio…"
                  aria-label="Messaggio"
                  maxLength={8000}
                />
                <button
                  className="round accent"
                  aria-label="Invia"
                  disabled={busy}
                >
                  <Send size={20} />
                </button>
              </form>
            </>
          ) : (
            <>
              <ChatList
                chats={chats}
                uid={profile.id}
                open={(c) => {
                  setMessages([]);
                  setChat(c);
                }}
                create={() => go("Cerca")}
              />
            </>
          ))}
        {tab === "Notifiche" && (
          <>
            <div className="eyebrow">QUALCUNO TI PENSA</div>
            <h1>Il tuo piccolo mondo.</h1>
            {notifications.length ? (
              <>
                <button
                  className="text"
                  onClick={() =>
                    void run(async () => {
                      check(
                        (
                          await db
                            .from("notifications")
                            .update({ read_at: new Date().toISOString() })
                            .is("read_at", null)
                        ).error,
                      );
                      await load();
                    })
                  }
                >
                  Segna tutte come lette
                </button>
                {notifications.map((n) => (
                  <button
                    className={`person ${!n.read_at ? "unread" : ""}`}
                    key={n.id}
                    onClick={() => person(n.profiles)}
                  >
                    <Photo
                      bucket="avatars"
                      path={n.profiles.avatar_path}
                      alt=""
                    />
                    <span>
                      <strong>{n.profiles.name}</strong>
                      <small>
                        {n.kind === "follow"
                          ? "Ha iniziato a seguirti"
                          : n.kind === "like"
                            ? "Ha messo mi piace al tuo post"
                            : "Ha commentato il tuo post"}{" "}
                        · {new Date(n.created_at).toLocaleDateString("it-IT")}
                      </small>
                    </span>
                  </button>
                ))}
              </>
            ) : (
              <Empty icon={Bell} title="Per ora, un po’ di quiete.">
                Nuovi follower, mi piace e commenti: tutte le novità troveranno
                posto qui.
              </Empty>
            )}
          </>
        )}
        {tab === "Profilo" && (
          <>
            <div className="profile-cover" />
            <div className="profile-top">
              <Photo
                bucket="avatars"
                path={target.avatar_path}
                alt={`Avatar di ${target.name}`}
                className="avatar big"
              />
              {view && (
                <button className="text" onClick={() => setView(null)}>
                  Il mio profilo
                </button>
              )}
            </div>
            <h1>{target.name}</h1>
            <p className="muted">@{target.username}</p>
            <p>{target.bio || "Una storia ancora tutta da scrivere."}</p>
            <div className="stats">
              <span>
                <strong>
                  {posts.filter((p) => p.author_id === target.id).length}
                </strong>{" "}
                post recenti
              </span>
              <span>
                <strong>{counts[0]}</strong> follower
              </span>
              <span>
                <strong>{counts[1]}</strong> seguiti
              </span>
            </div>
            {target.id !== profile.id && (
              <div className="row safety-actions">
                <button
                  className="text"
                  onClick={() => setReport({ target_id: target.id })}
                >
                  Segnala profilo
                </button>
                <button
                  className="text danger"
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      const exists = blocks.some(
                        (b) => b.blocked_id === target.id,
                      );
                      check(
                        (
                          await (exists
                            ? db
                                .from("user_blocks")
                                .delete()
                                .eq("blocker_id", profile.id)
                                .eq("blocked_id", target.id)
                            : db.from("user_blocks").insert({
                                blocker_id: profile.id,
                                blocked_id: target.id,
                              }))
                        ).error,
                      );
                      await load();
                      setNotice(
                        exists
                          ? "Persona sbloccata."
                          : "Persona bloccata: contenuti nascosti e nuovi messaggi impediti.",
                      );
                    })
                  }
                >
                  {blocks.some((b) => b.blocked_id === target.id)
                    ? "Sblocca persona"
                    : "Blocca persona"}
                </button>
              </div>
            )}
            {target.id !== profile.id ? (
              <div className="row">
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() =>
                    void run(async () => {
                      const exists = follows.some(
                        (f) => f.following_id === target.id,
                      );
                      check(
                        (
                          await (exists
                            ? db
                                .from("follows")
                                .delete()
                                .eq("follower_id", profile.id)
                                .eq("following_id", target.id)
                            : db.from("follows").insert({
                                follower_id: profile.id,
                                following_id: target.id,
                              }))
                        ).error,
                      );
                      await load();
                    })
                  }
                >
                  {follows.some((f) => f.following_id === target.id)
                    ? "Non seguire più"
                    : "Segui"}
                </button>
                <button
                  className="secondary"
                  onClick={() => void run(() => start([target.id]))}
                >
                  <MessageCircle size={18} /> Messaggio
                </button>
              </div>
            ) : (
              <>
                <details>
                  <summary>Modifica profilo</summary>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      void run(async () => {
                        const file = f.get("avatar") as File;
                        const avatar_path = file?.size
                          ? await upload("avatars", file, profile.id)
                          : profile.avatar_path;
                        check(
                          (
                            await db
                              .from("profiles")
                              .update({
                                name: f.get("name"),
                                bio: f.get("bio"),
                                avatar_path,
                              })
                              .eq("id", profile.id)
                          ).error,
                        );
                        await loadProfile(profile.id);
                        setNotice("Profilo aggiornato.");
                      });
                    }}
                  >
                    {field("name", "Nome", "text", true, profile.name)}
                    <label>
                      Bio
                      <textarea
                        name="bio"
                        maxLength={300}
                        defaultValue={profile.bio}
                      />
                    </label>
                    {fileInput("avatar")}
                    <button className="primary" disabled={busy}>
                      Salva modifiche
                    </button>
                  </form>
                </details>
                <button
                  className="text"
                  onClick={() =>
                    void run(async () => {
                      check((await db.auth.signOut()).error);
                    })
                  }
                >
                  <LogOut size={17} /> Esci dall’account
                </button>
                <button
                  className="text danger"
                  disabled={busy}
                  onClick={() => {
                    if (
                      confirm(
                        "Eliminare definitivamente account, profilo e contenuti? Questa azione è irreversibile.",
                      )
                    )
                      void run(async () => {
                        check(
                          (await db.functions.invoke("delete-account")).error,
                        );
                        await db.auth.signOut();
                        setNotice("Account eliminato.");
                      });
                  }}
                >
                  Elimina definitivamente account e dati
                </button>
                <a
                  className="text"
                  href={`${import.meta.env.BASE_URL}privacy-policy.html`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Privacy e gestione dei dati ↗
                </a>
              </>
            )}
            <div className="profile-grid">
              {posts
                .filter((p) => p.author_id === target.id)
                .flatMap((p) =>
                  p.post_media.map((m: Row) => (
                    <Photo
                      key={m.id}
                      bucket="posts"
                      path={m.path}
                      alt={p.caption || "Post"}
                      className="grid-photo"
                    />
                  )),
                )}
            </div>
          </>
        )}
      </main>
      <nav className="wa-nav" aria-label="Navigazione principale">
        {[
          [MessageCircle, "Chat", "Chat"],
          [CircleDashed, "Home", "Aggiornamenti"],
          [MapPin, "Mappa", "Mappa"],
          [Phone, "Chiamate", "Chiamate"],
        ].map(([Icon, t, label]) => {
          const I = Icon as typeof Home;
          return (
            <button
              key={String(t)}
              aria-current={tab === t ? "page" : undefined}
              className={tab === t ? "active" : ""}
              onClick={() => go(String(t))}
            >
              <span className="nav-icon">
                <I size={24} />
              </span>
              <span>{String(label)}</span>
            </button>
          );
        })}
      </nav>
      {report && (
        <div className="overlay">
          <section className="modal">
            <button
              className="close"
              aria-label="Chiudi segnalazione"
              onClick={() => setReport(null)}
            >
              <X />
            </button>
            <h2>Aiutaci a proteggere questo spazio.</h2>
            <p>
              Descrivi il contenuto o il comportamento. La segnalazione sarà
              visibile solo al team di moderazione.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void run(async () => {
                  check(
                    (
                      await db.from("reports").insert({
                        ...report,
                        reporter_id: profile.id,
                        reason: f.get("reason"),
                      })
                    ).error,
                  );
                  setReport(null);
                  setNotice(
                    "Segnalazione inviata al team di moderazione. Grazie.",
                  );
                });
              }}
            >
              <label>
                Motivo
                <textarea
                  name="reason"
                  required
                  minLength={3}
                  maxLength={2000}
                />
              </label>
              <button className="primary" disabled={busy}>
                Invia segnalazione
              </button>
            </form>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
          </section>
        </div>
      )}
      {compose && (
        <div className="overlay">
          <section className="modal">
            <button
              className="close"
              aria-label="Chiudi"
              onClick={() => setCompose(false)}
            >
              <X />
            </button>
            <div className="eyebrow">UN MOMENTO TUTTO TUO</div>
            <h2>Cosa vuoi condividere?</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                void run(async () => {
                  const path = await upload(
                    "posts",
                    (f.get("photo") as File)?.size
                      ? (f.get("photo") as File)
                      : cameraFile!,
                    profile.id,
                  );
                  const { data, error } = await db
                    .from("posts")
                    .insert({
                      author_id: profile.id,
                      caption: f.get("caption"),
                    })
                    .select()
                    .single();
                  if (error) {
                    await db.storage.from("posts").remove([path]);
                    check(error);
                  }
                  const media = await db
                    .from("post_media")
                    .insert({ post_id: data.id, path });
                  if (media.error) {
                    await db.from("posts").delete().eq("id", data.id);
                    await db.storage.from("posts").remove([path]);
                    check(media.error);
                  }
                  setCompose(false);
                  setCameraFile(null);
                  await load();
                  go("Home");
                });
              }}
            >
              {fileInput("photo", !cameraFile)}
              {cameraFile && (
                <p>Foto dalla fotocamera pronta: {cameraFile.name}</p>
              )}
              <label>
                Didascalia
                <textarea
                  name="caption"
                  maxLength={2200}
                  placeholder="Racconta questo momento…"
                />
              </label>
              <button className="primary" disabled={busy}>
                {busy ? "Pubblicazione…" : "Condividi il momento"}
                <ArrowUpRight size={18} />
              </button>
            </form>
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
          </section>
        </div>
      )}
      {story && (
        <div className="overlay" onClick={() => setStory(null)}>
          <section className="story-view">
            <button className="close" aria-label="Chiudi storia">
              <X />
            </button>
            <strong>@{story.profiles.username}</strong>
            <Photo
              bucket="stories"
              path={story.path}
              alt="Storia"
              className="story-photo"
            />
            {story.author_id === profile.id && (
              <button
                className="secondary"
                onClick={(e) => {
                  e.stopPropagation();
                  void run(async () => {
                    check(
                      (await db.from("stories").delete().eq("id", story.id))
                        .error,
                    );
                    await db.storage.from("stories").remove([story.path]);
                    setStory(null);
                    await load();
                  });
                }}
              >
                Elimina storia
              </button>
            )}
          </section>
        </div>
      )}
      {comments && (
        <div className="overlay">
          <section className="modal">
            <button
              className="close"
              aria-label="Chiudi commenti"
              onClick={() => setComments(null)}
            >
              <X />
            </button>
            <h2>Parliamone.</h2>
            <div className="comment-list">
              {comments.length ? (
                comments.map((c) => (
                  <div className="comment" key={c.id}>
                    <strong>@{c.profiles.username}</strong>
                    <p>{c.body}</p>
                    {c.author_id === profile.id && (
                      <button
                        className="text"
                        onClick={() =>
                          void run(async () => {
                            check(
                              (
                                await db
                                  .from("comments")
                                  .delete()
                                  .eq("id", c.id)
                              ).error,
                            );
                            setComments(comments.filter((x) => x.id !== c.id));
                            await load();
                          })
                        }
                      >
                        Elimina
                      </button>
                    )}
                  </div>
                ))
              ) : (
                <p>Lascia il primo pensiero.</p>
              )}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget,
                  f = new FormData(form);
                void run(async () => {
                  const { data, error } = await db
                    .from("comments")
                    .insert({
                      post_id: postId,
                      author_id: profile.id,
                      body: f.get("body"),
                    })
                    .select("*,profiles!author_id(*)")
                    .single();
                  check(error);
                  setComments([...comments, data]);
                  form.reset();
                  await load();
                });
              }}
            >
              <input
                name="body"
                required
                maxLength={2000}
                placeholder="Scrivi un commento"
                aria-label="Commento"
              />
              <button className="primary" disabled={busy}>
                Invia <Send size={18} />
              </button>
            </form>
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
    <InstallBanner />
  </React.StrictMode>,
);
