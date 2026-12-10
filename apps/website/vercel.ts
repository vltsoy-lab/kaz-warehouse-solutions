export const config = {
  crons: process.env.VERCEL_ENV === "production" && process.env.ESPOCRM_CRON_ENABLED === "true"
    ? [{ path: "/api/internal/lead-delivery", schedule: "* * * * *" }]
    : [],
};
