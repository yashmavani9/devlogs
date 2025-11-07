// app/dashboard/[slug]/page.tsx
"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Edit3, Trash2, Plus, Check, X } from "lucide-react";
import ProjectCard from "@/app/components/general/ProjectCard";

type LinkItem = { id: string; name: string; url: string };
type LogItem = {
  id: string;
  title: string;
  content: string;
  status: "ONGOING" | "COMPLETED";
  images: string[];
  createdAt: string;
};
type Domain = { id: string; name: string };

export default function DashboardProjectPage(props: { params: any }) {
  // Next 15 params unwrapping
  const { slug } = React.use(props.params) as { slug: string };

  const { user, isLoading } = useKindeBrowserClient();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [project, setProject] = useState<any | null>(null);

  // Form state (single source of truth for PATCH)
  const [form, setForm] = useState({
    title: "",
    description: "",
    thumbnail: "",
    tagsText: "",
    public: true,
    linksArray: [] as LinkItem[],
    domainId: null as string | null,
  });

  const [domains, setDomains] = useState<Domain[]>([]);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [usernameForDelete, setUsernameForDelete] = useState<string | null>(null);

  // Editing toggles (inline)
  const [editingDescription, setEditingDescription] = useState(false);
  const [editingLinks, setEditingLinks] = useState(false);
  const [editingTags, setEditingTags] = useState(false);
  const [editingDomain, setEditingDomain] = useState(false);
  const [editingThumbnail, setEditingThumbnail] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [editingPublic, setEditingPublic] = useState(false);

  // Logs state
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [logsLoading, setLogsLoading] = useState(true);

  const [logSort, setLogSort] = useState<"latest" | "oldest">("latest");


  // ---------- COMMENTS ----------
  const [comments, setComments] = useState<any[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [newComment, setNewComment] = useState("");

  const [commentSort, setCommentSort] = useState<"latest" | "oldest">("latest");


  // Modal for log create/edit
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<LogItem | null>(null);

  useEffect(() => {
    if (!user) return;
    fetchProject();
    fetchUserForDelete();
    fetchDomains();
    // logs will fetch after project.id is set
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, slug]);

  // Helpers
  function setField<K extends keyof typeof form>(k: K, v: typeof form[K]) {
    setForm((s) => ({ ...s, [k]: v }));
  }

  async function fetchDomains() {
    try {
      const res = await fetch("/api/domains");
      const j = await res.json();
      setDomains(j.domains || []);
    } catch {
      setDomains([]);
    }
  }

  async function fetchProject() {
    setLoading(true);
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(slug)}`);
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Could not load project");

      setProject(j);

      setForm({
        title: j.title || "",
        description: j.description || "",
        thumbnail: j.thumbnail || "",
        tagsText: Array.isArray(j.tags) ? j.tags.join(", ") : "",
        public: !!j.public,
        linksArray:
          j.links && typeof j.links === "object"
            ? Object.entries(j.links).map(([k, v], i) => ({
              id: String(i),
              name: k,
              url: String(v),
            }))
            : [],
        domainId: j.domain?.id ?? null,
      });
    } catch (e: any) {
      alert(e.message || "Error loading project");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // If auth finished AND user is not logged in → stop "loading..."
    if (!isLoading && !user) {
      setLoading(false);
    }
  }, [isLoading, user]);

  async function fetchUserForDelete() {
    try {
      const res = await fetch("/api/user/me");
      const j = await res.json();
      const u = j.user || j;
      setUsernameForDelete(u.username || null);
    } catch {
      setUsernameForDelete(null);
    }
  }

  // ---------- LINKS helpers ----------
  function addLink() {
    setForm((s) => ({
      ...s,
      linksArray: [
        ...s.linksArray,
        { id: Date.now().toString(), name: "", url: "" },
      ],
    }));
  }
  function updateLink(id: string, key: "name" | "url", value: string) {
    setForm((s) => ({
      ...s,
      linksArray: s.linksArray.map((l) =>
        l.id === id ? { ...l, [key]: value } : l
      ),
    }));
  }
  function removeLink(id: string) {
    setForm((s) => ({
      ...s,
      linksArray: s.linksArray.filter((l) => l.id !== id),
    }));
  }

  // ---------- PROJECT save ----------
  async function handleSave() {
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description,
        thumbnail: form.thumbnail || null,
        tags: form.tagsText
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        public: form.public,
        links: form.linksArray.reduce<Record<string, string>>((acc, l) => {
          const name = l.name.trim();
          const url = l.url.trim();
          if (name && url) acc[name] = url;
          return acc;
        }, {}),
        domainId: form.domainId,
      };

      const res = await fetch(`/api/projects/${encodeURIComponent(slug)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed to update project");

      // slug may change; redirect if needed
      if (j.slug && j.slug !== slug) {
        router.push(`/dashboard/${j.slug}`);
      } else {
        await fetchProject();
        router.refresh();
      }

      // turn off all edit modes after a successful save
      setEditingDescription(false);
      setEditingLinks(false);
      setEditingTags(false);
      setEditingDomain(false);
      setEditingThumbnail(false);
      setEditingTitle(false);
      setEditingPublic(false);
    } catch (err: any) {
      alert(err.message || "Error saving project");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!usernameForDelete) return alert("Could not confirm username");
    if (deleteConfirm !== usernameForDelete)
      return alert("Typed username does not match");

    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(slug)}`, {
        method: "DELETE",
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed to delete");
      router.push("/dashboard");
    } catch (err: any) {
      alert(err.message || "Error deleting project");
    }
  }

  useEffect(() => {
    if (project?.id) fetchComments();
  }, [project?.id]);

  async function fetchComments() {
    try {
      setCommentsLoading(true);
      const res = await fetch(`/api/comments/${encodeURIComponent(project.id)}`);
      const j = await res.json();
      setComments(j.comments || []);
    } catch (e) {
      console.error("fetchComments error", e);
    } finally {
      setCommentsLoading(false);
    }
  }

  async function submitComment() {
    if (!user) return alert("Please login to comment.");
    if (!newComment.trim()) return;

    try {
      const res = await fetch(`/api/comments/${encodeURIComponent(project.id)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: newComment }),
      });
      const j = await res.json();

      if (!res.ok) throw new Error(j.error || "Failed to post comment");

      setComments((c) => [j.comment, ...c]); // newest first
      setNewComment("");
    } catch (e: any) {
      alert(e.message);
    }
  }



  // ---------- LOGS ----------
  useEffect(() => {
    if (project?.id) fetchLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project?.id]);

  async function fetchLogs() {
    setLogsLoading(true);
    try {
      if (!project?.id) {
        setLogs([]);
        setLogsLoading(false);
        return;
      }
      const res = await fetch(
        `/api/logs/byProject/${encodeURIComponent(project.id)}`
      );
      const j = await res.json();
      if (!res.ok) {
        console.error(j.error);
        setLogs([]);
      } else {
        const sorted = [...(j.logs || [])].sort((a, b) =>
          logSort === "latest"
            ? new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
            : new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );

        setLogs(sorted);

      }
    } catch (err) {
      console.error("fetchLogs error", err);
      setLogs([]);
    } finally {
      setLogsLoading(false);
    }
  }

  // open modal for new log
  function openNewLogModal() {
    setEditingLog({
      id: "",
      title: "",
      content: "",
      status: "ONGOING",
      images: [],
      createdAt: new Date().toISOString(),
    });
    setIsLogModalOpen(true);
  }

  // open modal to edit existing log
  function openEditLogModal(l: LogItem) {
    setEditingLog(l);
    setIsLogModalOpen(true);
  }

  async function saveLog() {
    if (!editingLog) return;
    const projectId = project?.id;
    if (!projectId) return alert("Project not loaded");

    const payload = {
      title: (editingLog.title || "Untitled").slice(0, 200),
      content: editingLog.content || "",
      status: editingLog.status || "COMPLETED",
      images: Array.isArray(editingLog.images) ? editingLog.images : [],
    };

    try {
      if (!editingLog.id) {
        // create
        const res = await fetch(
          `/api/logs/byProject/${encodeURIComponent(projectId)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }
        );
        const j = await res.json();
        if (!res.ok) throw new Error(j.error || "Failed to create log");
      } else {
        // update
        const res = await fetch(
          `/api/logs/byId/${encodeURIComponent(editingLog.id)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }
        );
        const j = await res.json();
        if (!res.ok) throw new Error(j.error || "Failed to update log");
      }
      setIsLogModalOpen(false);
      setEditingLog(null);
      await fetchLogs();
    } catch (err: any) {
      alert(err.message || "Failed to save log");
    }
  }

  async function deleteLog(id: string) {
    if (!confirm("Delete this log?")) return;
    try {
      const res = await fetch(`/api/logs/byId/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed to delete log");
      await fetchLogs();
    } catch (err: any) {
      alert(err.message || "Failed to delete log");
    }
  }

  // ---------- UI helpers ----------
  function pill(text: string) {
    return (
      <span className="text-xs px-2 py-1 bg-gray-100 rounded border border-gray-200">
        {text}
      </span>
    );
  }

  if (isLoading || loading) return <p className="p-8">Loading...</p>;
  if (!user) return <p className="p-8">Please log in to view this page.</p>;
  if (!project) return <p className="p-8">Project not found</p>;

  const createdAtFormatted = new Date(project.createdAt).toLocaleDateString(
    "en-US",
    { month: "short", year: "numeric" }
  );

  return (
    <div className="max-w-5xl mx-auto p-8">
      {/* Top bar */}
      <div className="flex items-start justify-between mb-6">
        <div>
          {!editingTitle ? (
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-semibold">{form.title || project.title}</h1>
              <button
                className="text-gray-500 hover:text-gray-700"
                onClick={() => setEditingTitle(true)}
                title="Edit title"
              >
                <Edit3 className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Input
                value={form.title}
                onChange={(e) => setField("title", e.target.value)}
                placeholder="Project title"
                className="w-80"
              />
              <Button onClick={handleSave} disabled={saving}>
                <Check className="w-4 h-4" />
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setField("title", project.title || "");
                  setEditingTitle(false);
                }}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          )}

          <p className="text-xs text-gray-500 mt-1">
            Created {createdAtFormatted}
          </p>
        </div>

        {/* Public toggle */}
        <div className="flex items-center gap-2">
          {!editingPublic ? (
            <>
              <span className="text-sm text-gray-600">
                Visibility: <strong>{form.public ? "Public" : "Private"}</strong>
              </span>
              <button
                className="text-gray-500 hover:text-gray-700"
                onClick={() => setEditingPublic(true)}
                title="Edit visibility"
              >
                <Edit3 className="w-4 h-4" />
              </button>
            </>
          ) : (
            <div className="flex items-center gap-3">
              {/* ✅ Private label first */}
              <span className={`text-sm ${!form.public ? "text-red-600 font-medium" : "text-gray-400"}`}>
                Private
              </span>

              {/* ✅ Same switch */}
              <Switch
                checked={form.public}
                onCheckedChange={(c) => setField("public", c as boolean)}
              />

              {/* ✅ Public label on right */}
              <span className={`text-sm ${form.public ? "text-green-600 font-medium" : "text-gray-400"}`}>
                Public
              </span>

              {/* ✅ Save / Cancel */}
              <Button onClick={handleSave} disabled={saving} size="sm">
                <Check className="w-4 h-4" />
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setField("public", !!project.public);
                  setEditingPublic(false);
                }}
                size="sm"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>


      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          {/* Thumbnail */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Thumbnail URL</h3>
              {!editingThumbnail ? (
                <button
                  className="text-gray-500 hover:text-gray-700"
                  onClick={() => setEditingThumbnail(true)}
                  title="Edit thumbnail"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              ) : null}
            </div>

            {project.thumbnail ? (
              <img
                src={form.thumbnail || project.thumbnail}
                alt={form.title || project.title}
                className="w-full h-64 object-cover rounded-md border"
              />
            ) : (
              <div className="w-full h-64 bg-gray-100 rounded-md flex items-center justify-center border">
                <span className="text-xl font-semibold">{project.slug}</span>
              </div>
            )}

            {!editingThumbnail ? (
              <p className="text-sm text-blue-600 break-all">
                {(form.thumbnail || project.thumbnail) || "No thumbnail set - This is auto-generated from your project slug."}
              </p>
            ) : (
              <div className="flex items-center gap-2">
                <Input
                  placeholder="https://..."
                  value={form.thumbnail}
                  onChange={(e) => setField("thumbnail", e.target.value)}
                />
                <Button onClick={handleSave} disabled={saving}>
                  <Check className="w-4 h-4" />
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setField("thumbnail", project.thumbnail || "");
                    setEditingThumbnail(false);
                  }}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            )}
          </section>

          {/* Description */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Project Description</h3>
              {!editingDescription ? (
                <button
                  className="text-gray-500 hover:text-gray-700"
                  onClick={() => setEditingDescription(true)}
                  title="Edit description"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              ) : null}
            </div>

            {!editingDescription ? (
              form.description ? (
                <p className="text-gray-700 whitespace-pre-wrap">
                  {form.description}
                </p>
              ) : (
                <p className="text-gray-500 text-sm italic">
                  Add project description.
                </p>
              )
            ) : (
              <div className="space-y-2">
                <Textarea
                  rows={6}
                  value={form.description}
                  onChange={(e) => setField("description", e.target.value)}
                />
                <div className="flex gap-2">
                  <Button onClick={handleSave} disabled={saving}>
                    <Check className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setField("description", project.description || "");
                      setEditingDescription(false);
                    }}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </section>

          {/* Links */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Project Links</h3>
              {!editingLinks ? (
                <button
                  className="text-gray-500 hover:text-gray-700"
                  onClick={() => setEditingLinks(true)}
                  title="Edit links"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              ) : null}
            </div>

            {!editingLinks ? (
              form.linksArray.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {form.linksArray.map((l) => (
                    <div
                      key={l.id}
                      className="flex items-center justify-between px-4 py-2 bg-gray-50 border rounded-lg"
                    >
                      <div className="flex flex-col">
                        <span className="font-medium text-sm">{l.name}</span>
                        <a
                          href={l.url}
                          target="_blank"
                          className="text-xs text-blue-600 break-all"
                        >
                          {l.url}
                        </a>
                      </div>
                      {/* <span className="text-blue-600 text-xs">Visit →</span> */}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-sm italic">
                  Add project links.
                </p>
              )
            ) : (
              <div className="space-y-2">
                {form.linksArray.map((l) => (
                  <div key={l.id} className="grid grid-cols-12 gap-2">
                    <Input
                      className="col-span-4"
                      placeholder="Name (GitHub)"
                      value={l.name}
                      onChange={(e) => updateLink(l.id, "name", e.target.value)}
                    />
                    <Input
                      className="col-span-7"
                      placeholder="https://..."
                      value={l.url}
                      onChange={(e) => updateLink(l.id, "url", e.target.value)}
                    />
                    <button
                      onClick={() => removeLink(l.id)}
                      className="col-span-1 text-red-500 p-2"
                      title="Remove link"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                <button
                  onClick={addLink}
                  className="inline-flex items-center gap-2 text-blue-600 mt-1"
                >
                  <Plus className="w-4 h-4" /> Add link
                </button>

                <div className="flex gap-2 pt-1">
                  <Button onClick={handleSave} disabled={saving}>
                    <Check className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      // revert to server values
                      const reverted =
                        project.links && typeof project.links === "object"
                          ? Object.entries(project.links).map(([k, v], i) => ({
                            id: String(i),
                            name: k,
                            url: String(v),
                          }))
                          : [];
                      setField("linksArray", reverted);
                      setEditingLinks(false);
                    }}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </section>

          {/* Tags */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Tags</h3>
              {!editingTags ? (
                <button
                  className="text-gray-500 hover:text-gray-700"
                  onClick={() => setEditingTags(true)}
                  title="Edit tags"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              ) : null}
            </div>

            {!editingTags ? (
              form.tagsText.trim() ? (
                <div className="flex flex-wrap gap-2">
                  {form.tagsText
                    .split(",")
                    .map((t) => t.trim())
                    .filter(Boolean)
                    .map((t, i) => (
                      <span
                        key={t + "-" + i}
                        className="text-xs px-2 py-1 bg-gray-100 rounded border border-gray-200"
                      >
                        {t}
                      </span>
                    ))}
                </div>
              ) : (
                <p className="text-gray-500 text-sm italic">
                  Add project tags.
                </p>
              )
            ) : (
              <div className="space-y-2">
                <Input
                  placeholder="Comma separated (e.g. React, Robotics, IoT)"
                  value={form.tagsText}
                  onChange={(e) => setField("tagsText", e.target.value)}
                />
                <div className="flex gap-2">
                  <Button onClick={handleSave} disabled={saving}>
                    <Check className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setField(
                        "tagsText",
                        Array.isArray(project.tags) ? project.tags.join(", ") : ""
                      );
                      setEditingTags(false);
                    }}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </section>

          {/* Domain */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Domain</h3>
              {!editingDomain ? (
                <button
                  className="text-gray-500 hover:text-gray-700"
                  onClick={() => setEditingDomain(true)}
                  title="Edit domain"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              ) : null}
            </div>

            {!editingDomain ? (
              form.domainId ? (
                pill(domains.find((d) => d.id === form.domainId)?.name || "Other")
              ) : (
                <p className="text-gray-500 text-sm italic">
                  author has not selected a domain.
                </p>
              )
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {domains.map((d) => {
                    const active = form.domainId === d.id;
                    return (
                      <button
                        type="button"
                        key={d.id}
                        onClick={() => setField("domainId", d.id)}
                        className={`px-3 py-1 rounded-full border text-sm ${active
                          ? "bg-blue-600 text-white border-blue-600"
                          : "bg-white"
                          }`}
                      >
                        {d.name}
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2">
                  <Button onClick={handleSave} disabled={saving}>
                    <Check className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setField("domainId", project.domain?.id ?? null);
                      setEditingDomain(false);
                    }}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </section>

          {/* ---------- LOGS section ---------- */}
          <section className="mt-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold">Logs</h3>
              <div>
                <Button onClick={openNewLogModal}>
                  <Plus className="w-4 h-4" /> Add log
                </Button>
              </div>
            </div>

            {/* ✅ Logs Sorting */}
            <select
              className="border rounded px-2 py-1.5 text-sm mb-4"
              value={logSort}
              onChange={(e) => {
                const val = e.target.value as "latest" | "oldest";
                setLogSort(val);
                setLogs((prev) =>
                  [...prev].sort((a, b) =>
                    val === "latest"
                      ? new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
                      : new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
                  )
                );
              }}
            >
              <option value="latest">Latest First</option>
              <option value="oldest">Oldest First</option>
            </select>

            {logsLoading ? (
              <div>Loading logs...</div>
            ) : logs.length === 0 ? (
              <div className="text-sm text-gray-500">
                Add logs.
              </div>
            ) : (
              <div className="space-y-3">
                {logs.map((l) => (
                  <LogCard
                    key={l.id}
                    log={l}
                    onEdit={() => openEditLogModal(l)}
                    onDelete={() => deleteLog(l.id)}
                  />
                ))}
              </div>
            )}
          </section>

          {/* ---------- COMMENTS section ---------- */}
          <section className="mt-8">
            <h3 className="text-lg font-semibold mb-3">Comments</h3>

            <select
              className="border rounded px-2 py-1.5 text-sm mb-4"
              value={commentSort}
              onChange={(e) => {
                const val = e.target.value as "latest" | "oldest";
                setCommentSort(val);
                setComments((prev) =>
                  [...prev].sort((a, b) =>
                    val === "latest"
                      ? new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
                      : new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
                  )
                );
              }}
            >
              <option value="latest">Latest First</option>
              <option value="oldest">Oldest First</option>
            </select>

            {commentsLoading ? (
              <p className="text-sm text-gray-500 mb-2">Loading comments...</p>
            ) : comments.length === 0 ? (
              <p className="text-sm text-gray-500 mb-2">
                No comments.
              </p>
            ) : (
              <div className="space-y-3 mb-4">
                {comments.map((c) => (
                  <div key={c.id} className="border rounded-md p-3">
                    <div className="flex items-center gap-3 mb-2">
                      {c.user?.picture ? (
                        <img
                          src={c.user.picture}
                          className="w-8 h-8 rounded-full"
                          alt={c.user.username}
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-gray-200" />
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

            {/* New comment box */}
            <div className="space-y-2">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                className="w-full border rounded p-2"
                placeholder={user ? "Write a comment..." : "Login to comment"}
                disabled={!user}
              />

              <div className="flex items-center gap-2">
                <Button onClick={submitComment} disabled={!user}>
                  Post comment
                </Button>
              </div>
            </div>
          </section>



        </div>

        {/* Sidebar: Danger Zone */}
        <aside>

          <div className="mb-6">
            <h3 className="font-semibold mb-2">Project Card Preview</h3>
            <div
              onClick={() =>
                router.push(`/users/${usernameForDelete}/${project.slug}`)
              }
              className="cursor-pointer"
            >
              <ProjectCard
                key={project.id}
                title={form.title || project.title}
                description={form.description || project.description}
                slug={project.slug}
                thumbnail={form.thumbnail || project.thumbnail}
                public={form.public}
                username={project.username}
                upvotes={
                  typeof project.upvotes === "number"
                    ? project.upvotes
                    : project._count?.upvoteRecords ?? 0
                }
                createdAt={project.createdAt}
                domain={
                  domains.find((d) => d.id === form.domainId)?.name ||
                  project.domain?.name ||
                  null
                }
                tags={
                  form.tagsText
                    ? form.tagsText.split(",").map((t) => t.trim()).filter(Boolean)
                    : project.tags || []
                }
                isDashboard
              />
            </div>

          </div>


          <div className="rounded-md border p-4">
            <h4 className="text-sm font-semibold mb-2">Danger zone</h4>
            <p className="text-xs text-gray-500 mb-2">
              Delete this project permanently.
            </p>
            <div className="space-y-2">
              <Input
                placeholder="Type your username to confirm"
                value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
              />
              <Button variant="destructive" onClick={handleDelete}>
                Delete project
              </Button>
              <p className="text-xs text-gray-400">
                To confirm, type <strong>{usernameForDelete}</strong> exactly.
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* ---------- LOG Modal ---------- */}
      {isLogModalOpen && editingLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => {
              setIsLogModalOpen(false);
              setEditingLog(null);
            }}
          />
          <div className="relative bg-white rounded-lg p-6 w-full max-w-2xl z-10 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-lg font-semibold">
                {editingLog.id ? "Edit Log" : "New Log"}
              </h4>
              <button
                onClick={() => {
                  setIsLogModalOpen(false);
                  setEditingLog(null);
                }}
                className="p-2"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <Label className="mb-2">Log Title</Label>
                <Input
                  value={editingLog.title}
                  onChange={(e) =>
                    setEditingLog({ ...editingLog, title: e.target.value })
                  }
                />
              </div>

              <div>
                <Label className="mb-2">Log Status</Label>
                <div className="flex items-center gap-2 mt-1">
                  <button
                    className={`px-3 py-1 rounded ${editingLog.status === "ONGOING"
                      ? "bg-yellow-100"
                      : "bg-gray-100"
                      }`}
                    onClick={() =>
                      setEditingLog({ ...editingLog, status: "ONGOING" })
                    }
                  >
                    ONGOING
                  </button>
                  <button
                    className={`px-3 py-1 rounded ${editingLog.status === "COMPLETED"
                      ? "bg-green-100"
                      : "bg-gray-100"
                      }`}
                    onClick={() =>
                      setEditingLog({ ...editingLog, status: "COMPLETED" })
                    }
                  >
                    COMPLETED
                  </button>
                </div>
              </div>

              <div>
                <Label className="mb-2">Log Content</Label>
                <Textarea
                  value={editingLog.content}
                  onChange={(e) =>
                    setEditingLog({ ...editingLog, content: e.target.value })
                  }
                  rows={6}
                />
              </div>

              <div>
                <Label className="mb-2">Images (URLs)</Label>
                <div className="space-y-2">
                  {Array.isArray(editingLog.images) &&
                    editingLog.images.map((img, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <Input
                          value={img}
                          onChange={(e) => {
                            const newImgs = [...(editingLog.images || [])];
                            newImgs[idx] = e.target.value;
                            setEditingLog({ ...editingLog, images: newImgs });
                          }}
                        />
                        <button
                          onClick={() => {
                            const newImgs = [...(editingLog.images || [])];
                            newImgs.splice(idx, 1);
                            setEditingLog({ ...editingLog, images: newImgs });
                          }}
                          className="text-red-500 p-2"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}

                  <div>
                    <button
                      onClick={() =>
                        setEditingLog({
                          ...editingLog,
                          images: [...(editingLog.images || []), ""],
                        })
                      }
                      className="inline-flex items-center gap-2 text-blue-600"
                    >
                      <Plus className="w-4 h-4" /> Add image URL
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-3">
                <Button onClick={saveLog}>
                  <Check className="w-4 h-4" /> Save
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setIsLogModalOpen(false);
                    setEditingLog(null);
                  }}
                >
                  <X className="w-4 h-4" /> Cancel
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Log card component (internal to file) ---------- */
function LogCard({
  log,
  onEdit,
  onDelete,
}: {
  log: LogItem;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [expanded, setExpanded] = useState(false);

  const visibleImages = (log.images || []).slice(0, 3);
  const extraCount = (log.images || []).length - visibleImages.length;

  return (
    <div className="border rounded-md p-4 bg-white">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h4 className="font-semibold">{log.title}</h4>
            <span
              className={`text-xs px-2 py-1 rounded ${log.status === "ONGOING" ? "bg-yellow-100" : "bg-green-100"
                }`}
            >
              {log.status}
            </span>
          </div>
          <div className="text-sm text-gray-700 mt-2">
            {expanded
              ? log.content
              : log.content
                ? log.content.slice(0, 200) + (log.content.length > 200 ? "..." : "")
                : ""}
            {log.content && log.content.length > 200 && (
              <button
                onClick={() => setExpanded((s) => !s)}
                className="ml-2 text-sm text-blue-600"
              >
                {expanded ? "Show less" : "Show more"}
              </button>
            )}
          </div>
        </div>

        <div className="flex gap-2">
          <button onClick={onEdit} className="text-gray-600">
            <Edit3 className="w-4 h-4" />
          </button>
          <button onClick={onDelete} className="text-red-500">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* images row */}
      {visibleImages.length > 0 && (
        <div className="mt-3 flex items-center gap-2 overflow-x-auto">
          {visibleImages.map((u, i) => (
            <img
              key={i}
              src={u}
              alt={`img-${i}`}
              className="w-24 h-16 object-cover rounded"
            />
          ))}
          {extraCount > 0 && (
            <div className="w-24 h-16 flex items-center justify-center bg-gray-100 rounded text-sm">
              +{extraCount}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
