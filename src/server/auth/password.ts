import bcrypt from "bcryptjs";

const ROUNDS = 12;

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, ROUNDS);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

/** At least 8 chars with a letter and a digit. */
export const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;

let dummy: Promise<string> | undefined;
/** Real bcrypt hash used to equalise timing when an email does not exist. */
export function dummyHash(): Promise<string> {
  return (dummy ??= bcrypt.hash("timing-equaliser", ROUNDS));
}
