import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { MIN_PASSCODE, isValidSession } from "./session";

export const SESSION_COOKIE = "scorekeeper";

/** The configured passcode, or null when it's missing or too short to be safe. */
export function configuredPasscode() {
  const passcode = process.env.SCOREKEEPER_PASSCODE ?? "";
  return passcode.length >= MIN_PASSCODE ? passcode : null;
}

export async function isKeeper() {
  const session = (await cookies()).get(SESSION_COOKIE)?.value;
  const passcode = configuredPasscode();
  await io(); // Checking the expiry reads the clock.
  return Boolean(session && passcode && isValidSession(session, passcode));
}

/** Every scorekeeper page and action calls this before touching data. */
export async function requireKeeper() {
  if (!(await isKeeper())) redirect("/login");
}
