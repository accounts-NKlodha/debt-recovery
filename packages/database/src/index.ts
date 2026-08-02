import mongoose from "mongoose";
import * as models from "./models.js";

export * from "./models.js";

export async function connectDB(uri: string): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }
  return mongoose.connect(uri, {
    autoIndex: true,
  });
}

export async function disconnectDB(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export async function checkDBHealth(): Promise<{
  status: "connected" | "disconnected";
  latencyMs?: number;
}> {
  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    return { status: "disconnected" };
  }
  try {
    const start = Date.now();
    await mongoose.connection.db.admin().ping();
    const latencyMs = Date.now() - start;
    return { status: "connected", latencyMs };
  } catch (error) {
    return { status: "disconnected" };
  }
}

// Immutable audit log creator helper
export async function createAuditLog(
  action: string,
  details: Record<string, any>,
  user: string = "system",
  clientId?: string,
): Promise<any> {
  const log = new models.AuditLog({
    clientId: clientId ? new mongoose.Types.ObjectId(clientId) : undefined,
    action,
    details,
    user,
    timestamp: new Date(),
  });
  return log.save();
}
