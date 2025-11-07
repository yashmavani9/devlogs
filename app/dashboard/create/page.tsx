// app/dashboard/create/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

type Domain = { id: string; name: string };

export default function CreateProjectPage() {
  const { user, isLoading } = useKindeBrowserClient();
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [domainId, setDomainId] = useState<string | null>(null);
  const [tags, setTags] = useState("");
  const [thumbnail, setThumbnail] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [domains, setDomains] = useState<Domain[]>([]);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/domains");
      const j = await res.json();
      setDomains(j.domains || []);
      // Preselect "Other" if present
      const other = (j.domains || []).find((d: Domain) => d.name.toLowerCase() === "other");
      if (other) setDomainId(other.id);
    })();
  }, []);

  if (isLoading) return <p>Loading...</p>;
  if (!user) return <p>Please log in to create a project.</p>;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (!title.trim()) {
      setError("Title is required.");
      setLoading(false);
      return;
    }

    if (title.length > 40) {
      setError("Title must be 40 characters or less.");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          domainId, // ✅ send domainId
          tags: tags
            .split(",")
            .map((t) => t.trim())
            .filter((t) => t !== ""),
          thumbnail,
          isPublic,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create project");

      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  function pickDomain(id: string) {
    setDomainId(id);
  }

  return (
    <div className="max-w-2xl mx-auto py-10 px-6">
      <h1 className="text-3xl font-semibold mb-8">
        Create <span className="text-blue-500">New Project</span>
      </h1>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <Label className="mb-2 text-md">Title *</Label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Project title (max 40 chars)"
            required
          />
        </div>

        <div>
          <Label className="mb-2 text-md">Description</Label>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description..."
          />
        </div>

        <div>
          <Label className="mb-2 text-md">Domain *</Label>

          <div className="flex flex-wrap gap-2 mt-2">
            {domains.map((d) => {
              const active = domainId === d.id;
              return (
                <button
                  type="button"
                  key={d.id}
                  onClick={() => pickDomain(d.id)}
                  className={`px-3 py-1 rounded-full border text-sm whitespace-nowrap ${active
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white"
                    }`}
                >
                  {d.name}
                </button>
              );
            })}
          </div>

          {!domainId && (
            <p className="text-xs text-red-600 mt-1">Please select a domain.</p>
          )}
        </div>


        <div>
          <Label className="mb-2 text-md">Tags (comma-separated)</Label>
          <Input
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="e.g. react, node, prisma"
          />
        </div>

        <div>
          <Label className="mb-2 text-md">Thumbnail (image URL)</Label>
          <Input
            value={thumbnail}
            onChange={(e) => setThumbnail(e.target.value)}
            placeholder="https://example.com/image.png"
          />
        </div>

        <div className="flex items-center space-x-2">
          <Switch
            checked={isPublic}
            onCheckedChange={(checked) => setIsPublic(checked)}
          />
          <Label >{isPublic ? "Public Project" : "Private Project"}</Label>
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}

        <Button type="submit" disabled={loading || !domainId}>
          {loading ? "Creating..." : "Create Project"}
        </Button>
      </form>
    </div>
  );
}
