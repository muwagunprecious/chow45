import { config } from "dotenv";
// `.env.local` takes precedence when it exists, matching Next.js precedence, and
// `.env` is the committed fallback. Loading both matters for scripts run outside
// Next (`npm run db:seed`, scratch scripts): the Pool captures the connection
// string at construction time, so a missing `.env.local` would leave it holding
// `undefined` and every query would fail against localhost.
config({ path: ".env.local" });
config({ path: ".env" });
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as usersSchema from "./schema/users";
import * as vendorsSchema from "./schema/vendors";
import * as menuItemsSchema from "./schema/menu-items";
import * as menuExtrasSchema from "./schema/menu-extras";
import * as menuItemSizesSchema from "./schema/menu-item-sizes";
import * as deliverySchema from "./schema/delivery";
import * as ridersSchema from "./schema/riders";
import * as ordersSchema from "./schema/orders";
import * as cartSchema from "./schema/cart";
import * as vendorFinanceSchema from "./schema/vendor-finance";
import * as riderFinanceSchema from "./schema/rider-finance";
import * as categoriesSchema from "./schema/categories";
import * as waitlistSchema from "./schema/waitlist";

const fullSchema = {
    ...usersSchema,
    ...vendorsSchema,
    ...menuItemsSchema,
    ...menuExtrasSchema,
    ...menuItemSizesSchema,
    ...deliverySchema,
    ...ridersSchema,
    ...ordersSchema,
    ...cartSchema,
    ...vendorFinanceSchema,
    ...riderFinanceSchema,
    ...categoriesSchema,
    ...waitlistSchema,
};

function getDatabaseUrl(): string {
    let url = process.env.DATABASE_URL || "";
    if (!url) return url;

    // Supabase PgBouncer session mode runs on port 5432 with a strict 15-connection limit (EMAXCONNSESSION).
    // Port 6543 is Supabase's transaction mode pooler, which multiplexes queries and handles
    // thousands of concurrent connections. Automatically rewrite pooler 5432 to 6543.
    if (url.includes("pooler.supabase.com:5432")) {
        url = url.replace("pooler.supabase.com:5432", "pooler.supabase.com:6543");
    }

    return url;
}

const globalForDb = globalThis as unknown as {
    pool: Pool | undefined;
};

const isProd = process.env.NODE_ENV === "production";

const pool =
    globalForDb.pool ??
    new Pool({
        connectionString: getDatabaseUrl(),
        ssl: { rejectUnauthorized: false },
        // In serverless / multi-instance Next.js, keep max connections conservative per instance
        max: isProd ? 3 : 5,
        // Free idle connections quickly so Supabase connection slots aren't held unnecessarily
        idleTimeoutMillis: 10000,
        connectionTimeoutMillis: 10000,
    });

// ALWAYS cache the pool on globalThis across all environments.
// In Next.js production builds, route handlers and server actions are bundled into
// separate chunks. Without caching on globalThis, each chunk imports db and spins up
// an independent Pool, rapidly exhausting Supabase's pool.
globalForDb.pool = pool;

pool.on("error", (err) => {
    console.error("[db pool] Unexpected error on idle client:", err);
});

export const db = drizzle({ client: pool, schema: fullSchema });

export * from "./schema/users";
export * from "./schema/vendors";
export * from "./schema/menu-items";
export * from "./schema/menu-extras";
export * from "./schema/menu-item-sizes";
export * from "./schema/delivery";
export * from "./schema/riders";
export * from "./schema/orders";
export * from "./schema/cart";
export * from "./schema/vendor-finance";
export * from "./schema/rider-finance";
export * from "./schema/categories";
export * from "./schema/waitlist";
