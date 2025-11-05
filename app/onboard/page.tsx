"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import { createUser } from "./actions";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function OnboardPage() {
  const { user, isLoading } = useKindeBrowserClient();
  const [username, setUsername] = useState("");
  const [available, setAvailable] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    // Redirect if user already exists
    const checkExisting = async () => {
      if (!user?.email) return;
      const res = await fetch(`/api/check-user?email=${user.email}`);
      const data = await res.json();
      if (data.exists) router.replace("/dashboard");
    };
    if (user) checkExisting();
  }, [user, router]);

  if (isLoading) return <p>Loading...</p>;
  if (!user) return <p>Please log in first.</p>;

  const handleCheck = async () => {
    setLoading(true);
    const res = await fetch(`/api/check-username?username=${username}`);
    const data = await res.json();
    setAvailable(data.available);
    setLoading(false);
  };

  const handleSubmit = async () => {
    if (!available) return;
    await createUser({
      email: user.email!,
      username,
      name: user.given_name || user.family_name || "",
      picture: user.picture || "",
    });
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] gap-6">
      <h1 className="text-3xl font-semibold text-center">
        Welcome to <span className="text-blue-500">DevLogs</span> 🚀
      </h1>
      <p className="text-gray-600">Choose your username to continue</p>

      <div className="flex flex-col gap-3 w-full max-w-sm">
        <Input
          value={username}
          onChange={(e) => {
            setUsername(e.target.value);
            setAvailable(null);
          }}
          placeholder="Enter your username"
        />

        <Button onClick={handleCheck} disabled={loading || !username}>
          {loading ? "Checking..." : "Check Availability"}
        </Button>

        {available === true && (
          <p className="text-green-600 text-sm">✅ Username available!</p>
        )}
        {available === false && (
          <p className="text-red-600 text-sm">❌ Username taken!</p>
        )}

        <Button
          onClick={handleSubmit}
          disabled={!available}
          className="mt-2"
        >
          Continue
        </Button>
      </div>
    </div>
  );
}
