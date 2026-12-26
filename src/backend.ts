import { createClient } from "@supabase/supabase-js";
const env = import.meta.env;
export const configured =
  /^https:\/\/[a-z0-9.-]+(?::[0-9]+)?$/i.test(env.VITE_SUPABASE_URL || "") &&
  !!env.VITE_SUPABASE_ANON_KEY;
export const db = createClient(
  configured ? env.VITE_SUPABASE_URL : "https://unconfigured.supabase.co",
  configured ? env.VITE_SUPABASE_ANON_KEY : "unconfigured",
  { auth: { flowType: "pkce" } },
);
export function check(error: { message: string } | null) {
  if (error) {
    const text = error.message;
    if (/invalid login credentials/i.test(text))
      throw new Error("Email o password non corrette.");
    if (/email not confirmed/i.test(text))
      throw new Error("Conferma il tuo indirizzo email prima di accedere.");
    if (/duplicate key.*username/i.test(text))
      throw new Error("Questo username è già stato scelto. Provane un altro.");
    if (/email rate limit|too many requests/i.test(text))
      throw new Error("Troppi tentativi. Attendi qualche minuto e riprova.");
    if (/schema cache|does not exist|permission denied/i.test(text))
      throw new Error(
        "Il database non è ancora pronto. Completa la configurazione SQL descritta nel README.",
      );
    throw new Error("Operazione non riuscita. Dettagli: " + text);
  }
}
export async function upload(bucket: string, file: File, prefix: string) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 10485760
  )
    throw new Error("Scegli una foto JPG, PNG o WebP fino a 10 MB.");
  const path = `${prefix}/${crypto.randomUUID()}.${file.type.split("/")[1]}`;
  const { error } = await db.storage.from(bucket).upload(path, file);
  check(error);
  return path;
}
export async function signed(bucket: string, path: string) {
  let duration = 3600;
  if (bucket === "stories") {
    const story = await db
      .from("stories")
      .select("expires_at")
      .eq("path", path)
      .single();
    check(story.error);
    duration = Math.max(
      1,
      Math.min(
        3600,
        Math.floor(
          (new Date(story.data!.expires_at).getTime() - Date.now()) / 1000,
        ),
      ),
    );
  }
  const { data, error } = await db.storage
    .from(bucket)
    .createSignedUrl(path, duration);
  check(error);
  return data!.signedUrl;
}
