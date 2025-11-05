// app/dashboard/page.tsx
"use client";

import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import ProjectCard from "../components/general/ProjectCard";

export default function DashboardPage() {
  const { user, isLoading } = useKindeBrowserClient();
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetchProjects = async () => {
      const res = await fetch(`/api/projects?userEmail=${user.email}`);
      const data = await res.json();
      setProjects(data || []);
      setLoading(false);
    };
    fetchProjects();
  }, [user]);

  if (isLoading) return <p>Loading user...</p>;
  if (!user) return <p>Please log in first.</p>;
  if (loading) return <p>Loading your projects...</p>;

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-semibold">
          Your <span className="text-blue-500">Projects</span>
        </h1>
        <Link href="/dashboard/create">
          <Button>+ Create Project</Button>
        </Link>
      </div>

      {projects.length === 0 ? (
        <p className="text-gray-600">You dont have any projects yet.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((project) => (
            <ProjectCard
              key={project.id}
              title={project.title}
              description={project.description}
              slug={project.slug}
              thumbnail={project.thumbnail}
              public={project.public}
              isDashboard
            />
          ))}

          {/* Create new project card */}
          <Link href="/dashboard/create">
            <div className="border-2 border-dashed rounded-2xl flex flex-col items-center justify-center p-10 hover:border-blue-400 transition">
              <p className="text-4xl font-bold text-blue-500 mb-2">+</p>
              <p className="text-gray-600">Create new project</p>
            </div>
          </Link>
        </div>
      )}
    </div>
  );
}
