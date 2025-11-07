"use client";
import { useState, useEffect } from "react";
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import clsx from "clsx";

export default function UpvoteButton({
  projectId,
  currentCount,
}: {
  projectId: string;
  currentCount?: number;
}) {
  const { user } = useKindeBrowserClient();
  const router = useRouter();

  const [upvoted, setUpvoted] = useState<boolean | null>(null);
  const [count, setCount] = useState<number>(currentCount ?? 0);
  const [loading, setLoading] = useState(false);
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    async function check() {
      if (!user?.email) {
        setUpvoted(false);
        return;
      }
      const res = await fetch(`/api/upvote?projectId=${encodeURIComponent(projectId)}`);
      if (!res.ok) return setUpvoted(false);
      const j = await res.json();
      setUpvoted(!!j.upvoted);
    }
    check();
  }, [user, projectId]);

  const toggle = async () => {
    if (!user) {
      alert("Please login to upvote.");
      return;
    }

    setLoading(true);

    const res = await fetch("/api/upvote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ projectId }),
    });

    const j = await res.json();

    if (res.ok) {
      const wasUpvoted = upvoted;
      setUpvoted(!!j.upvoted);

      if (typeof j.upvotes === "number") setCount(j.upvotes);

      // ✅ Trigger animation only when user newly upvotes
      if (!wasUpvoted && j.upvoted) {
        setAnimate(true);
        setTimeout(() => setAnimate(false), 400);
      }

      router.refresh();
    } else {
      alert(j.error || "Unable to upvote");
    }

    setLoading(false);
  };

  return (
    <Button
      onClick={toggle}
      disabled={loading}
      variant={upvoted ? "secondary" : "default"}
      className={clsx(
        "transition-all duration-200",
        animate && "scale-110 shadow-lg",
        upvoted && "bg-blue-600 text-white hover:bg-blue-700"
      )}
    >
      {upvoted ? `Upvoted` : `Upvote`}
    </Button>
  );
}
