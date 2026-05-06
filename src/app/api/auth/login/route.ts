import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { loginUseCase } from "@/modules/auth/application/use-cases/login.use-case";
import { MongooseUserRepository } from "@/modules/access/infrastructure/mongoose/access-control.repository";
import { MongooseSessionRepository } from "@/modules/auth/infrastructure/mongoose/session.repository";
import { errorResponse } from "@/modules/evaluation/presentation/http";

const loginSchema = z.object({
  email: z.string().email(),
});

export async function POST(request: NextRequest) {
  try {
    const payload = loginSchema.parse(await request.json());
    const result = await loginUseCase(
      payload.email,
      new MongooseUserRepository(),
      new MongooseSessionRepository()
    );
    if (!result) {
      return NextResponse.json({ error: "User is not provisioned" }, { status: 403 });
    }
    const response = NextResponse.json({ data: result.user });
    response.cookies.set(SESSION_COOKIE_NAME, result.token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
