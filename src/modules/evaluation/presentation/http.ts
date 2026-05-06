import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { DomainError, NotFoundError, ValidationError } from "../domain/errors";

export function ok(data: unknown, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function errorResponse(error: unknown) {
  const maybeMongoError = error as { code?: number; message?: string } | null;
  if (maybeMongoError?.code === 11000) {
    // #region agent log
    fetch("http://127.0.0.1:7755/ingest/3ca6953e-43bd-45cb-b9e0-1ae758bf14d9", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "b8981e" },
      body: JSON.stringify({
        sessionId: "b8981e",
        runId: "post-fix",
        hypothesisId: "H4",
        location: "src/modules/evaluation/presentation/http.ts:11",
        message: "Mapped duplicate key error to conflict response",
        data: { code: 11000, status: 409 },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
    // #endregion
    return NextResponse.json(
      { error: "Duplicate value already exists. Please use a different value." },
      { status: 409 }
    );
  }
  if (error instanceof NotFoundError) {
    return NextResponse.json({ error: error.message }, { status: 404 });
  }
  if (error instanceof ValidationError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (error instanceof ZodError) {
    const message =
      error.issues.map((issue) => issue.message).join("; ") || "Invalid input";
    return NextResponse.json({ error: message }, { status: 400 });
  }
  if (error instanceof DomainError) {
    return NextResponse.json({ error: error.message }, { status: 409 });
  }
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}
