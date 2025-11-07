"use client";

import { useState } from "react";

export default function DescriptionExpand({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = text.length > 180;

  return (
    <div>
      <p
        className={`text-gray-700 leading-relaxed transition-all ${
          expanded ? "" : "line-clamp-2"
        }`}
      >
        {text}
      </p>

      {isLong && (
        <button
          className="text-blue-600 mt-1 text-sm hover:underline"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      )}
    </div>
  );
}
