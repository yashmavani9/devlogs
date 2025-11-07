"use client";

import { useState } from "react";

export default function PublicLogsComments({
  logs,
  comments,
}: {
  logs: any[];
  comments: any[];
}) {
  /* ---------------- LOGS ---------------- */
  const [logSort, setLogSort] = useState<"latest" | "oldest">("latest");
  const sortedLogs =
    logSort === "latest"
      ? [...logs].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      : [...logs].sort(
          (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );

  const [expandedLog, setExpandedLog] = useState<string | null>(null);

  /* ---------------- COMMENTS ---------------- */
  const [commentSort, setCommentSort] = useState<"latest" | "oldest">("latest");
  const sortedComments =
    commentSort === "latest"
      ? [...comments].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
      : [...comments].sort(
          (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );

  return (
    <>
      {/* ✅ LOGS */}
      <section className="mt-10">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold">Logs</h3>

          <select
            className="border rounded px-2 py-1.5 text-sm"
            value={logSort}
            onChange={(e) => setLogSort(e.target.value as any)}
          >
            <option value="latest">Latest First</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>

        {logs.length === 0 ? (
          <p className="text-sm text-gray-500 italic">No logs yet.</p>
        ) : (
          <div className="space-y-3">
            {sortedLogs.map((log) => {
              const isExpanded = expandedLog === log.id;

              return (
                <div key={log.id} className="border rounded-md p-4 bg-white">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-3">
                        <h4 className="font-semibold">{log.title}</h4>
                        <span className="text-xs px-2 py-1 rounded bg-gray-100">
                          {log.status}
                        </span>
                      </div>

                      <p className="text-sm text-gray-700 mt-2">
                        {isExpanded
                          ? log.content
                          : log.content.length > 200
                          ? log.content.slice(0, 200) + "..."
                          : log.content}
                      </p>

                      {log.content.length > 200 && (
                        <button
                          onClick={() =>
                            setExpandedLog(isExpanded ? null : log.id)
                          }
                          className="text-blue-600 text-sm mt-1"
                        >
                          {isExpanded ? "Show less" : "Show more"}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Images */}
                  {Array.isArray(log.images) && log.images.length > 0 && (
                    <div className="mt-3 flex items-center gap-2 overflow-x-auto">
                      {log.images.slice(0, 3).map((url: string, i: number) => (
                        <img
                          key={i}
                          src={url}
                          className="w-24 h-16 object-cover rounded"
                        />
                      ))}

                      {log.images.length > 3 && (
                        <div className="w-24 h-16 bg-gray-100 rounded flex items-center justify-center text-sm">
                          +{log.images.length - 3}
                        </div>
                      )}
                    </div>
                  )}

                  <p className="text-xs text-gray-400 mt-2">
                    {new Date(log.createdAt).toLocaleString()}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ✅ COMMENTS */}
      <section className="mt-10">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-semibold">Comments</h3>

          <select
            className="border rounded px-2 py-1.5 text-sm"
            value={commentSort}
            onChange={(e) => setCommentSort(e.target.value as any)}
          >
            <option value="latest">Latest First</option>
            <option value="oldest">Oldest First</option>
          </select>
        </div>

        {comments.length === 0 ? (
          <p className="text-sm text-gray-500 italic">No comments yet.</p>
        ) : (
          <div className="space-y-3">
            {sortedComments.map((c) => (
              <div key={c.id} className="border rounded-md p-3 bg-white">
                <div className="flex items-center gap-3 mb-2">
                  {c.user?.picture ? (
                    <img
                      src={c.user.picture}
                      className="w-8 h-8 rounded-full"
                    />
                  ) : (
                    <div className="w-8 h-8 bg-gray-200 rounded-full" />
                  )}

                  <div>
                    <div className="text-sm font-medium">
                      {c.user?.name || c.user?.username}
                    </div>
                    <div className="text-xs text-gray-400">
                      {new Date(c.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>

                <p className="text-sm">{c.content}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
