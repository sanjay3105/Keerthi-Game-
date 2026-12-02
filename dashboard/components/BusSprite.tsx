"use client";

import React from "react";
import type { TripStatus } from "@/lib/types";

interface BusSpriteProps {
  x: number;
  y: number;
  angle: number;
  status: TripStatus;
  fleetId?: string;
}

export const BusSprite: React.FC<BusSpriteProps> = ({
  x,
  y,
  angle,
  status,
  fleetId = "BUS-408",
}) => {
  const isMoving = status === "In Transit";
  const isBraking = status === "At Stop" || status === "Paused";

  return (
    <g
      transform={`translate(${x.toFixed(2)}, ${y.toFixed(2)}) rotate(${angle.toFixed(2)})`}
      style={{ pointerEvents: "none" }}
      aria-label="Transit Bus"
    >
      {/* Soft Rose-Pink Underglow & Ground Shadow */}
      <ellipse
        cx="0"
        cy="2"
        rx="38"
        ry="18"
        fill="rgba(255, 107, 157, 0.32)"
        filter="url(#soft-blur)"
      />
      <ellipse
        cx="0"
        cy="3"
        rx="31"
        ry="13"
        fill="rgba(18, 9, 24, 0.7)"
        filter="url(#soft-blur)"
      />

      {/* Warm Golden Headlight Glow Cones (+X is forward) */}
      <g className="bus-headlight-cone" opacity={status === "Idle" ? 0.58 : 0.96}>
        <polygon
          points="28,-7 94,-24 94,-1 28,-2"
          fill="url(#headlight-beam)"
        />
        <polygon
          points="28,2 94,1 94,24 28,7"
          fill="url(#headlight-beam)"
        />
      </g>

      {/* Animated Chassis Group (idle bounce vs driving vibration) */}
      <g className={isMoving ? "bus-body-moving" : "bus-body-idle"}>
        {/* Wheels */}
        <rect x="-21" y="-15" width="11" height="4" rx="1.5" fill="#1e112b" stroke="#ff8fab" strokeWidth="0.65" />
        <rect x="11" y="-15" width="11" height="4" rx="1.5" fill="#1e112b" stroke="#ff8fab" strokeWidth="0.65" />
        <rect x="-21" y="11" width="11" height="4" rx="1.5" fill="#1e112b" stroke="#ff8fab" strokeWidth="0.65" />
        <rect x="11" y="11" width="11" height="4" rx="1.5" fill="#1e112b" stroke="#ff8fab" strokeWidth="0.65" />

        {/* Pearl Cream Coach Shell (#FFF0F5) */}
        <rect
          x="-30"
          y="-12.5"
          width="60"
          height="25"
          rx="7"
          fill="url(#bus-shell-grad)"
          stroke="#ff6b9d"
          strokeWidth="1.25"
        />

        {/* Sakura Rose Racing Stripes (#FF6B9D) */}
        <path
          d="M -26 -10.3 L 22 -10.3"
          stroke="#ff6b9d"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M -26 10.3 L 22 10.3"
          stroke="#ff6b9d"
          strokeWidth="1.7"
          strokeLinecap="round"
        />

        {/* Dreamy Lavender Tinted Panoramic Side Windows (#C084FC) */}
        <rect
          x="-22"
          y="-10.8"
          width="41"
          height="3.2"
          rx="1.2"
          fill="#2d1745"
          stroke="#c084fc"
          strokeWidth="0.55"
        />
        <rect
          x="-22"
          y="7.6"
          width="41"
          height="3.2"
          rx="1.2"
          fill="#2d1745"
          stroke="#c084fc"
          strokeWidth="0.55"
        />

        {/* Panoramic Lavender Front Windshield (+X Nose) */}
        <path
          d="M 20 -9.5 C 25.5 -8.5, 27.5 -5, 27.5 0 C 27.5 5, 25.5 8.5, 20 9.5 L 17 7 L 17 -7 Z"
          fill="url(#windshield-grad)"
          stroke="#e0aaff"
          strokeWidth="0.75"
        />

        {/* Roof Deck & Champagne/Rose Pod Details */}
        <rect
          x="-22"
          y="-6.8"
          width="36"
          height="13.6"
          rx="3.5"
          fill="#ffe4ef"
          stroke="rgba(255, 107, 157, 0.45)"
          strokeWidth="0.75"
        />
        <rect
          x="-17"
          y="-4.6"
          width="10"
          height="9.2"
          rx="2"
          fill="#f8d7e8"
          stroke="#ff8fab"
          strokeWidth="0.65"
        />
        <line x1="-14" y1="-2.5" x2="-10" y2="-2.5" stroke="#c084fc" strokeWidth="0.9" />
        <line x1="-14" y1="0" x2="-10" y2="0" stroke="#c084fc" strokeWidth="0.9" />
        <line x1="-14" y1="2.5" x2="-10" y2="2.5" stroke="#c084fc" strokeWidth="0.9" />

        <rect
          x="0"
          y="-4.2"
          width="10"
          height="8.4"
          rx="2"
          fill="#f8d7e8"
          stroke="#ff8fab"
          strokeWidth="0.65"
        />
        <circle cx="5" cy="0" r="2.2" fill="#fff0f5" stroke="#ff6b9d" strokeWidth="0.7" />

        {/* Telemetry Beacon on Roof */}
        <circle
          cx="-24"
          cy="0"
          r="2"
          fill={isBraking ? "#ffd166" : "#ff6b9d"}
          className="beacon-pulse"
        />

        {/* Fleet ID Micro-Tag */}
        <text
          x="-5.5"
          y="1.6"
          textAnchor="middle"
          fontSize="3.8"
          fontWeight="800"
          fontFamily="monospace"
          fill="#6b2156"
          letterSpacing="0.4"
        >
          {fleetId.replace("BUS-", "")}
        </text>

        {/* Warm Champagne Gold Headlights (#FFD166) */}
        <rect x="28.2" y="-8.2" width="2.4" height="4.2" rx="1" fill="#ffd166" />
        <rect x="28.2" y="4" width="2.4" height="4.2" rx="1" fill="#ffd166" />

        {/* Rear Tail / Brake Lights */}
        <rect
          x="-30.6"
          y="-8.5"
          width="2"
          height="4.8"
          rx="0.8"
          fill={isBraking ? "#ffd166" : "#ff6b9d"}
          opacity={isBraking ? 1 : 0.85}
        />
        <rect
          x="-30.6"
          y="3.7"
          width="2"
          height="4.8"
          rx="0.8"
          fill={isBraking ? "#ffd166" : "#ff6b9d"}
          opacity={isBraking ? 1 : 0.85}
        />
      </g>
    </g>
  );
};
