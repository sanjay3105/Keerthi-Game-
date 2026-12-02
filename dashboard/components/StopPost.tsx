"use client";

import React from "react";
import type { RouteStop } from "@/lib/types";

interface StopPostProps {
  stop: RouteStop;
  x: number;
  y: number;
  isVisited: boolean;
  isActive: boolean;
  isBoarded: boolean;
  onStopClick: (stop: RouteStop) => void;
}

export const StopPost: React.FC<StopPostProps> = ({
  stop,
  x,
  y,
  isActive,
  isBoarded,
  onStopClick,
}) => {
  if (stop.type === "start") {
    return (
      <g
        transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}
        onClick={() => onStopClick(stop)}
        style={{ cursor: "pointer" }}
        aria-label="Starting Station"
      >
        {/* Sakura Rose Ground Beacon Pad */}
        <circle
          r="23"
          fill="rgba(255, 107, 157, 0.16)"
          stroke="#ff6b9d"
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
        <circle r="11" fill="#3a122a" stroke="#ff8fab" strokeWidth="2" />
        <circle r="4.8" fill="#ff6b9d" className="beacon-pulse" />

        {/* Stylized Roadside Pillar & Sakura Beacon */}
        <line
          x1="-18"
          y1="-8"
          x2="-18"
          y2="-62"
          stroke="#59335c"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <line
          x1="-18"
          y1="-8"
          x2="-18"
          y2="-62"
          stroke="#ff8fab"
          strokeWidth="1.3"
          opacity="0.7"
        />
        <circle cx="-18" cy="-65" r="5.2" fill="#ff6b9d" className="beacon-pulse" />

        {/* Frosted Berry Signboard */}
        <g transform="translate(-8, -74)">
          <rect
            x="0"
            y="0"
            width="160"
            height="38"
            rx="9"
            fill="rgba(32, 18, 44, 0.92)"
            stroke="#ff8fab"
            strokeWidth="1.6"
          />
          <rect x="6" y="7" width="8" height="24" rx="4" fill="#ff6b9d" />
          <text
            x="22"
            y="16"
            fontSize="12"
            fontWeight="800"
            fill="#fff5f8"
            letterSpacing="0.5"
          >
            {stop.label}
          </text>
          <text
            x="22"
            y="30"
            fontSize="8.2"
            fontFamily="monospace"
            fill="#ff8fab"
          >
            {stop.code} • {stop.description}
          </text>
        </g>
      </g>
    );
  }

  if (stop.type === "end") {
    return (
      <g
        transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}
        onClick={() => onStopClick(stop)}
        style={{ cursor: "pointer" }}
        aria-label="End Destination Archway"
      >
        {/* Champagne Gold Finish Pad */}
        <circle
          r="24"
          fill="rgba(255, 209, 102, 0.16)"
          stroke="#ffd166"
          strokeWidth="1.6"
          strokeDasharray="5 3"
        />
        <circle r="11" fill="#3a280a" stroke="#fde68a" strokeWidth="2" />
        <circle r="4.8" fill="#ffd166" className="beacon-pulse" />

        {/* Stylized Finish Archway Pillars */}
        <line
          x1="-26"
          y1="-16"
          x2="-26"
          y2="-68"
          stroke="#755a44"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <line
          x1="26"
          y1="16"
          x2="26"
          y2="-68"
          stroke="#755a44"
          strokeWidth="4.5"
          strokeLinecap="round"
        />

        {/* Archway Header Banner */}
        <g transform="translate(-82, -94)">
          <rect
            x="0"
            y="0"
            width="164"
            height="40"
            rx="10"
            fill="rgba(32, 18, 44, 0.94)"
            stroke="#ffd166"
            strokeWidth="1.8"
          />
          {/* Checkered Champagne Gold Finish Strip */}
          <rect
            x="6"
            y="5"
            width="152"
            height="7"
            rx="3"
            fill="url(#checkered-finish)"
          />
          <text
            x="82"
            y="25"
            textAnchor="middle"
            fontSize="12.5"
            fontWeight="800"
            fill="#fff5f8"
            letterSpacing="0.8"
          >
            {stop.label}
          </text>
          <text
            x="82"
            y="35"
            textAnchor="middle"
            fontSize="7.8"
            fontFamily="monospace"
            fill="#ffd166"
          >
            {stop.code} • {stop.description}
          </text>
        </g>

        {/* Gold Finish Beacons */}
        <circle cx="-26" cy="-70" r="4.2" fill="#ffd166" className="beacon-pulse" />
        <circle cx="26" cy="-70" r="4.2" fill="#ffd166" className="beacon-pulse" />

        {/* Subtle Sparkle Accents */}
        <g className="starlight-sparkle" transform="translate(-90, -76)">
          <path d="M0 -6 L1.5 -1.5 L6 0 L1.5 1.5 L0 6 L-1.5 1.5 L-6 0 L-1.5 -1.5 Z" fill="#fde68a" />
        </g>
        <g className="starlight-sparkle" transform="translate(90, -74)" style={{ animationDelay: "1.2s" }}>
          <path d="M0 -5.5 L1.3 -1.3 L5.5 0 L1.3 1.3 L0 5.5 L-1.3 1.3 L-5.5 0 L-1.3 -1.3 Z" fill="#ffd166" />
        </g>
      </g>
    );
  }

  // Intermediate Clickable Bus Stop — Dreamy Lavender & Frosted Plum Glass
  const borderColor = isBoarded
    ? "#ff8fab"
    : isActive
    ? "#ffd166"
    : "#e0aaff";

  const nodeColor = isBoarded
    ? "#ff6b9d"
    : isActive
    ? "#ffd166"
    : "#c084fc";

  const labelAbove = y > 240;
  const cardOffsetY = labelAbove ? -72 : 24;

  return (
    <g
      transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}
      onClick={() => onStopClick(stop)}
      style={{ cursor: "pointer" }}
      aria-label={`Bus Stop ${stop.label}`}
    >
      {/* Glowing Lavender Ripple Ring */}
      {!isBoarded && (
        <circle
          r="19"
          fill="none"
          stroke={isActive ? "#ffd166" : "#c084fc"}
          strokeWidth="1.7"
          className="stop-ripple-ring"
        />
      )}

      {/* Road Stop Marker Node */}
      <circle
        r="14"
        fill="rgba(32, 18, 44, 0.92)"
        stroke={borderColor}
        strokeWidth="2.2"
      />
      <circle r="6" fill={nodeColor} />

      {/* Connector stem to floating stop post badge */}
      <line
        x1="0"
        y1={labelAbove ? -14 : 14}
        x2="0"
        y2={labelAbove ? -34 : 24}
        stroke={borderColor}
        strokeWidth="1.5"
        strokeDasharray="3 2"
      />

      {/* Frosted Plum-Glass Interactive Stop Card */}
      <g transform={`translate(-70, ${cardOffsetY})`}>
        <rect
          x="0"
          y="0"
          width="140"
          height="40"
          rx="10"
          fill={isActive ? "rgba(44, 22, 56, 0.95)" : "rgba(32, 18, 44, 0.88)"}
          stroke={borderColor}
          strokeWidth={isActive ? "2" : "1.35"}
        />

        {/* Status Indicator Dot */}
        <circle
          cx="12"
          cy="14"
          r="3.5"
          fill={nodeColor}
          className={isActive ? "beacon-pulse" : undefined}
        />

        <text
          x="21"
          y="17"
          fontSize="10.5"
          fontWeight="700"
          fill="#fff5f8"
        >
          {stop.label}
        </text>

        {/* Champagne Gold Passenger Bonus Pill */}
        <rect
          x="10"
          y="23"
          width={isBoarded ? "76" : isActive ? "120" : "92"}
          height="13"
          rx="6.5"
          fill={
            isBoarded
              ? "rgba(255, 107, 157, 0.2)"
              : "rgba(255, 209, 102, 0.16)"
          }
          stroke={
            isBoarded
              ? "rgba(255, 143, 171, 0.45)"
              : "rgba(255, 209, 102, 0.45)"
          }
          strokeWidth="0.7"
        />
        <text
          x="16"
          y="32"
          fontSize="8"
          fontFamily="monospace"
          fontWeight="700"
          fill={isBoarded ? "#ff8fab" : "#ffd166"}
        >
          {isBoarded
            ? "BOARDED ✓"
            : isActive
            ? `BOARD NOW (+${stop.waitingPassengers} PAX)`
            : `+${stop.waitingPassengers} PAX BONUS`}
        </text>
      </g>
    </g>
  );
};
