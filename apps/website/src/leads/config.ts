export function leadMode(env = process.env) {
  if (env.NODE_ENV === "development" && !env.VERCEL_ENV) return "development";
  if (env.VERCEL_ENV === "preview" && env.LEADS_DATABASE_URL && (env.LEADS_RATE_SECRET?.length ?? 0) >= 32) return "preview";
  return "disabled";
}
