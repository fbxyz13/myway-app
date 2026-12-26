import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};
const dismissedKey = "myway-install-dismissed";
function dismissed() {
  try {
    return localStorage.getItem(dismissedKey) === "1";
  } catch {
    return false;
  }
}

export function InstallBanner() {
  const [platform, setPlatform] = useState<"ios" | "android" | null>(null);
  const [installEvent, setInstallEvent] = useState<InstallEvent | null>(null);
  useEffect(() => {
    if (Capacitor.isNativePlatform()) return;
    const standalone = matchMedia("(display-mode: standalone)");
    const installed = () =>
      standalone.matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone;
    const ios =
      /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (!installed() && !dismissed() && ios) setPlatform("ios");
    const beforeInstall = (event: Event) => {
      if (!/Android/i.test(navigator.userAgent) || installed() || dismissed())
        return;
      event.preventDefault();
      setInstallEvent(event as InstallEvent);
      setPlatform("android");
    };
    const hide = () => {
      setPlatform(null);
      setInstallEvent(null);
    };
    const modeChange = () => {
      if (installed()) hide();
    };
    window.addEventListener("beforeinstallprompt", beforeInstall);
    window.addEventListener("appinstalled", hide);
    standalone.addEventListener("change", modeChange);
    return () => {
      window.removeEventListener("beforeinstallprompt", beforeInstall);
      window.removeEventListener("appinstalled", hide);
      standalone.removeEventListener("change", modeChange);
    };
  }, []);
  if (!platform) return null;
  function dismiss() {
    try {
      localStorage.setItem(dismissedKey, "1");
    } catch {
      /* Storage may be disabled. */
    }
    setPlatform(null);
  }
  return (
    <aside className="install-banner" aria-labelledby="install-title">
      <img
        src={`${import.meta.env.BASE_URL}icons/icon-192.png`}
        width="44"
        height="44"
        alt=""
      />
      <div>
        <strong id="install-title">My Way sulla schermata Home?</strong>
        <p>
          {platform === "ios"
            ? "In Safari tocca Condividi → Aggiungi alla schermata Home → Aggiungi."
            : "Installa My Way per aprirla direttamente dalla schermata Home."}
        </p>
        <div className="install-actions">
          {platform === "android" && (
            <button
              onClick={async () => {
                if (!installEvent) return;
                await installEvent.prompt();
                const choice = await installEvent.userChoice;
                if (choice.outcome === "dismissed") dismiss();
                else setPlatform(null);
                setInstallEvent(null);
              }}
            >
              Installa
            </button>
          )}
          <button onClick={dismiss}>Non mostrare più</button>
        </div>
      </div>
    </aside>
  );
}

if (
  "serviceWorker" in navigator &&
  import.meta.env.PROD &&
  !Capacitor.isNativePlatform()
) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .catch(console.error);
  });
}
