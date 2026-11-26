import { NextResponse } from "next/server";

import { db } from "@/db";
import { deliveryConfigs, serviceZones } from "@/db";
import { requireAdmin } from "@/lib/session";
import { clampInt } from "@/lib/validation";

const SERVICE_FEE_MAX = 10000;
const BASE_FEE_MAX = 10000;
const MIN_FEE_MAX = 10000;

/**
 * Check if the request is from an authorized admin.
 * Supports: Better Auth admin session, x-admin-key header ("admin2026"),
 * adminKey query param, or chow45_admin_auth cookie.
 */
async function checkAdminAuth(request: Request): Promise<boolean> {
  const adminKey = request.headers.get("x-admin-key") || request.headers.get("x-admin-secret");
  const cookieHeader = request.headers.get("cookie") || "";
  const hasAdminCookie = cookieHeader.includes("chow45_admin_auth=true");

  let queryAdminKey: string | null = null;
  try {
    const url = new URL(request.url);
    queryAdminKey = url.searchParams.get("adminKey");
  } catch {}

  if (adminKey === "admin2026" || queryAdminKey === "admin2026" || hasAdminCookie) {
    return true;
  }

  const sessionCheck = await requireAdmin(request);
  return sessionCheck.ok;
}

/**
 * The platform's fee rules.
 *
 *   GET /api/delivery-config   -> the stored config (readable by client and admin)
 *   PUT /api/delivery-config   -> admin replaces or updates the fee config
 *
 * Config governs delivery pricing and service fee platform-wide.
 * When updated, it updates delivery_configs and all service_zones rules.
 */
export async function GET() {
  const [config] = await db.select().from(deliveryConfigs).limit(1);

  if (!config) {
    return NextResponse.json({
      config: {
        baseFee: 200,
        serviceFee: 200,
        ratePerMeter: 0.4,
        ratePerKm: 400,
        minDeliveryFee: 200,
      },
    });
  }

  const ratePerMeter = Number(config.ratePerMeter) || 0.4;
  const ratePerKm = Math.round(ratePerMeter * 1000);

  return NextResponse.json({
    config: {
      baseFee: config.baseFee,
      serviceFee: config.serviceFee,
      ratePerMeter,
      ratePerKm,
      minDeliveryFee: config.minDeliveryFee,
      updatedAt: config.updatedAt,
    },
  });
}

export async function PUT(request: Request) {
  const isAuthorized = await checkAdminAuth(request);
  if (!isAuthorized) {
    return NextResponse.json({ error: "Unauthorized. Admin privileges required." }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  // Derive rate per meter from either ratePerKm or ratePerMeter:
  // e.g., 400 NGN/km -> 0.40 NGN/meter; or 0.40 NGN/meter -> 400 NGN/km.
  let ratePerMeter = 0.4;
  if (body.ratePerKm !== undefined && body.ratePerKm !== null && body.ratePerKm !== "") {
    const rawKm = Number(body.ratePerKm);
    if (Number.isFinite(rawKm) && rawKm > 0) {
      ratePerMeter = Number((rawKm / 1000).toFixed(6));
    }
  } else if (body.ratePerMeter !== undefined && body.ratePerMeter !== null && body.ratePerMeter !== "") {
    const rawMeter = Number(body.ratePerMeter);
    if (Number.isFinite(rawMeter) && rawMeter > 0) {
      ratePerMeter = Number(rawMeter.toFixed(6));
    }
  }

  // Sane bounds: ₦10 to ₦10,000 per km (0.01 to 10.0 per meter)
  ratePerMeter = Math.min(10, Math.max(0.01, ratePerMeter));
  const ratePerKm = Math.round(ratePerMeter * 1000);

  const baseFee = clampInt(body.baseFee, 0, BASE_FEE_MAX, 200);
  const serviceFee = clampInt(body.serviceFee, 0, SERVICE_FEE_MAX, 200);
  const minDeliveryFee = clampInt(body.minDeliveryFee, 0, MIN_FEE_MAX, 200);

  const configData = {
    baseFee,
    serviceFee,
    ratePerMeter,
    minDeliveryFee,
    updatedAt: new Date(),
  };

  try {
    const [updated] = await db
      .insert(deliveryConfigs)
      .values({ id: 1, ...configData })
      .onConflictDoUpdate({
        target: deliveryConfigs.id,
        set: { ...configData },
      })
      .returning();

    // Reconcile all campus service zones with the updated rates
    try {
      await db.update(serviceZones).set({
        deliveryRules: {
          baseFee: updated.baseFee,
          serviceFee: updated.serviceFee,
          ratePerMeter: updated.ratePerMeter,
        },
        updatedAt: new Date(),
      });
    } catch (zoneErr) {
      console.warn("[delivery-config] Warning updating service zones deliveryRules:", zoneErr);
    }

    return NextResponse.json({
      success: true,
      message: "Delivery and service fee configuration updated successfully!",
      config: {
        baseFee: updated.baseFee,
        serviceFee: updated.serviceFee,
        ratePerMeter: updated.ratePerMeter,
        ratePerKm,
        minDeliveryFee: updated.minDeliveryFee,
        updatedAt: updated.updatedAt,
      },
    });
  } catch (e: any) {
    console.error("[delivery-config] Error saving config:", e);
    return NextResponse.json({ error: e?.message || "Server error updating delivery config." }, { status: 500 });
  }
}
