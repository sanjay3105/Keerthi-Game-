"use client";

import React, { useEffect, useRef, useState } from "react";
import type { RouteConfig, RouteStop, SceneryProp, TripStatus } from "@/lib/types";
import { BusSprite } from "./BusSprite";
import { StopPost } from "./StopPost";

interface ZigzagRoadProps {
  route: RouteConfig;
  progress: number;
  status: TripStatus;
  activeStopId: string | null;
  boardedStopIds: string[];
  onStopClick: (stop: RouteStop) => void;
}

interface ComputedPose {
  x: number;
  y: number;
  angle: number;
}

interface StopCoord {
  id: string;
  x: number;
  y: number;
}

const STARLIGHT_COLORS = ["#ff8fab", "#e0aaff", "#ffd166"] as const;

function renderSceneryItem(item: SceneryProp, index: number) {
  const scale = item.scale ?? 1;
  const color = STARLIGHT_COLORS[index % STARLIGHT_COLORS.length];
  const delay = `${((index % 6) * 0.65).toFixed(2)}s`;

  // Render floating petal/firefly orbs & 4-point starlight sparkles
  if (item.kind === "tree" || item.kind === "streetlight") {
    return (
      <g
        key={item.id}
        transform={`translate(${item.x}, ${item.y}) scale(${scale})`}
      >
        <g className="firefly-orb" style={{ animationDelay: delay }}>
          <circle cx="0" cy="0" r="16" fill={color} opacity="0.12" filter="url(#soft-blur)" />
          <circle cx="0" cy="0" r="6" fill={color} opacity="0.24" />
          <circle cx="0" cy="0" r="2.6" fill={color} opacity="0.92" />
          {/* Delicate floating companion petal/orb */}
          <ellipse
            cx="9"
            cy="-7"
            rx="2.6"
            ry="1.5"
            transform="rotate(-28 9 -7)"
            fill="#ff8fab"
            opacity="0.55"
          />
        </g>
      </g>
    );
  }

  // Starlight 4-point sparkles for towers and radar nodes
  return (
    <g
      key={item.id}
      transform={`translate(${item.x}, ${item.y}) scale(${scale})`}
    >
      <g className="starlight-sparkle" style={{ animationDelay: delay }}>
        <circle cx="0" cy="0" r="18" fill={color} opacity="0.1" filter="url(#soft-blur)" />
        <circle cx="0" cy="0" r="11" fill="none" stroke={color} strokeWidth="0.7" strokeDasharray="3 4" opacity="0.35" />
        <path
          d="M0 -9 L2.2 -2.2 L9 0 L2.2 2.2 L0 9 L-2.2 2.2 L-9 0 L-2.2 -2.2 Z"
          fill={color}
          opacity="0.92"
        />
        <circle cx="0" cy="0" r="2" fill="#fff5f8" />
      </g>
    </g>
  );
}

// Subtle extra ambient starlight dust scattered in empty sky regions
const AMBIENT_STARDUST = [
  { x: 92, y: 248, c: "#e0aaff", s: 0.75, d: "0.2s" },
  { x: 268, y: 196, c: "#ffd166", s: 0.65, d: "1.1s" },
  { x: 472, y: 60, c: "#ff8fab", s: 0.8, d: "1.8s" },
  { x: 695, y: 215, c: "#ffd166", s: 0.7, d: "0.7s" },
  { x: 948, y: 225, c: "#e0aaff", s: 0.85, d: "2.2s" },
  { x: 1125, y: 365, c: "#ff8fab", s: 0.72, d: "1.4s" },
  { x: 645, y: 468, c: "#e0aaff", s: 0.78, d: "2.6s" },
  { x: 245, y: 455, c: "#ffd166", s: 0.68, d: "0.9s" },
  { x: 495, y: 632, c: "#ff8fab", s: 0.75, d: "1.9s" },
  { x: 960, y: 625, c: "#e0aaff", s: 0.7, d: "0.4s" },
];

export const ZigzagRoad: React.FC<ZigzagRoadProps> = ({
  route,
  progress,
  status,
  activeStopId,
  boardedStopIds,
  onStopClick,
}) => {
  const pathRef = useRef<SVGPathElement | null>(null);
  const [totalLength, setTotalLength] = useState<number>(0);
  const [stopCoords, setStopCoords] = useState<Record<string, StopCoord>>({});
  const [busPose, setBusPose] = useState<ComputedPose>(() => ({
    x: route.stops[0]?.fallbackX ?? 115,
    y: route.stops[0]?.fallbackY ?? 118,
    angle: 0,
  }));

  useEffect(() => {
    const pathEl = pathRef.current;
    if (!pathEl) return;

    const length = pathEl.getTotalLength();
    setTotalLength(length);

    const coords: Record<string, StopCoord> = {};
    for (const stop of route.stops) {
      const dist = Math.max(0, Math.min(1, stop.progress)) * length;
      const pt = pathEl.getPointAtLength(dist);
      coords[stop.id] = { id: stop.id, x: pt.x, y: pt.y };
    }
    setStopCoords(coords);
  }, [route]);

  useEffect(() => {
    const pathEl = pathRef.current;
    if (!pathEl) return;

    const len = totalLength || pathEl.getTotalLength();
    if (len <= 0) return;

    const clamped = Math.max(0, Math.min(1, progress));
    const currentDist = clamped * len;
    const lookDelta = 2.5;

    const pt = pathEl.getPointAtLength(currentDist);
    const ptBehind = pathEl.getPointAtLength(Math.max(0, currentDist - lookDelta));
    const ptAhead = pathEl.getPointAtLength(Math.min(len, currentDist + lookDelta));

    const angleRad = Math.atan2(ptAhead.y - ptBehind.y, ptAhead.x - ptBehind.x);
    const angleDeg = (angleRad * 180) / Math.PI;

    setBusPose({
      x: pt.x,
      y: pt.y,
      angle: angleDeg,
    });
  }, [progress, totalLength]);

  const traveledDash = totalLength > 0 ? totalLength * Math.max(0, Math.min(1, progress)) : 0;

  return (
    <svg
      className="zigzag-svg"
      viewBox={route.viewBox}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={`Zigzag transit route map for ${route.name}`}
    >
      <defs>
        {/* Subtle Dreamy Plum Grid Pattern */}
        <pattern id="cmd-grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path
            d="M 40 0 L 0 0 0 40"
            fill="none"
            stroke="rgba(224, 170, 255, 0.06)"
            strokeWidth="1"
          />
          <circle cx="40" cy="40" r="1" fill="rgba(255, 143, 171, 0.16)" />
        </pattern>

        {/* Checkered Champagne Gold Pattern for End Archway */}
        <pattern id="checkered-finish" width="10" height="7" patternUnits="userSpaceOnUse">
          <rect width="5" height="3.5" fill="#ffd166" />
          <rect x="5" width="5" height="3.5" fill="#2a1638" />
          <rect y="3.5" width="5" height="3.5" fill="#2a1638" />
          <rect x="5" y="3.5" width="5" height="3.5" fill="#ffd166" />
        </pattern>

        {/* Deep Velvet Asphalt (#1D1326) */}
        <linearGradient id="road-asphalt" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#22152d" />
          <stop offset="50%" stopColor="#1d1326" />
          <stop offset="100%" stopColor="#231630" />
        </linearGradient>

        {/* Smooth Road Border: Sakura Pink -> Lavender -> Champagne Gold */}
        <linearGradient id="road-edge-glow" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ff6b9d" stopOpacity="0.88" />
          <stop offset="50%" stopColor="#c084fc" stopOpacity="0.88" />
          <stop offset="100%" stopColor="#ffd166" stopOpacity="0.92" />
        </linearGradient>

        {/* Traveled Route Progress Ribbon */}
        <linearGradient id="traveled-ribbon" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ff6b9d" />
          <stop offset="52%" stopColor="#c084fc" />
          <stop offset="100%" stopColor="#ffd166" />
        </linearGradient>

        {/* Pearl Cream Bus Shell Gradient (#FFF0F5) */}
        <linearGradient id="bus-shell-grad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffe4ef" />
          <stop offset="55%" stopColor="#fff0f5" />
          <stop offset="100%" stopColor="#fff8fb" />
        </linearGradient>

        {/* Lavender Tinted Windshield Gradient (#C084FC) */}
        <linearGradient id="windshield-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#e0aaff" stopOpacity="0.92" />
          <stop offset="50%" stopColor="#c084fc" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#581c87" stopOpacity="0.95" />
        </linearGradient>

        {/* Warm Golden Headlight Beam Gradient (#FFD166) */}
        <linearGradient id="headlight-beam" x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" stopColor="#ffd166" stopOpacity="0.62" />
          <stop offset="50%" stopColor="#fde68a" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
        </linearGradient>

        {/* Soft Blur Filter */}
        <filter id="soft-blur" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3.5" />
        </filter>

        {/* Soft Velvet Road Outer Glow */}
        <filter id="neon-road-glow" x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur stdDeviation="6.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Command Grid Background */}
      <rect width="1200" height="680" fill="url(#cmd-grid)" />

      {/* Subtle Topographic Contour Curves */}
      <g opacity="0.24" fill="none" stroke="#5b2c6f" strokeWidth="1.2">
        <ellipse cx="600" cy="340" rx="490" ry="265" strokeDasharray="8 10" />
        <ellipse cx="600" cy="340" rx="340" ry="180" strokeDasharray="4 8" />
      </g>

      {/* HUD Map Corner Coordinates */}
      <g fontFamily="monospace" fontSize="10" fill="rgba(201, 182, 214, 0.55)">
        <text x="22" y="26">GRID // 13.0827° N, 80.2707° E → 12.9716° N, 77.5946° E</text>
        <text x="1178" y="26" textAnchor="end">CORRIDOR {route.corridorCode}</text>
        <text x="22" y="662">PATH LOCK: SVG-TANGENT</text>
        <text x="1178" y="662" textAnchor="end">DIST: {route.distanceKm.toFixed(1)} KM</text>
      </g>

      {/* Ambient Starlight Stardust */}
      <g aria-hidden="true">
        {AMBIENT_STARDUST.map((star, idx) => (
          <g
            key={`dust-${idx}`}
            transform={`translate(${star.x}, ${star.y}) scale(${star.s})`}
          >
            <g className="starlight-sparkle" style={{ animationDelay: star.d }}>
              <path
                d="M0 -6 L1.4 -1.4 L6 0 L1.4 1.4 L0 6 L-1.4 1.4 L-6 0 L-1.4 -1.4 Z"
                fill={star.c}
                opacity="0.72"
              />
            </g>
          </g>
        ))}
      </g>

      {/* Scenery Starlight Sparkles & Floating Petal/Firefly Orbs */}
      <g aria-hidden="true">
        {route.scenery.map((item, idx) => renderSceneryItem(item, idx))}
      </g>

      {/* ==================== ZIGZAG ROAD LAYERS ==================== */}
      {/* 1. Ambient Rose-Lavender-Gold Road Aura */}
      <path
        d={route.svgPath}
        fill="none"
        stroke="url(#road-edge-glow)"
        strokeWidth="62"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.24"
        filter="url(#neon-road-glow)"
      />

      {/* 2. Gradient Border Curb (Sakura Pink -> Lavender -> Champagne Gold) */}
      <path
        d={route.svgPath}
        fill="none"
        stroke="url(#road-edge-glow)"
        strokeWidth="50"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.82"
      />

      {/* 3. Deep Velvet Asphalt Surface (#1D1326) */}
      <path
        ref={pathRef}
        d={route.svgPath}
        fill="none"
        stroke="url(#road-asphalt)"
        strokeWidth="43"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* 4. Inner Velvet Lane Shoulder */}
      <path
        d={route.svgPath}
        fill="none"
        stroke="rgba(224, 170, 255, 0.2)"
        strokeWidth="36"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={route.svgPath}
        fill="none"
        stroke="#1d1326"
        strokeWidth="33"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* 5. Illuminated Traveled Progress Trail */}
      {totalLength > 0 && traveledDash > 0 && (
        <path
          d={route.svgPath}
          fill="none"
          stroke="url(#traveled-ribbon)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={`${traveledDash} ${totalLength}`}
          opacity="0.58"
        />
      )}

      {/* 6. Warm Champagne Gold Animated Dashed Centerline (#FFD166) */}
      <path
        d={route.svgPath}
        fill="none"
        stroke="#ffd166"
        strokeWidth="2.8"
        strokeLinecap="round"
        className={`road-center-dashes ${status !== "In Transit" ? "paused" : ""}`}
        opacity="0.92"
      />

      {/* ==================== STOP POSTS ==================== */}
      {route.stops.map((stop) => {
        const coord = stopCoords[stop.id];
        const sx = coord?.x ?? stop.fallbackX;
        const sy = coord?.y ?? stop.fallbackY;
        const isBoarded = boardedStopIds.includes(stop.id);
        const isActive = activeStopId === stop.id;
        const isVisited = progress >= stop.progress - 0.002 || isBoarded;

        return (
          <StopPost
            key={stop.id}
            stop={stop}
            x={sx}
            y={sy}
            isVisited={isVisited}
            isActive={isActive}
            isBoarded={isBoarded}
            onStopClick={onStopClick}
          />
        );
      })}

      {/* ==================== SVG BUS SPRITE ==================== */}
      <BusSprite
        x={busPose.x}
        y={busPose.y}
        angle={busPose.angle}
        status={status}
        fleetId={route.busSpecs.fleetId}
      />
    </svg>
  );
};
