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
import ProjectCard from "@/app/components/general/ProjectCard";
import { Edit3, Trash2, Plus, Check, X } from "lucide-react";

type LinkItem = { id: string; name: string; url: string };
type LogItem = { id: string; title: string; content: string; status: "ONGOING" | "COMPLETED"; images: string[]; createdAt: string };
type Domain = { id: string; name: string };


export default function DashboardProjectPage(props: { params: any }) {
  // Next 15 params unwrapping
  const { slug } = React.use(props.params) as { slug: string };

  const { user, isLoading } = useKindeBrowserClient();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [project, setProject] = useState<any | null>(null);

  const [form, setForm] = useState({
    title: "",
    description: "",
    thumbnail: "",
    domain: "",
    tagsText: "",
    public: true,
    linksArray: [] as LinkItem[],
    domainId: null as string | null, // ✅ domainId in form
  });

  const [domains, setDomains] = useState<Domain[]>([]); // ✅
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [usernameForDelete, setUsernameForDelete] = useState<string | null>(null);

  // Logs state
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [logsLoading, setLogsLoading] = useState(true);

  // Modal for log create/edit
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<LogItem | null>(null);

  useEffect(() => {
    if (!user) return;
    fetchProject();
    fetchUserForDelete();
    fetchLogs();
    fetchDomains();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, slug]);

  // Helpers
  function setField<K extends keyof typeof form>(k: K, v: typeof form[K]) {
    setForm((s) => ({ ...s, [k]: v }));
  }

  async function fetchDomains() {
    const res = await fetch("/api/domains");
    const j = await res.json();
    setDomains(j.domains || []);
  }

  async function fetchProject() {
    setLoading(true);
    const res = await fetch(`/api/projects/${encodeURIComponent(slug)}`);
    const j = await res.json();
    if (!res.ok) {
      alert(j.error || "Could not load project");
      setLoading(false);
      return;
    }
    // API returns project object (server route used by you)
    setProject(j);
    setForm({
      title: j.title || "",
      description: j.description || "",
      thumbnail: j.thumbnail || "",
      domain: j.domain || "",
      tagsText: Array.isArray(j.tags) ? j.tags.join(", ") : "",
      public: !!j.public,
      linksArray: j.links && typeof j.links === "object"
        ? Object.entries(j.links).map(([k, v], i) => ({ id: String(i), name: k, url: String(v) }))
        : [],
      domainId: j.domain?.id ?? null, // ✅ preselect
    });
    setLoading(false);
  }

  async function fetchUserForDelete() {
    const res = await fetch("/api/user/me");
    const j = await res.json();
    const u = j.user || j;
    setUsernameForDelete(u.username || null);
  }

  // ---------- LINKS helpers (no JSON) ----------
  function addLink() {
    setForm((s) => ({ ...s, linksArray: [...s.linksArray, { id: Date.now().toString(), name: "", url: "" }] }));
  }
  function updateLink(id: string, key: "name" | "url", value: string) {
    setForm((s) => ({ ...s, linksArray: s.linksArray.map((l) => (l.id === id ? { ...l, [key]: value } : l)) }));
  }
  function removeLink(id: string) {
    setForm((s) => ({ ...s, linksArray: s.linksArray.filter((l) => l.id !== id) }));
  }

  // ---------- PROJECT save / delete ----------
  async function handleSave() {
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description,
        thumbnail: form.thumbnail || null,
        tags: form.tagsText.split(",").map((t) => t.trim()).filter(Boolean),
        public: form.public,
        links: form.linksArray.reduce<Record<string, string>>((acc, l) => {
          if (l.name.trim() && l.url.trim()) acc[l.name.trim()] = l.url.trim();
          return acc;
        }, {}),
        domainId: form.domainId, // ✅ send domainId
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
        alert("Project updated");
      }
    } catch (err: any) {
      alert(err.message || "Error saving project");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!usernameForDelete) return alert("Could not confirm username");
    if (deleteConfirm !== usernameForDelete) return alert("Typed username does not match");
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(slug)}`, { method: "DELETE" });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed to delete");
      router.push("/dashboard");
    } catch (err: any) {
      alert(err.message || "Error deleting project");
    }
  }

  // ---------- LOGS: fetch/create/edit/delete ----------
  async function fetchLogs() {
    setLogsLoading(true);
    try {
      // We store project id in project.id; your GET /api/projects/[slug] earlier should return id
      const projectId = project?.id;
      if (!projectId) {
        // If project not loaded yet, try to fetch logs after project loads
        setLogs([]);
        setLogsLoading(false);
        return;
      }
      const res = await fetch(`/api/logs/byProject/${encodeURIComponent(projectId)}`);
      const j = await res.json();
      if (!res.ok) {
        console.error(j.error);
        setLogs([]);
      } else {
        setLogs((j.logs || []) as LogItem[]);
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
    setEditingLog({ id: "", title: "", content: "", status: "ONGOING", images: [], createdAt: new Date().toISOString() });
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
        const res = await fetch(`/api/logs/byProject/${encodeURIComponent(projectId)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const j = await res.json();
        if (!res.ok) throw new Error(j.error || "Failed to create log");
      } else {
        // update
        const res = await fetch(`/api/logs/byId/${encodeURIComponent(editingLog.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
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
      const res = await fetch(`/api/logs/byId/${encodeURIComponent(id)}`, { method: "DELETE" });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed to delete log");
      await fetchLogs();
    } catch (err: any) {
      alert(err.message || "Failed to delete log");
    }
  }

  // ---------- UI helpers ----------
  function truncatedContent(content: string, expanded: boolean) {
    if (expanded) return content;
    // simple 2-line truncation approx: show first 200 chars
    if (content.length <= 200) return content;
    return content.slice(0, 200) + "...";
  }

  // When project changes (id), fetch logs
  useEffect(() => {
    if (project?.id) fetchLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project?.id]);

  if (isLoading || loading) return <p className="p-8">Loading...</p>;
  if (!user) return <p className="p-8">Please log in to view this page.</p>;
  if (!project) return <p className="p-8">Project not found</p>;

  return (
    <div className="max-w-5xl mx-auto p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold">{project.title}</h1>
        <div className="flex items-center gap-2">
          <Button onClick={() => router.back()}>Back</Button>
          <Button onClick={() => setForm((s) => ({ ...s })) /* no-op keeps UI stable */ }>Refresh</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          {/* preview */}
          <div>
            {project.thumbnail ? (
              <img src={project.thumbnail} alt={project.title} className="w-full h-64 object-cover rounded-md mb-4" />
            ) : (
              <div className="w-full h-64 bg-gray-100 rounded-md mb-4 flex items-center justify-center">
                <span className="text-xl font-semibold">{project.slug}</span>
              </div>
            )}

            <p className="text-gray-700 mb-2">{project.description}</p>

            <div className="flex items-center gap-2 mb-3">
              {project.tags?.map((t: string) => (
                <span key={t} className="text-xs px-2 py-1 bg-gray-100 rounded">{t}</span>
              ))}
            </div>

            {/* Links */}
            <div className="mb-4">
              <h4 className="font-medium mb-2">Links</h4>
              <div className="flex flex-wrap gap-2">
                {(form.linksArray.length ? form.linksArray : []).map((l) => (
                  <a key={l.id} href={l.url || "#"} target="_blank" rel="noreferrer" className="text-sm px-2 py-1 bg-gray-100 rounded">
                    {l.name || "Unnamed"}
                  </a>
                ))}
                {(!form.linksArray || form.linksArray.length === 0) && <div className="text-sm text-gray-500">No links yet</div>}
              </div>
            </div>
          </div>

          {/* Edit form */}
          <div className="p-4 border rounded-md bg-white space-y-4">
            <h3 className="text-lg font-semibold">Edit project</h3>

            <div>
              <Label>Title</Label>
              <Input value={form.title} onChange={(e) => setField("title", e.target.value)} />
            </div>

            <div>
              <Label>Description</Label>
              <Textarea value={form.description} onChange={(e) => setField("description", e.target.value)} />
            </div>

            <div>
              <Label>Thumbnail URL</Label>
              <Input value={form.thumbnail} onChange={(e) => setField("thumbnail", e.target.value)} />
            </div>

             {/* ✅ Domain pills */}
            <div>
              <Label>Domain</Label>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 mt-2">
                {domains.map((d) => {
                  const active = form.domainId === d.id;
                  return (
                    <button
                      type="button"
                      key={d.id}
                      onClick={() => setField("domainId", d.id)}
                      className={`px-3 py-1 rounded-full border text-sm ${
                        active ? "bg-blue-600 text-white border-blue-600" : "bg-white"
                      }`}
                    >
                      {d.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <Label>Tags (comma separated)</Label>
              <Input value={form.tagsText} onChange={(e) => setField("tagsText", e.target.value)} />
            </div>

            <div className="flex items-center gap-2">
              <Switch checked={form.public} onCheckedChange={(c) => setField("public", c as boolean)} />
              <Label>{form.public ? "Public" : "Private"}</Label>
            </div>

            {/* Links editor */}
            <div>
              <Label>Links</Label>
              <div className="space-y-2">
                {form.linksArray.map((l) => (
                  <div key={l.id} className="flex gap-2">
                    <Input placeholder="Name" value={l.name} onChange={(e) => updateLink(l.id, "name", e.target.value)} />
                    <Input placeholder="https://..." value={l.url} onChange={(e) => updateLink(l.id, "url", e.target.value)} />
                    <button onClick={() => removeLink(l.id)} className="text-red-500 p-2"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ))}

                <div>
                  <button onClick={addLink} className="inline-flex items-center gap-2 text-blue-600 hover:underline">
                    <Plus className="w-4 h-4" /> Add link
                  </button>
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <Button onClick={handleSave} disabled={saving}>{saving ? "Saving..." : "Save changes"}</Button>
              <Button variant="secondary" onClick={() => fetchProject()}>Cancel</Button>
            </div>
          </div>

          {/* ---------- LOGS section ---------- */}
          <div className="mt-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold">Logs</h3>
              <div>
                <Button onClick={openNewLogModal}><Plus className="w-4 h-4" /> Add log</Button>
              </div>
            </div>

            {logsLoading ? (
              <div>Loading logs...</div>
            ) : logs.length === 0 ? (
              <div className="text-sm text-gray-500">No logs yet.</div>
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
          </div>
        </div>

        {/* Sidebar */}
        <aside>
          <div className="mb-4">
            <h3 className="font-semibold">Project Card</h3>
            <div className="mt-2">
              <ProjectCard
                title={form.title || project.title}
                description={form.description || project.description}
                slug={project.slug}
                thumbnail={form.thumbnail || project.thumbnail}
                public={form.public}
                isDashboard
              />
            </div>
          </div>

          <div className="mt-6 border-t pt-4">
            <h4 className="text-sm font-semibold mb-2">Danger zone</h4>
            <p className="text-xs text-gray-500 mb-2">Delete this project permanently.</p>
            <div className="space-y-2">
              <Input placeholder="Type your username to confirm" value={deleteConfirm} onChange={(e) => setDeleteConfirm(e.target.value)} />
              <Button variant="destructive" onClick={handleDelete}>Delete project</Button>
              <p className="text-xs text-gray-400">To confirm, type <strong>{usernameForDelete}</strong> exactly.</p>
            </div>
          </div>
        </aside>
      </div>

      {/* ---------- LOG Modal (simple overlay dialog) ---------- */}
      {isLogModalOpen && editingLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => { setIsLogModalOpen(false); setEditingLog(null); }} />
          <div className="relative bg-white rounded-lg p-6 w-full max-w-2xl z-10 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-lg font-semibold">{editingLog.id ? "Edit Log" : "New Log"}</h4>
              <button onClick={() => { setIsLogModalOpen(false); setEditingLog(null); }} className="p-2"><X className="w-4 h-4" /></button>
            </div>

            <div className="space-y-3">
              <div>
                <Label>Title</Label>
                <Input value={editingLog.title} onChange={(e) => setEditingLog({ ...editingLog, title: e.target.value })} />
              </div>

              <div>
                <Label>Status</Label>
                <div className="flex items-center gap-2 mt-1">
                  <button className={`px-3 py-1 rounded ${editingLog.status === "ONGOING" ? "bg-blue-100" : "bg-gray-100"}`} onClick={() => setEditingLog({ ...editingLog, status: "ONGOING" })}>ONGOING</button>
                  <button className={`px-3 py-1 rounded ${editingLog.status === "COMPLETED" ? "bg-blue-100" : "bg-gray-100"}`} onClick={() => setEditingLog({ ...editingLog, status: "COMPLETED" })}>COMPLETED</button>
                </div>
              </div>

              <div>
                <Label>Content</Label>
                <Textarea value={editingLog.content} onChange={(e) => setEditingLog({ ...editingLog, content: e.target.value })} rows={6} />
              </div>

              <div>
                <Label>Images (URLs)</Label>
                <div className="space-y-2">
                  {Array.isArray(editingLog.images) && editingLog.images.map((img, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <Input value={img} onChange={(e) => {
                        const newImgs = [...(editingLog.images || [])];
                        newImgs[idx] = e.target.value;
                        setEditingLog({ ...editingLog, images: newImgs });
                      }} />
                      <button onClick={() => {
                        const newImgs = [...(editingLog.images || [])];
                        newImgs.splice(idx, 1);
                        setEditingLog({ ...editingLog, images: newImgs });
                      }} className="text-red-500 p-2"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  ))}

                  <div>
                    <button onClick={() => setEditingLog({ ...editingLog, images: [...(editingLog.images || []), ""] })} className="inline-flex items-center gap-2 text-blue-600">
                      <Plus className="w-4 h-4" /> Add image URL
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-3">
                <Button onClick={saveLog}><Check className="w-4 h-4" /> Save</Button>
                <Button variant="secondary" onClick={() => { setIsLogModalOpen(false); setEditingLog(null); }}><X className="w-4 h-4" /> Cancel</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Log card component (internal to file) ---------- */
function LogCard({ log, onEdit, onDelete }: { log: LogItem; onEdit: () => void; onDelete: () => void }) {
  const [expanded, setExpanded] = useState(false);

  const visibleImages = (log.images || []).slice(0, 3);
  const extraCount = (log.images || []).length - visibleImages.length;

  return (
    <div className="border rounded-md p-4 bg-white">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h4 className="font-semibold">{log.title}</h4>
            <span className={`text-xs px-2 py-1 rounded ${log.status === "ONGOING" ? "bg-yellow-100" : "bg-green-100"}`}>
              {log.status}
            </span>
          </div>
          <div className="text-sm text-gray-700 mt-2">
            {truncatedContentText(log.content, expanded)}
            {log.content.length > 200 && (
              <button onClick={() => setExpanded((s) => !s)} className="ml-2 text-sm text-blue-600">
                {expanded ? "Show less" : "Show more"}
              </button>
            )}
          </div>
        </div>

        <div className="flex gap-2">
          <button onClick={onEdit} className="text-gray-600"><Edit3 className="w-4 h-4" /></button>
          <button onClick={onDelete} className="text-red-500"><Trash2 className="w-4 h-4" /></button>
        </div>
      </div>

      {/* images row */}
      {visibleImages.length > 0 && (
        <div className="mt-3 flex items-center gap-2 overflow-x-auto">
          {visibleImages.map((u, i) => (
            <img key={i} src={u} alt={`img-${i}`} className="w-24 h-16 object-cover rounded" />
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

function truncatedContentText(content: string, expanded: boolean) {
  if (expanded) return content;
  if (!content) return "";
  if (content.length <= 200) return content;
  return content.slice(0, 200) + "...";
}
