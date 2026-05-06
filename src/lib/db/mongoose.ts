import mongoose from "mongoose";

const MONGODB_URI =
  process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/evaluation_system";

declare global {
  var mongooseConn:
    | {
        conn: typeof mongoose | null;
        promise: Promise<typeof mongoose> | null;
      }
    | undefined;
}

const globalState = global.mongooseConn ?? { conn: null, promise: null };

if (!global.mongooseConn) {
  global.mongooseConn = globalState;
}

export async function connectToDatabase() {
  if (globalState.conn) {
    return globalState.conn;
  }

  if (!globalState.promise) {
    // #region agent log
    fetch("http://127.0.0.1:7755/ingest/3ca6953e-43bd-45cb-b9e0-1ae758bf14d9", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Debug-Session-Id": "b8981e" },
      body: JSON.stringify({
        sessionId: "b8981e",
        runId: "pre-fix",
        hypothesisId: "H2",
        location: "src/lib/db/mongoose.ts:30",
        message: "Initializing mongoose connection",
        data: {
          isLocalMongoUri: MONGODB_URI.includes("127.0.0.1") || MONGODB_URI.includes("localhost"),
        },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
    // #endregion
    globalState.promise = mongoose.connect(MONGODB_URI, { bufferCommands: false });
  }

  globalState.conn = await globalState.promise;
  return globalState.conn;
}
