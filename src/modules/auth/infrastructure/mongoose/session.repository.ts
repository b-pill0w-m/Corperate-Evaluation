import { randomUUID } from "node:crypto";
import { connectToDatabase } from "@/lib/db/mongoose";
import { AuthSessionModel } from "@/modules/evaluation/infrastructure/mongoose/schemas/auth-session.schema";
import type { ISessionRepository } from "../../application/ports";

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7;

export class MongooseSessionRepository implements ISessionRepository {
  async create(userId: string): Promise<string> {
    await connectToDatabase();
    const token = randomUUID();
    await AuthSessionModel.create({
      token,
      userId,
      expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    });
    return token;
  }

  async getUserId(token: string): Promise<string | null> {
    await connectToDatabase();
    const session = await AuthSessionModel.findOne({
      token,
      expiresAt: { $gt: new Date() },
    }).lean();
    return session?.userId ?? null;
  }

  async delete(token: string): Promise<void> {
    await connectToDatabase();
    await AuthSessionModel.deleteOne({ token });
  }
}
