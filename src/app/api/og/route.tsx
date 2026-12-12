import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { NextRequest } from "next/server";

/** Share picture: the page title with name and photo. */
export async function GET(request: NextRequest) {
  const title = (request.nextUrl.searchParams.get("title") ?? "Abdur Rauf").slice(0, 110);
  const photo = await readFile(join(process.cwd(), "public", "avatar.jpg"));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 70, background: "#fbfaf7", color: "#111", borderBottom: "24px solid #ff5b24" }}>
        <div style={{ fontSize: title.length > 60 ? 58 : 72, fontWeight: 700, lineHeight: 1.1, letterSpacing: -2 }}>{title}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`data:image/jpeg;base64,${photo.toString("base64")}`} alt="" width={110} height={110} style={{ borderRadius: 999, border: "3px solid #111" }} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 36, fontWeight: 700 }}>Abdur Rauf</div>
            <div style={{ fontSize: 26, color: "#6e6b64" }}>Full Stack Developer & Real Estate Support</div>
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=86400, s-maxage=31536000" } },
  );
}
