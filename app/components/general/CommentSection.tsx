// app/components/general/CommentSection.tsx
"use client";

import { useEffect, useState } from "react";
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import { Button } from "@/components/ui/button";

export default function CommentSection({ projectId }: { projectId: string }) {
  const { user } = useKindeBrowserClient();
  const [comments, setComments] = useState<any[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);

  async function fetchComments() {
    const res = await fetch(`/api/comments/${encodeURIComponent(projectId)}`);
    const j = await res.json();
    setComments(j.comments || []);
  }

  useEffect(() => {
    fetchComments();
  }, [projectId]);

  const submit = async () => {
    if (!user) {
      alert("Please login to comment.");
      return;
    }
    if (!text.trim()) return;
    setLoading(true);
    const res = await fetch(`/api/comments/${encodeURIComponent(projectId)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: text }),
    });
    const j = await res.json();
    if (res.ok) {
      // newest first — we added with createdAt newest first on server; just refresh
      setComments((s) => [j.comment, ...s]);
      setText("");
    } else {
      alert(j.error || "Could not post comment");
    }
    setLoading(false);
  };

  return (
    <div>
      <h3 className="text-lg font-semibold mb-3">Comments</h3>

      <div className="space-y-3 mb-4">
        {comments.length === 0 &&
          <p className="text-gray-500 text-sm italic">
            No comments yet.
          </p>}
        {comments.map((c) => (
          <div key={c.id} className="border rounded-md p-3">
            <div className="flex items-center gap-3 mb-2">
              {c.user?.picture ? (
                <img src={c.user.picture} className="w-8 h-8 rounded-full" alt={c.user.username} />
              ) : (
                <div className="w-8 h-8 rounded-full bg-gray-200" />
              )}
              <div>
                <div className="text-sm font-medium">{c.user?.name || c.user?.username}</div>
                <div className="text-xs text-gray-400">{new Date(c.createdAt).toLocaleString()}</div>
              </div>
            </div>
            <p className="text-sm">{c.content}</p>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full border rounded p-2"
          placeholder={user ? "Write a comment..." : "Login to comment"}
          disabled={!user}
        />
        <div className="flex items-center gap-2">
          <Button onClick={submit} disabled={!user || loading}>
            {loading ? "Posting..." : "Post comment"}
          </Button>
        </div>
      </div>
    </div>
  );
}
