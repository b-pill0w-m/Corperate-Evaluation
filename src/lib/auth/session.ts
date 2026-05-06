import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { connectToDatabase } from "@/lib/db/mongoose";
import { AuthSessionModel } from "@/modules/evaluation/infrastructure/mongoose/schemas/auth-session.schema";

export const SESSION_COOKIE_NAME = "everiable_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7;

export async function createAuthSession(userId: string): Promise<string> {
  await connectToDatabase();
  const token = randomUUID();
  await AuthSessionModel.create({
    token,
    userId,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
  });
  return token;
}

export async function getSessionUserId(): Promise<string | null> {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }

  await connectToDatabase();
  const session = await AuthSessionModel.findOne({
    token,
    expiresAt: { $gt: new Date() },
  }).lean();

  return session?.userId ?? null;
}

export async function deleteSessionByToken(token: string): Promise<void> {
  await connectToDatabase();
  await AuthSessionModel.deleteOne({ token });
}
