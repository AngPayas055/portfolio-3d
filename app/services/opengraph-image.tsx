import { ImageResponse } from "next/og";

export const alt = "Jhon Rey Mendiola — Business websites and custom web applications";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <div style={{ background: "#101318", color: "white", width: "100%", height: "100%",
      padding: 84, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
      <span style={{ fontSize: 34, color: "#ff854f" }}>JHON REY MENDIOLA / SERVICES</span>
      <span style={{ fontSize: 90, lineHeight: 1.05 }}>Digital solutions built for your business.</span>
      <span style={{ fontSize: 36 }}>Business websites · Custom applications · Monthly care</span>
    </div>, size,
  );
}
