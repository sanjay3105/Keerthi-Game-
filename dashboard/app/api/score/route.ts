import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import type { ScoreEntry } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SCORES_PATH = path.join(process.cwd(), "data", "scores.json");

async function readScores(): Promise<ScoreEntry[]> {
  try {
    const raw = await fs.readFile(SCORES_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ScoreEntry[]) : [];
  } catch {
    return [];
  }
}

function sortLeaderboard(entries: ScoreEntry[]): ScoreEntry[] {
  return [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.elapsedSeconds - b.elapsedSeconds;
  });
}

export async function GET() {
  try {
    const scores = sortLeaderboard(await readScores());
    return NextResponse.json({ leaderboard: scores }, { status: 200 });
  } catch (error) {
    console.error("Failed to load scores.json:", error);
    return NextResponse.json(
      { error: "Unable to load leaderboard scores." },
      { status: 500 }
    );
  }
}

interface ScorePayload {
  driverName?: unknown;
  routeName?: unknown;
  elapsedSeconds?: unknown;
  fuelEfficiency?: unknown;
  passengersPickedUp?: unknown;
  stopsCompleted?: unknown;
  score?: unknown;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as ScorePayload;

    const elapsedSeconds = Number(body.elapsedSeconds);
    const fuelEfficiency = Number(body.fuelEfficiency);
    const passengersPickedUp = Number(body.passengersPickedUp);
    const stopsCompleted =
      body.stopsCompleted !== undefined ? Number(body.stopsCompleted) : 0;
    const score = Number(body.score);

    if (
      !Number.isFinite(elapsedSeconds) ||
      elapsedSeconds <= 0 ||
      elapsedSeconds > 86400
    ) {
      return NextResponse.json(
        { error: "Invalid elapsedSeconds value." },
        { status: 400 }
      );
    }

    if (
      !Number.isFinite(fuelEfficiency) ||
      fuelEfficiency < 0 ||
      fuelEfficiency > 100
    ) {
      return NextResponse.json(
        { error: "Invalid fuelEfficiency value (must be 0-100)." },
        { status: 400 }
      );
    }

    if (
      !Number.isInteger(passengersPickedUp) ||
      passengersPickedUp < 0 ||
      passengersPickedUp > 500
    ) {
      return NextResponse.json(
        { error: "Invalid passengersPickedUp value." },
        { status: 400 }
      );
    }

    if (!Number.isInteger(stopsCompleted) || stopsCompleted < 0 || stopsCompleted > 50) {
      return NextResponse.json(
        { error: "Invalid stopsCompleted value." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(score) || score < 0 || score > 1000000) {
      return NextResponse.json(
        { error: "Invalid score value." },
        { status: 400 }
      );
    }

    const rawDriver =
      typeof body.driverName === "string" ? body.driverName.trim() : "";
    const driverName = rawDriver.slice(0, 32) || "Cmdr. Dispatch";

    const rawRoute =
      typeof body.routeName === "string" ? body.routeName.trim() : "";
    const routeName = rawRoute.slice(0, 48) || "Chennai (Tamil Nadu) → Bangalore";

    const newEntry: ScoreEntry = {
      id: `trip-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      driverName,
      routeName,
      elapsedSeconds: Number(elapsedSeconds.toFixed(1)),
      fuelEfficiency: Math.round(fuelEfficiency),
      passengersPickedUp,
      stopsCompleted,
      score: Math.round(score),
      createdAt: new Date().toISOString(),
    };

    const existing = await readScores();
    const updated = sortLeaderboard([newEntry, ...existing]).slice(0, 15);

    await fs.writeFile(SCORES_PATH, JSON.stringify(updated, null, 2), "utf-8");

    return NextResponse.json(
      { saved: newEntry, leaderboard: updated },
      { status: 201 }
    );
  } catch (error) {
    console.error("Failed to save score:", error);
    return NextResponse.json(
      { error: "Invalid request payload or storage failure." },
      { status: 400 }
    );
  }
}
