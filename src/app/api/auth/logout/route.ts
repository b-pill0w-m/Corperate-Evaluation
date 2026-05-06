import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { logoutUseCase } from "@/modules/auth/application/use-cases/logout.use-case";
import { MongooseSessionRepository } from "@/modules/auth/infrastructure/mongoose/session.repository";

export async function POST() {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  await logoutUseCase(token, new MongooseSessionRepository());
  const response = NextResponse.json({ data: { ok: true } });
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(0),
  });
  return response;
}
