import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { DomainError, NotFoundError, ValidationError } from "../domain/errors";
import { AccessConflictError, AccessValidationError } from "@/modules/access/domain/errors";

export function ok(data: unknown, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function errorResponse(error: unknown) {
  if (error instanceof AccessConflictError) {
    return NextResponse.json({ error: error.message }, { status: 409 });
  }
  if (error instanceof AccessValidationError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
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
