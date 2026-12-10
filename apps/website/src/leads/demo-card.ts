import { createHmac, timingSafeEqual } from "node:crypto";

const tokenPattern = /^([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\.(\d{10})\.([A-Za-z0-9_-]{43})$/;
const lifetime = 86_400;

function signature(value: string, secret: string) {
  return createHmac("sha256", secret).update(`demo-card:v1:${value}`).digest();
}

export function demoCardPath(id: string, secret: string, now = Date.now()) {
  const value = `${id}.${Math.floor(now / 1000) + lifetime}`;
  return `/demo/crm/${value}.${signature(value, secret).toString("base64url")}`;
}

export function demoCardId(token: string, secret: string, now = Date.now()) {
  const match = tokenPattern.exec(token);
  if (!match) return null;
  const [, id, expires, mac] = match;
  const current = Math.floor(now / 1000);
  if (Number(expires) <= current || Number(expires) > current + lifetime) return null;
  return timingSafeEqual(Buffer.from(signature(`${id}.${expires}`, secret).toString("base64url")), Buffer.from(mac)) ? id : null;
}
