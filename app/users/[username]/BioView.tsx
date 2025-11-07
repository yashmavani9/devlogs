"use client";

import { useState } from "react";

export default function BioView({ bio }: { bio: string }) {
  const [expanded, setExpanded] = useState(false);

  const isLong = bio.length > 160;

  return (
    <div>
      {/* Bio text */}
      <p
        className={`text-gray-800 leading-relaxed max-w-2xl transition-all duration-200 ${
          expanded ? "" : "line-clamp-2"
        }`}
      >
        {bio}
      </p>

      {/* Show more / less */}
      {isLong && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-1 text-blue-600 text-sm hover:underline"
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      )}
    </div>
  );
}
