import { readFileSync } from "node:fs";
const response = await fetch(
  "https://api.supabase.com/v1/projects/iquoesmtixeeuibnuyin/database/query",
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.SUPABASE_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query: readFileSync(
        process.argv[2] || "supabase/migrations/202612260002_nearby.sql",
        "utf8",
      ),
    }),
  },
);
if (!response.ok)
  throw new Error(
    `Migration failed: ${response.status} ${await response.text()}`,
  );
console.log("Nearby migration applied:", response.status);
