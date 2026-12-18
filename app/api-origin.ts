export const api = (
  process.env.NEXT_PUBLIC_API_URL ??
  (process.env.NODE_ENV === "production"
    ? "https://jmendiola-backend.onrender.com"
    : "http://localhost:4000")
)?.replace(/\/$/, "");
