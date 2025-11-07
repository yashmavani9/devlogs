
// app/explore/ExploreClient.tsx
"use client";

import { useState, useEffect } from "react";
import ProjectCard from "../components/general/ProjectCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

type Domain = { id: string; name: string };

export default function ExploreClient() {
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [domains, setDomains] = useState<Domain[]>([]);
  const [showDomainModal, setShowDomainModal] = useState(false);
  const [selectedDomainIds, setSelectedDomainIds] = useState<string[]>([]);

  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");

  useEffect(() => {
    loadDomains();
  }, []);

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, sort, selectedDomainIds]);

  async function loadDomains() {
    const res = await fetch("/api/domains");
    const j = await res.json();
    setDomains(j.domains || []);
  }

  async function fetchData() {
    setLoading(true);

    const params = new URLSearchParams({
      search,
      sort,
    });

    if (selectedDomainIds.length > 0) {
      params.set("domains", selectedDomainIds.join(","));
    }

    const res = await fetch(`/api/explore?${params.toString()}`);
    const j = await res.json();

    setProjects(j.projects || []);
    setLoading(false);
  }

  function toggleDomain(id: string) {
    setSelectedDomainIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function clearDomains() {
    setSelectedDomainIds([]);
  }

  return (
    <main className="p-8 max-w-7xl mx-auto">
      {/* Header */}
      <header className="mb-8">
        <h1 className="text-3xl font-semibold mb-4">Explore Projects</h1>

        {/* Search + Sort + Domain Filter */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <Input
            placeholder="Search by title, username, tags..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            className="border rounded px-3 py-2"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="upvotes_desc">Upvotes ↓</option>
            <option value="upvotes_asc">Upvotes ↑</option>
            <option value="title_asc">A–Z</option>
            <option value="title_desc">Z–A</option>
          </select>

          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={() => setShowDomainModal(true)}>
              Filter by domains
            </Button>
            {selectedDomainIds.length > 0 && (
              <button
                className="text-sm text-blue-600 underline"
                onClick={clearDomains}
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Active domain chips preview */}
        {selectedDomainIds.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {selectedDomainIds.map((id) => {
              const d = domains.find((x) => x.id === id);
              if (!d) return null;
              return (
                <span
                  key={id}
                  className="px-2 py-1 text-xs rounded-full bg-blue-100"
                >
                  {d.name}
                </span>
              );
            })}
          </div>
        )}
      </header>

      {/* Results */}
      {loading ? (
        <p>Loading...</p>
      ) : projects.length === 0 ? (
        <p className="text-gray-500 mt-10">No projects found.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((p) => (
            <ProjectCard
              key={p.id}
              title={p.title}
              description={p.description}
              slug={p.slug}
              thumbnail={p.thumbnail}
              public={p.public}
              username={p.username}
              // upvotes={p.upvotes}
              upvotes={p._count?.upvoteRecords || p.upvotes} // safe fallback
              createdAt={p.createdAt}
              domain={p.domain?.name || null}
              tags={p.tags || []}
            />
          ))}
        </div>
      )}

      {/* Domain Modal */}
      {showDomainModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setShowDomainModal(false)}
          />
          <div className="relative z-10 bg-white rounded-xl p-6 w-full max-w-2xl shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Select domains</h3>
              <button className="text-sm text-gray-500" onClick={() => setShowDomainModal(false)}>
                Close
              </button>
            </div>

            {/* Flex-wrap pills, "Other" should already be first from the API */}
            <div className="flex flex-wrap gap-2">
              {domains.map((d) => {
                const active = selectedDomainIds.includes(d.id);
                return (
                  <button
                    key={d.id}
                    onClick={() => toggleDomain(d.id)}
                    className={`px-3 py-1 rounded-full border ${active ? "bg-blue-600 text-white border-blue-600" : "bg-white text-gray-700"
                      }`}
                  >
                    {d.name}
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <Button variant="secondary" onClick={clearDomains}>Clear</Button>
              <Button onClick={() => setShowDomainModal(false)}>Apply</Button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
