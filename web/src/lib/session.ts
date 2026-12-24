import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_SECONDS = 60 * 60 * 24 * 180;
export const MIN_PASSCODE = 8;

const digest = (value: string) => createHash("sha256").update(value).digest();

// Signed with the passcode itself, so changing the passcode signs everyone out.
const sign = (expires: string, passcode: string) =>
  createHmac("sha256", digest(`pocket-league:${passcode}`)).update(expires).digest("base64url");

const same = (one: string, two: string) => timingSafeEqual(digest(one), digest(two));

export const isPasscode = (attempt: string, passcode: string) => same(attempt, passcode);

export function createSession(passcode: string, now = Date.now()) {
  const expires = String(now + SESSION_SECONDS * 1000);
  return `${expires}.${sign(expires, passcode)}`;
}

export function isValidSession(session: string, passcode: string, now = Date.now()) {
  const [expires, signature] = session.split(".");
  if (!expires || !signature) return false;
  return same(signature, sign(expires, passcode)) && Number(expires) > now;
}
