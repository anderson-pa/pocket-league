import { expect, it } from "vitest";
import { SESSION_SECONDS, createSession, isPasscode, isValidSession } from "./session";

const NOW = 1_800_000_000_000;

it("accepts its own session until it expires", () => {
  const session = createSession("correct horse", NOW);
  expect(isValidSession(session, "correct horse", NOW)).toBe(true);
  expect(isValidSession(session, "correct horse", NOW + SESSION_SECONDS * 1000)).toBe(false);
});

it("rejects a session after the passcode changes", () => {
  expect(isValidSession(createSession("correct horse", NOW), "battery staple", NOW)).toBe(false);
});

it("rejects a session whose expiry was edited", () => {
  const [expires, signature] = createSession("correct horse", NOW).split(".");
  expect(isValidSession(`${Number(expires) + 1}.${signature}`, "correct horse", NOW)).toBe(false);
});

it.each(["", ".", "123", "123.", "abc.def"])("rejects the malformed session %j", (session) => {
  expect(isValidSession(session, "correct horse", NOW)).toBe(false);
});

it("compares passcodes exactly", () => {
  expect(isPasscode("correct horse", "correct horse")).toBe(true);
  expect(isPasscode("correct horsE", "correct horse")).toBe(false);
  expect(isPasscode("", "correct horse")).toBe(false);
});
