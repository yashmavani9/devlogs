// app/dashboard/page.tsx
"use client";

import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import ProjectCard from "../components/general/ProjectCard";

type Domain = { id: string; name: string } | null;
type ApiProject = {
  id: string;
  title: string;
  description?: string | null;
  slug: string;
  thumbnail?: string | null;
  public: boolean;
  createdAt?: string;
  tags?: string[];
  domain?: Domain;
  // allow both shapes your APIs might return:
  upvotes?: number;
  _count?: { upvoteRecords?: number };
  user?: { username?: string };
};

export default function DashboardPage() {
  const { user, isLoading } = useKindeBrowserClient();
  const [projects, setProjects] = useState<ApiProject[]>([]);
  const [loading, setLoading] = useState(true);

  // fetch when auth is ready and we have an email
  useEffect(() => {
    if (isLoading) return;
    if (!user?.email) {
      setLoading(false);
      return;
    }

    const fetchProjects = async () => {
      try {
        setLoading(true);
        const res = await fetch(`/api/projects?userEmail=${encodeURIComponent(user.email)}`);
        const data = (await res.json()) as ApiProject[] | { projects: ApiProject[] };
        const list = Array.isArray(data) ? data : data?.projects || [];
        setProjects(list);
      } catch (e) {
        console.error("Failed to load projects", e);
        setProjects([]);
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, [isLoading, user?.email]);

  const headerSub = useMemo(() => {
    if (loading) return "Loading your projects…";
    if (!projects.length) return "You don’t have any projects yet.";
    return `${projects.length} project${projects.length > 1 ? "s" : ""}`;
  }, [loading, projects.length]);

  if (isLoading) return <p className="p-8">Loading user…</p>;
  if (!user) return <p className="p-8">Please log in first.</p>;
  if (loading) return <p className="p-8">Loading your projects…</p>;

  return (
    <div className="p-8">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-6">
        <div>
          <h1 className="text-3xl font-semibold">
            Your <span className="text-blue-500">Projects</span>
          </h1>
          {/* <p className="text-sm text-gray-500 mt-1">{headerSub}</p> */}
        </div>
        <Link href="/dashboard/create">
          <Button>+ Create Project</Button>
        </Link>
      </div>

      {projects.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed p-10 text-center">
          <p className="text-gray-600 mb-4">
            You don’t have any projects yet. Start your first one!
          </p>
          <Link href="/dashboard/create">
            <Button>Create Project</Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 auto-rows-[1fr]">
          {projects.map((p) => {
            const upvotes = typeof p.upvotes === "number" ? p.upvotes : (p._count?.upvoteRecords ?? 0);
            const domainName = p.domain && "name" in p.domain ? p.domain.name : null;

            return (
              <ProjectCard
                key={p.id}
                title={p.title}
                description={p.description || undefined}
                slug={p.slug}
                thumbnail={p.thumbnail || undefined}
                public={p.public}
                isDashboard
                // new props
                createdAt={p.createdAt}
                domain={domainName}
                tags={Array.isArray(p.tags) ? p.tags : []}
                upvotes={upvotes}
              />
            );
          })}

          {/* Create new project tile */}
          <Link href="/dashboard/create" className="h-full">
            <div className="h-full border-4 border-dashed rounded-2xl flex flex-col items-center justify-center p-10 hover:border-blue-400 transition">
              <p className="text-6xl font-bold text-blue-500 mb-2">+</p>
              <p className="text-gray-600 text-xl">Create new project</p>
            </div>
          </Link>

        </div>
      )}
    </div>
  );
}
