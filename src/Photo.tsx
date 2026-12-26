import { useEffect, useState } from "react";
import { User } from "lucide-react";
import { signed } from "./backend";
export type Row = Record<string, any>;
export function Photo({
  bucket,
  path,
  ...props
}: {
  bucket: string;
  path?: string | null;
  alt: string;
  className?: string;
}) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    let active = true;
    setUrl("");
    const refresh = () => {
      if (path)
        signed(bucket, path)
          .then((u) => {
            if (active) setUrl(u);
          })
          .catch(() => {
            if (active) setUrl("");
          });
    };
    refresh();
    const timer = setInterval(refresh, 50 * 60 * 1000);
    return () => {
      clearInterval(timer);
      active = false;
    };
  }, [bucket, path]);
  return url ? (
    <img src={url} {...props} />
  ) : (
    <div className={props.className || "avatar"}>
      <User size={22} />
    </div>
  );
}
