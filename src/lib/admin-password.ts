import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const HASH_LENGTH = 32;
const SESSION_HOURS = 12;
const MIN_LENGTH = 12;

export const passwordProblem = (password: string) =>
  password.length < MIN_LENGTH ? `Use at least ${MIN_LENGTH} characters. Three or four random words work well.` : null;

const scramble = (password: string, salt: Buffer) =>
  new Promise<Buffer>((done, fail) =>
    scrypt(password, salt, HASH_LENGTH, { N: 2 ** 15, maxmem: 2 ** 26 }, (error, hash) => (error ? fail(error) : done(hash))),
  );

/** A scrambled form of the password. The password can't be read back from it. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await scramble(password, salt)).toString("hex")}`;
}

export async function checkPassword(password: string, stored: string): Promise<boolean> {
  const [salt, hash] = stored.split(":").map((part) => Buffer.from(part, "hex"));
  if (!salt?.length || hash?.length !== HASH_LENGTH) return false;
  return timingSafeEqual(await scramble(password, salt), hash);
}

const sign = (text: string, secret: string) => createHmac("sha256", secret).update(text).digest("hex");

/** Proof of being signed in: an end time, plus a signature only we can make. */
export function makeSession(secret: string, now: Date): string {
  const ends = String(now.getTime() + SESSION_HOURS * 3_600_000);
  return `${ends}.${sign(ends, secret)}`;
}

export function isSessionGood(token: string | undefined, secret: string, now: Date): boolean {
  if (!token || !secret) return false;
  const [ends, signature = ""] = token.split(".");
  const expected = Buffer.from(sign(ends, secret));
  const given = Buffer.from(signature);
  return given.length === expected.length && timingSafeEqual(given, expected) && Number(ends) > now.getTime();
}

/** Counts wrong passwords, and says when to stop trying for a while. */
export function makeLimiter(max: number, minutes: number) {
  let fails: number[] = [];
  return {
    blocked(now: Date) {
      fails = fails.filter((time) => now.getTime() - time < minutes * 60_000);
      return fails.length >= max;
    },
    fail(now: Date) {
      fails.push(now.getTime());
    },
    clear() {
      fails = [];
    },
  };
}
