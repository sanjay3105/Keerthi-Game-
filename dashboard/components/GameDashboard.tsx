"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RouteConfig, RouteStop, ScoreEntry, TripStatus } from "@/lib/types";
import { ZigzagRoad } from "./ZigzagRoad";

interface TripSummary {
  elapsedSeconds: number;
  fuelEfficiency: number;
  passengersPickedUp: number;
  stopsCompleted: number;
  baseAndStopScore: number;
  fuelBonus: number;
  timeBonus: number;
  totalScore: number;
  grade: "S" | "A" | "B" | "C";
  savedOk: boolean;
  saveMessage: string;
}

const SPEED_PRESETS = [1, 2, 3] as const;
const BASE_TRIP_DURATION_SEC = 26;

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const tenths = Math.floor((seconds * 10) % 10);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
}

function getGrade(score: number): "S" | "A" | "B" | "C" {
  if (score >= 1650) return "S";
  if (score >= 1350) return "A";
  if (score >= 1000) return "B";
  return "C";
}

function statusClass(status: TripStatus): string {
  switch (status) {
    case "In Transit":
      return "status-transit";
    case "At Stop":
      return "status-stop";
    case "Paused":
      return "status-paused";
    case "Completed":
      return "status-completed";
    default:
      return "status-idle";
  }
}

export const GameDashboard: React.FC = () => {
  const [route, setRoute] = useState<RouteConfig | null>(null);
  const [leaderboard, setLeaderboard] = useState<ScoreEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Simulation state
  const [status, setStatus] = useState<TripStatus>("Idle");
  const [progress, setProgress] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);
  const [currentSpeedKmh, setCurrentSpeedKmh] = useState(0);
  const [fuel, setFuel] = useState(100);
  const [passengers, setPassengers] = useState(0);
  const [score, setScore] = useState(0);
  const [activeStopId, setActiveStopId] = useState<string | null>(null);
  const [boardedStopIds, setBoardedStopIds] = useState<string[]>([]);
  const [selectedStopNote, setSelectedStopNote] = useState<string | null>(null);
  const [driverName, setDriverName] = useState("Cmdr. Keerthiga");
  const [summary, setSummary] = useState<TripSummary | null>(null);
  const [latestSavedId, setLatestSavedId] = useState<string | null>(null);

  // Mutable refs for crisp 60fps rAF loop without stale closures
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  const progressRef = useRef(0);
  const elapsedRef = useRef(0);
  const fuelRef = useRef(100);
  const passengersRef = useRef(0);
  const scoreRef = useRef(0);
  const speedMultRef = useRef(1);
  const triggeredStopsRef = useRef<Set<string>>(new Set());
  const boardedIdsRef = useRef<string[]>([]);

  useEffect(() => {
    speedMultRef.current = speedMultiplier;
  }, [speedMultiplier]);

  // Initial API load: GET /api/routes and GET /api/score
  useEffect(() => {
    let cancelled = false;

    async function loadInitialData() {
      try {
        setLoading(true);
        const [routeRes, scoreRes] = await Promise.all([
          fetch("/api/routes", { cache: "no-store" }),
          fetch("/api/score", { cache: "no-store" }),
        ]);

        if (!routeRes.ok) {
          throw new Error(`Route API failed (${routeRes.status})`);
        }
        const routeJson = (await routeRes.json()) as RouteConfig;

        let scoresJson: ScoreEntry[] = [];
        if (scoreRes.ok) {
          const parsed = (await scoreRes.json()) as { leaderboard?: ScoreEntry[] };
          scoresJson = parsed.leaderboard ?? [];
        }

        if (!cancelled) {
          setRoute(routeJson);
          setLeaderboard(scoresJson);
          const startStop = routeJson.stops.find((s) => s.type === "start");
          const initialPax = startStop?.waitingPassengers ?? 0;
          passengersRef.current = initialPax;
          setPassengers(initialPax);
          setLoadError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Failed to initialize dashboard."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadInitialData();
    return () => {
      cancelled = true;
    };
  }, []);

  const intermediateStops = useMemo(() => {
    if (!route) return [];
    return route.stops.filter((s) => s.type === "stop");
  }, [route]);

  const activeStop = useMemo(() => {
    if (!route || !activeStopId) return null;
    return route.stops.find((s) => s.id === activeStopId) ?? null;
  }, [route, activeStopId]);

  const endStop = useMemo(() => {
    if (!route) return null;
    return route.stops.find((s) => s.type === "end") ?? null;
  }, [route]);

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    lastTimeRef.current = null;
  }, []);

  const finishTrip = useCallback(async () => {
    if (!route) return;
    stopLoop();
    progressRef.current = 1;
    setProgress(1);
    setCurrentSpeedKmh(0);
    setStatus("Completed");

    const endStop = route.stops.find((s) => s.type === "end");
    const endBonus = endStop?.bonusPoints ?? 350;
    const fuelEfficiency = Math.max(0, Math.min(100, Math.round(fuelRef.current)));
    const fuelBonus = fuelEfficiency * 4;
    const timeBonus = Math.max(60, Math.round(620 - elapsedRef.current * 10));
    const totalScore = Math.round(
      scoreRef.current + endBonus + fuelBonus + timeBonus
    );
    const stopsCompleted = boardedIdsRef.current.length;
    const finalElapsed = Number(elapsedRef.current.toFixed(1));

    setScore(totalScore);
    scoreRef.current = totalScore;

    let savedOk = false;
    let saveMessage = "Saving score to leaderboard...";

    const initialSummary: TripSummary = {
      elapsedSeconds: finalElapsed,
      fuelEfficiency,
      passengersPickedUp: passengersRef.current,
      stopsCompleted,
      baseAndStopScore: scoreRef.current - fuelBonus - timeBonus,
      fuelBonus,
      timeBonus,
      totalScore,
      grade: getGrade(totalScore),
      savedOk: false,
      saveMessage,
    };
    setSummary(initialSummary);

    try {
      const res = await fetch("/api/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          driverName: driverName.trim() || "Cmdr. Dispatch",
          routeName: route.name,
          elapsedSeconds: finalElapsed,
          fuelEfficiency,
          passengersPickedUp: passengersRef.current,
          stopsCompleted,
          score: totalScore,
        }),
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = (await res.json()) as {
        saved: ScoreEntry;
        leaderboard: ScoreEntry[];
      };

      setLeaderboard(data.leaderboard);
      setLatestSavedId(data.saved.id);
      savedOk = true;
      saveMessage = "Trip record validated & saved to data/scores.json";
    } catch {
      savedOk = false;
      saveMessage = "Could not persist score to /api/score";
    }

    setSummary((prev) =>
      prev
        ? {
            ...prev,
            savedOk,
            saveMessage,
          }
        : null
    );
  }, [driverName, route, stopLoop]);

  // Animation loop tick
  const tick = useCallback(
    (timestamp: number) => {
      if (!route) return;

      if (lastTimeRef.current === null) {
        lastTimeRef.current = timestamp;
      }
      const dt = Math.min(0.08, (timestamp - lastTimeRef.current) / 1000);
      lastTimeRef.current = timestamp;

      const mult = speedMultRef.current;
      const deltaProgress = (dt / BASE_TRIP_DURATION_SEC) * mult;
      const nextProgress = Math.min(1, progressRef.current + deltaProgress);

      // Update elapsed timer and fuel consumption (higher throttle burns slightly more)
      elapsedRef.current += dt;
      const burnMultiplier = 0.85 + mult * 0.22;
      const fuelBurn =
        deltaProgress * 100 * route.busSpecs.baseFuelBurnPerUnit * burnMultiplier;
      fuelRef.current = Math.max(8, fuelRef.current - fuelBurn);

      // Check intermediate stops
      const hitStop = intermediateStops.find(
        (s) =>
          !triggeredStopsRef.current.has(s.id) &&
          nextProgress >= s.progress
      );

      if (hitStop) {
        triggeredStopsRef.current.add(hitStop.id);
        progressRef.current = hitStop.progress;
        setProgress(hitStop.progress);
        setElapsedSeconds(elapsedRef.current);
        setFuel(fuelRef.current);
        setCurrentSpeedKmh(0);
        setActiveStopId(hitStop.id);
        setStatus("At Stop");
        stopLoop();
        return;
      }

      // Check arrival at End
      if (nextProgress >= 1) {
        setElapsedSeconds(elapsedRef.current);
        setFuel(fuelRef.current);
        void finishTrip();
        return;
      }

      progressRef.current = nextProgress;
      setProgress(nextProgress);
      setElapsedSeconds(elapsedRef.current);
      setFuel(fuelRef.current);

      // Realistic speed telemetry in km/h
      const maxKmh = route.busSpecs.maxSpeedKmh;
      const targetKmh = (maxKmh * Math.min(3, mult)) / 3;
      const microWave = Math.sin(elapsedRef.current * 4.5) * 1.4;
      setCurrentSpeedKmh(Math.max(12, Math.round(targetKmh + microWave)));

      rafRef.current = requestAnimationFrame(tick);
    },
    [finishTrip, intermediateStops, route, stopLoop]
  );

  useEffect(() => {
    return () => stopLoop();
  }, [stopLoop]);

  const startOrResume = useCallback(() => {
    if (!route) return;
    if (status === "Completed") return;

    if (status === "At Stop") {
      // Depart without boarding if user presses resume directly
      setActiveStopId(null);
    }

    setSelectedStopNote(null);
    setStatus("In Transit");
    lastTimeRef.current = null;
    rafRef.current = requestAnimationFrame(tick);
  }, [route, status, tick]);

  const handlePause = useCallback(() => {
    if (status !== "In Transit") return;
    stopLoop();
    setCurrentSpeedKmh(0);
    setStatus("Paused");
  }, [status, stopLoop]);

  const handleReset = useCallback(() => {
    if (!route) return;
    stopLoop();
    progressRef.current = 0;
    elapsedRef.current = 0;
    fuelRef.current = 100;
    const startStop = route.stops.find((s) => s.type === "start");
    const initialPax = startStop?.waitingPassengers ?? 0;
    passengersRef.current = initialPax;
    scoreRef.current = 0;
    triggeredStopsRef.current = new Set();
    boardedIdsRef.current = [];

    setProgress(0);
    setElapsedSeconds(0);
    setCurrentSpeedKmh(0);
    setFuel(100);
    setPassengers(initialPax);
    setScore(0);
    setActiveStopId(null);
    setBoardedStopIds([]);
    setSelectedStopNote(null);
    setSummary(null);
    setStatus("Idle");
  }, [route, stopLoop]);

  const boardPassengersAtActiveStop = useCallback(() => {
    if (!route || !activeStop) return;

    const capacity = route.busSpecs.capacity;
    const availableSeats = Math.max(0, capacity - passengersRef.current);
    const boardedCount = Math.min(activeStop.waitingPassengers, availableSeats);

    passengersRef.current += boardedCount;
    const earned = activeStop.bonusPoints + boardedCount * 15;
    scoreRef.current += earned;

    const nextBoarded = [...boardedIdsRef.current, activeStop.id];
    boardedIdsRef.current = nextBoarded;

    setPassengers(passengersRef.current);
    setScore(scoreRef.current);
    setBoardedStopIds(nextBoarded);
    setSelectedStopNote(
      `Boarded +${boardedCount} passengers at ${activeStop.label} (+${earned} pts)`
    );
    setActiveStopId(null);
    setStatus("In Transit");
    lastTimeRef.current = null;
    rafRef.current = requestAnimationFrame(tick);
  }, [activeStop, route, tick]);

  const handleStopClick = useCallback(
    (stop: RouteStop) => {
      if (status === "At Stop" && activeStopId === stop.id) {
        boardPassengersAtActiveStop();
        return;
      }

      if (stop.type === "start") {
        setSelectedStopNote(`${stop.label}: ${stop.description}`);
      } else if (stop.type === "end") {
        setSelectedStopNote(`${stop.label}: ${stop.description} (+${stop.bonusPoints} arrival bonus)`);
      } else {
        const alreadyBoarded = boardedStopIds.includes(stop.id);
        setSelectedStopNote(
          alreadyBoarded
            ? `${stop.label}: All passengers onboard`
            : `${stop.label}: ${stop.waitingPassengers} passengers waiting (+${stop.bonusPoints} pts)`
        );
      }
    },
    [activeStopId, boardedStopIds, boardPassengersAtActiveStop, status]
  );

  if (loading) {
    return (
      <main className="loading-shell">
        <div className="glass-panel loading-card">
          <div className="live-chip">INITIALIZING TELEMETRY</div>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
            Loading route geometry from <code>/api/routes</code>...
          </p>
        </div>
      </main>
    );
  }

  if (loadError || !route) {
    return (
      <main className="loading-shell">
        <div className="glass-panel loading-card">
          <div className="live-chip" style={{ color: "var(--coral-alert)", borderColor: "var(--coral-alert)" }}>
            DISPATCH ERROR
          </div>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>
            {loadError ?? "Route configuration missing."}
          </p>
        </div>
      </main>
    );
  }

  const fuelRounded = Math.round(fuel);
  const fuelBarClass =
    fuelRounded > 55
      ? "fill-fuel-high"
      : fuelRounded > 25
      ? "fill-fuel-mid"
      : "fill-fuel-low";

  const speedPct = Math.min(
    100,
    Math.round((currentSpeedKmh / route.busSpecs.maxSpeedKmh) * 100)
  );

  return (
    <div className="dashboard-shell">
      {/* ==================== TOP HUD BAR ==================== */}
      <header className="glass-panel hud-bar">
        <div className="hud-brand">
          <div className="hud-logo" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 6v6" />
              <path d="M15 6v6" />
              <path d="M2 12h19.6" />
              <path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3" />
              <circle cx="7" cy="18" r="2" />
              <path d="M9 18h5" />
              <circle cx="16" cy="18" r="2" />
            </svg>
          </div>
          <div className="hud-title-wrap">
            <h1>{route.name}</h1>
            <div className="hud-subtitle">
              <span className="corridor-tag">{route.corridorCode}</span>
              <span>{route.busSpecs.model}</span>
            </div>
          </div>
        </div>

        {/* Status */}
        <div className="hud-metric">
          <div className="hud-metric-label">
            <span>Trip Status</span>
            <span>{route.busSpecs.fleetId}</span>
          </div>
          <div className={`status-pill ${statusClass(status)}`}>
            <span className="status-dot" />
            <span>{status}</span>
          </div>
        </div>

        {/* Elapsed Timer */}
        <div className="hud-metric">
          <div className="hud-metric-label">
            <span>Elapsed Time</span>
            <span>{Math.round(progress * 100)}%</span>
          </div>
          <div className="hud-metric-value">
            <span>{formatTimer(elapsedSeconds)}</span>
            <span className="hud-metric-unit">s</span>
          </div>
        </div>

        {/* Current Speed */}
        <div className="hud-metric">
          <div className="hud-metric-label">
            <span>Speed</span>
            <span>{speedMultiplier.toFixed(1)}x</span>
          </div>
          <div className="hud-metric-value">
            <span>{currentSpeedKmh}</span>
            <span className="hud-metric-unit">km/h</span>
          </div>
          <div className="hud-bar-track">
            <div className="hud-bar-fill fill-speed" style={{ width: `${speedPct}%` }} />
          </div>
        </div>

        {/* Fuel Gauge */}
        <div className="hud-metric">
          <div className="hud-metric-label">
            <span>Fuel Cell</span>
            <span>{fuelRounded <= 25 ? "LOW" : "OPT"}</span>
          </div>
          <div className="hud-metric-value">
            <span>{fuelRounded}</span>
            <span className="hud-metric-unit">%</span>
          </div>
          <div className="hud-bar-track">
            <div className={`hud-bar-fill ${fuelBarClass}`} style={{ width: `${fuelRounded}%` }} />
          </div>
        </div>

        {/* Passengers & Score */}
        <div className="hud-metric">
          <div className="hud-metric-label">
            <span>Passengers</span>
            <span className="hud-score-accent">{score} PTS</span>
          </div>
          <div className="hud-metric-value">
            <span>{passengers}</span>
            <span className="hud-metric-unit">/ {route.busSpecs.capacity}</span>
          </div>
        </div>
      </header>

      {/* ==================== MAIN WORKSPACE ==================== */}
      <div className="workspace-grid">
        {/* Left/Center Map Stage & Controls */}
        <section className="glass-panel stage-panel">
          <div className="stage-header">
            <div className="stage-header-left">
              <span className="live-chip">● LIVE VECTOR TRACKING</span>
              <span className="stage-route-meta">
                {selectedStopNote ??
                  (endStop
                    ? `${endStop.label}: ${endStop.description} (+${endStop.bonusPoints} arrival bonus)`
                    : "Navigate the switchbacks from Starting to End and board passengers at each stop.")}
              </span>
            </div>
            <span className="stage-progress-badge">
              {(progress * route.distanceKm).toFixed(1)} / {route.distanceKm.toFixed(1)} km
            </span>
          </div>

          <div className="road-canvas-wrap">
            <ZigzagRoad
              route={route}
              progress={progress}
              status={status}
              activeStopId={activeStopId}
              boardedStopIds={boardedStopIds}
              onStopClick={handleStopClick}
            />

            {/* Contextual Boarding Prompt at Intermediate Stop */}
            {status === "At Stop" && activeStop && (
              <div className="stop-action-banner" role="alert">
                <div className="stop-banner-info">
                  <span className="stop-banner-title">
                    Arrived at {activeStop.label}
                  </span>
                  <span className="stop-banner-sub">
                    {activeStop.waitingPassengers} passengers ready to board (+
                    {activeStop.bonusPoints + activeStop.waitingPassengers * 15} pts)
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-amber"
                  onClick={boardPassengersAtActiveStop}
                >
                  Board Passengers
                </button>
              </div>
            )}
          </div>

          {/* Interactive Controls Deck */}
          <div className="control-deck">
            <div className="control-buttons">
              {status === "Idle" && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={startOrResume}
                >
                  Start Journey
                </button>
              )}

              {status === "In Transit" && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handlePause}
                >
                  Pause
                </button>
              )}

              {status === "Paused" && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={startOrResume}
                >
                  Resume Journey
                </button>
              )}

              {status === "At Stop" && activeStop && (
                <>
                  <button
                    type="button"
                    className="btn btn-amber"
                    onClick={boardPassengersAtActiveStop}
                  >
                    Board Passengers (+{activeStop.waitingPassengers})
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={startOrResume}
                  >
                    Skip Stop
                  </button>
                </>
              )}

              {status === "Completed" && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleReset}
                >
                  Play Again
                </button>
              )}

              <button
                type="button"
                className="btn btn-ghost"
                onClick={handleReset}
                disabled={status === "Idle" && progress === 0}
              >
                Reset
              </button>
            </div>

            <div className="speed-controls">
              <span className="speed-label">Throttle</span>
              <div className="speed-pills" role="group" aria-label="Speed multiplier">
                {SPEED_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`speed-pill ${
                      Math.abs(speedMultiplier - preset) < 0.05 ? "active" : ""
                    }`}
                    onClick={() => setSpeedMultiplier(preset)}
                  >
                    {preset}x
                  </button>
                ))}
              </div>
              <div className="throttle-wrap">
                <input
                  type="range"
                  min={0.5}
                  max={3}
                  step={0.1}
                  value={speedMultiplier}
                  onChange={(e) => setSpeedMultiplier(Number(e.target.value))}
                  className="throttle-slider"
                  aria-label="Fine throttle speed slider"
                />
              </div>
            </div>
          </div>
        </section>

        {/* ==================== RIGHT SIDE PANEL ==================== */}
        <aside className="side-panel">
          {/* Route Timeline Card */}
          <div className="glass-panel side-card">
            <div className="section-heading">
              <h2>Route Timeline</h2>
              <span className="section-badge">
                {boardedStopIds.length} / {intermediateStops.length} STOPS
              </span>
            </div>

            <div className="driver-input-row">
              <label htmlFor="driver-callsign">Pilot</label>
              <input
                id="driver-callsign"
                type="text"
                maxLength={32}
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                className="driver-input"
                placeholder="Enter callsign..."
              />
            </div>

            <div className="timeline-list">
              {route.stops.map((stop) => {
                const isActive = activeStopId === stop.id;
                const isBoarded = boardedStopIds.includes(stop.id);
                const isVisited =
                  progress >= stop.progress - 0.002 || isBoarded;

                return (
                  <div
                    key={stop.id}
                    className={`timeline-item ${isVisited ? "visited" : ""} ${
                      isActive ? "active" : ""
                    } ${stop.type === "start" ? "start-node" : ""} ${
                      stop.type === "end" ? "end-node" : ""
                    }`}
                    onClick={() => handleStopClick(stop)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleStopClick(stop);
                      }
                    }}
                  >
                    <div className="timeline-rail">
                      <span className="timeline-node" />
                      <span className="timeline-connector" />
                    </div>
                    <div className="timeline-body">
                      <div className="timeline-top">
                        <span className="timeline-name">{stop.label}</span>
                        <span className="timeline-code">{stop.code}</span>
                      </div>
                      <div className="timeline-sub">
                        <span>{stop.description}</span>
                        {stop.type === "stop" && (
                          <span className={`stop-pax-chip ${isBoarded ? "done" : ""}`}>
                            {isBoarded ? "DONE" : `+${stop.waitingPassengers} PAX`}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Leaderboard Card */}
          <div className="glass-panel side-card">
            <div className="section-heading">
              <h2>Dispatch Leaderboard</h2>
              <span className="section-badge gold">TOP TRIPS</span>
            </div>

            <div className="leaderboard-list">
              {leaderboard.length === 0 ? (
                <p style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                  Complete a trip to record your first score.
                </p>
              ) : (
                leaderboard.slice(0, 6).map((entry, idx) => (
                  <div
                    key={entry.id}
                    className={`leaderboard-row ${
                      idx === 0 ? "rank-top-1" : ""
                    } ${entry.id === latestSavedId ? "highlight" : ""}`}
                  >
                    <span className={`lb-rank ${idx === 0 ? "top-1" : ""}`}>
                      {idx + 1}
                    </span>
                    <div>
                      <div className="lb-driver">{entry.driverName}</div>
                      <div className="lb-meta">
                        {entry.elapsedSeconds}s • {entry.fuelEfficiency}% fuel •{" "}
                        {entry.passengersPickedUp} pax
                      </div>
                    </div>
                    <span className="lb-score">{entry.score}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* ==================== TRIP SUMMARY MODAL ==================== */}
      {summary && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Trip Summary">
          <div className="summary-modal">
            <div className="modal-header">
              <div>
                <span className="modal-badge">Destination Reached • End</span>
                <h2 className="modal-title" style={{ marginTop: "8px" }}>
                  Trip Completed
                </h2>
                <p className="modal-subtitle">
                  {route.name} • Pilot {driverName || "Cmdr. Dispatch"}
                </p>
              </div>
              <div className="grade-ring" title="Performance Grade">
                {summary.grade}
              </div>
            </div>

            <div className="summary-stats-grid">
              <div className="summary-stat">
                <div className="summary-stat-label">Elapsed Time</div>
                <div className="summary-stat-value">{summary.elapsedSeconds}s</div>
              </div>
              <div className="summary-stat">
                <div className="summary-stat-label">Fuel Efficiency</div>
                <div className="summary-stat-value">{summary.fuelEfficiency}%</div>
              </div>
              <div className="summary-stat">
                <div className="summary-stat-label">Passengers</div>
                <div className="summary-stat-value">
                  {summary.passengersPickedUp} / {route.busSpecs.capacity}
                </div>
              </div>
              <div className="summary-stat">
                <div className="summary-stat-label">Stops Boarded</div>
                <div className="summary-stat-value">
                  {summary.stopsCompleted} / {intermediateStops.length}
                </div>
              </div>
            </div>

            <div className="summary-score-banner">
              <div>
                <div className="summary-stat-label">Final Dispatch Score</div>
                <div style={{ fontSize: "0.74rem", color: "var(--text-secondary)", marginTop: "2px" }}>
                  Includes +{summary.fuelBonus} fuel & +{summary.timeBonus} time bonus
                </div>
              </div>
              <div className="summary-score-total">{summary.totalScore}</div>
            </div>

            <div className={`save-status-line ${summary.savedOk ? "" : "error"}`}>
              <span>{summary.savedOk ? "✓" : "•"}</span>
              <span>{summary.saveMessage}</span>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setSummary(null)}
              >
                Inspect Map
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleReset}
              >
                Play Again
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
