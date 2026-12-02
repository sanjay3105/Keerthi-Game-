import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import type { RouteConfig } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const filePath = path.join(process.cwd(), "data", "routes.json");
    const raw = await fs.readFile(filePath, "utf-8");
    const routeData = JSON.parse(raw) as RouteConfig;

    return NextResponse.json(routeData, { status: 200 });
  } catch (error) {
    console.error("Failed to read routes.json:", error);
    return NextResponse.json(
      { error: "Unable to load route configuration." },
      { status: 500 }
    );
  }
}
