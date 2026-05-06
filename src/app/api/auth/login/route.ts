import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAuthSession, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { findAccessUserByEmail } from "@/modules/evaluation/infrastructure/repositories/access-control.repository";
import { errorResponse } from "@/modules/evaluation/presentation/http";

const loginSchema = z.object({
  email: z.string().email(),
});

export async function POST(request: NextRequest) {
  try {
    const payload = loginSchema.parse(await request.json());
    const user = await findAccessUserByEmail(payload.email);
    if (!user) {
      return NextResponse.json({ error: "User is not provisioned" }, { status: 403 });
    }
    const token = await createAuthSession(user.id);
    const response = NextResponse.json({ data: user });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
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
