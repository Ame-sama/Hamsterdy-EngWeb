import dns from "node:dns";
import mongoose from "mongoose";

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

// Cache the connection on globalThis so hot reloads and warm serverless
// invocations reuse a single connection instead of opening new ones.
const globalForMongoose = globalThis as typeof globalThis & {
  mongooseCache?: MongooseCache;
};

const cache: MongooseCache =
  globalForMongoose.mongooseCache ??
  (globalForMongoose.mongooseCache = { conn: null, promise: null });

export async function connectDB(): Promise<typeof mongoose> {
  if (cache.conn) return cache.conn;

  if (!cache.promise) {
    const uri = process.env.MONGODB_URI;
    if (!uri) throw new Error("MONGODB_URI is not set");

    // Optional override for hosts where Node cannot read the system DNS
    // (e.g. IPv6 link-local resolvers on Windows), which breaks mongodb+srv.
    const dnsServers = process.env.MONGODB_DNS_SERVERS;
    // dns.promises (used by the MongoDB driver) can hold its own resolver, so
    // set both explicitly.
    if (dnsServers) {
      const servers = dnsServers.split(",").map((s) => s.trim()).filter(Boolean);
      dns.setServers(servers);
      dns.promises.setServers(servers);
    }

    cache.promise = mongoose.connect(uri, {
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10_000,
    });
  }

  try {
    cache.conn = await cache.promise;
  } catch (err) {
    // Allow the next call to retry instead of reusing a rejected promise.
    cache.promise = null;
    throw err;
  }

  return cache.conn;
}
