// app/profile/page.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useKindeBrowserClient } from "@kinde-oss/kinde-auth-nextjs";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";

import { Edit3, Check, X, Plus, Trash2 } from "lucide-react";

type LinkItem = { id: string; name: string; url: string };

function formatDate(iso?: string | null) {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, { month: "short", year: "numeric" }); // e.g. "Mar 2024"
  } catch {
    return "";
  }
}

export default function ProfilePage() {
  const { user: kUser, isLoading: kindeLoading } = useKindeBrowserClient();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [serverUser, setServerUser] = useState<any | null>(null);

  // Form state mirrors serverUser, used while editing
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [picture, setPicture] = useState("");
  const [links, setLinks] = useState<LinkItem[]>([]); // array representation for UI
  const [createdAt, setCreatedAt] = useState<string | null>(null);

  // Editing flags per section
  const [editingUsername, setEditingUsername] = useState(false);
  const [editingBio, setEditingBio] = useState(false);
  const [editingPicture, setEditingPicture] = useState(false);
  const [editingLinkId, setEditingLinkId] = useState<string | null>(null); // link id being edited
  const [addingNewLink, setAddingNewLink] = useState(false);

  // Validation / helper state
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  // Load user from your API
  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch("/api/user/me");
        const j = await res.json();
        const u = j.user || j; // your route sometimes returns { user } or minimal object
        if (!mounted) return;

        setServerUser(u);
        setUsername(u.username || (kUser?.email?.split("@")[0] ?? ""));
        setBio(u.bio ?? "");
        setPicture(u.picture ?? kUser?.picture ?? "");
        setLinks(
          u.links && typeof u.links === "object"
            ? Object.entries(u.links).map(([k, v], i) => ({ id: String(i), name: k, url: String(v) }))
            : []
        );
        setCreatedAt(u.createdAt ?? null);
      } catch (err) {
        console.error("Failed to fetch user:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [kUser]);

  // Debounced username availability check
  useEffect(() => {
    if (!editingUsername) {
      setUsernameAvailable(null);
      return;
    }
    if (!username || username.trim().length === 0) {
      setUsernameAvailable(null);
      return;
    }
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/check-username?username=${encodeURIComponent(username.trim())}`);
        const j = await res.json();
        // If the serverUser has this username, it's available for them
        if (serverUser && serverUser.username === username.trim()) {
          setUsernameAvailable(true);
        } else {
          setUsernameAvailable(!!j.available);
        }
      } catch {
        setUsernameAvailable(null);
      }
    }, 450);
    return () => clearTimeout(t);
  }, [username, editingUsername, serverUser]);

  // Helpers to update links array
  function addBlankLink() {
    setLinks((s) => [...s, { id: Date.now().toString(), name: "", url: "" }]);
    setAddingNewLink(true);
    setEditingLinkId(String(Date.now())); // focus that new link if desired
  }
  function removeLink(id: string) {
    setLinks((s) => s.filter((l) => l.id !== id));
    // if we were editing that link, exit edit
    if (editingLinkId === id) setEditingLinkId(null);
  }
  function updateLinkField(id: string, key: "name" | "url", value: string) {
    setLinks((s) => s.map((l) => (l.id === id ? { ...l, [key]: value } : l)));
  }

  // Generic PATCH helper for profile fields
  async function patchProfile(patch: Partial<{ username: string; bio: string | null; picture: string | null; links: Record<string, string> | null }>) {
    setBusy(true);
    try {
      const res = await fetch("/api/user/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Failed to save");
      // update local UI with returned user if present
      const updated = j.user || j;
      // ensure consistent update
      setServerUser(updated);
      setUsername(updated.username ?? username);
      setBio(updated.bio ?? "");
      setPicture(updated.picture ?? "");
      setLinks(
        updated.links && typeof updated.links === "object"
          ? Object.entries(updated.links).map(([k, v], i) => ({ id: String(i), name: k, url: String(v) }))
          : []
      );
      setCreatedAt(updated.createdAt ?? createdAt);
      // reflect globally via router refresh as well
      router.refresh();
      return true;
    } catch (err: any) {
      alert(err?.message || "Failed to save");
      return false;
    } finally {
      setBusy(false);
    }
  }

  // Save handlers for each section
  async function saveUsername() {
    const trimmed = username.trim();
    if (!trimmed) return alert("Username cannot be empty");
    if (usernameAvailable === false) return alert("Username is taken");
    const ok = await patchProfile({ username: trimmed });
    if (ok) setEditingUsername(false);
  }

  async function saveBio() {
    const ok = await patchProfile({ bio: bio.trim() || null });
    if (ok) setEditingBio(false);
  }

  async function savePicture() {
    const url = picture?.trim() || null;
    const ok = await patchProfile({ picture: url });
    if (ok) setEditingPicture(false);
  }

  async function saveLink(id: string) {
    const item = links.find((l) => l.id === id);
    if (!item) return;
    if (!item.name.trim() || !item.url.trim()) {
      // if empty and it was a newly added link, remove it
      if (addingNewLink && (item.name.trim() === "" && item.url.trim() === "")) {
        removeLink(id);
        setAddingNewLink(false);
        setEditingLinkId(null);
        return;
      }
      return alert("Both name and url are required for a link");
    }
    // convert links array to object
    const linksObj: Record<string, string> = {};
    links.forEach((l) => {
      if (l.name.trim() && l.url.trim()) linksObj[l.name.trim()] = l.url.trim();
    });
    const ok = await patchProfile({ links: Object.keys(linksObj).length ? linksObj : null });
    if (ok) {
      setEditingLinkId(null);
      setAddingNewLink(false);
    }
  }

  async function deleteLinkConfirm(id: string) {
    // remove from UI then persist
    removeLink(id);
    const linksObj: Record<string, string> = {};
    links.forEach((l) => {
      if (l.id !== id && l.name.trim() && l.url.trim()) linksObj[l.name.trim()] = l.url.trim();
    });
    await patchProfile({ links: Object.keys(linksObj).length ? linksObj : null });
  }

  // Cancel handlers to revert local changes to serverUser
  function cancelUsername() {
    setUsername(serverUser?.username ?? "");
    setEditingUsername(false);
  }
  function cancelBio() {
    setBio(serverUser?.bio ?? "");
    setEditingBio(false);
  }
  function cancelPicture() {
    setPicture(serverUser?.picture ?? "");
    setEditingPicture(false);
  }
  function cancelEditLink(id: string) {
    // revert to server state
    setLinks(
      serverUser?.links && typeof serverUser.links === "object"
        ? Object.entries(serverUser.links).map(([k, v], i) => ({ id: String(i), name: k, url: String(v) }))
        : []
    );
    setEditingLinkId(null);
    setAddingNewLink(false);
  }

  // Derived values
  const displayedUsername = serverUser?.username ?? username;
  const displayName = serverUser?.name ?? kUser?.given_name ?? displayedUsername;
  const avatarUrl = picture || serverUser?.picture || kUser?.picture;

  // Loading state
  if (kindeLoading || loading) {
    return <div className="p-8">Loading...</div>;
  }

  if (!kUser) {
    return <div className="p-8">Please log in to edit your profile.</div>;
  }

  return (
    <main className="max-w-4xl mx-auto p-8">
      <div className="flex flex-col items-center">
        <div className="relative">
          {avatarUrl ? (
            <img src={avatarUrl} alt={displayName} className="w-32 h-32 rounded-full object-cover border" />
          ) : (
            <div className="w-32 h-32 rounded-full bg-gray-200 flex items-center justify-center text-2xl font-semibold border">
              {displayedUsername?.slice(0, 1).toUpperCase()}
            </div>
          )}
          <button
            className="absolute right-0 bottom-0 bg-white rounded-full p-2 shadow-sm hover:bg-gray-50"
            title="Edit picture URL"
            onClick={() => setEditingPicture(true)}
          >
            <Edit3 className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-4 text-center">
          <div className="text-2xl font-semibold">{displayName}</div>

          {/* inline editable username */}
          <div className="flex items-center justify-center gap-3 mt-1">
            {!editingUsername ? (
              <>
                <div className="text-sm text-gray-600">@{displayedUsername}</div>
                <button onClick={() => setEditingUsername(true)} className="text-sm text-gray-500 hover:text-gray-700">
                  <Edit3 className="w-4 h-4 inline" />
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="text-sm"
                  placeholder="username"
                />
                <Button size="sm" onClick={saveUsername} disabled={busy || usernameAvailable === false}>
                  <Check className="w-4 h-4" />
                </Button>
                <Button variant="secondary" size="sm" onClick={cancelUsername} disabled={busy}>
                  <X className="w-4 h-4" />
                </Button>
                {usernameAvailable === true && <div className="text-xs text-green-600 ml-2">Available</div>}
                {usernameAvailable === false && <div className="text-xs text-red-600 ml-2">Taken</div>}
              </div>
            )}
          </div>

          {/* joined date */}
          {createdAt && <div className="text-xs text-gray-500 mt-1">Joined {formatDate(createdAt)}</div>}
        </div>

        {/* main card containing sections */}
        <div className="w-full mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* left column (labels) */}
          <div className="md:col-span-1 space-y-6">
            <div>
              <h3 className="text-lg font-semibold">Profile</h3>
              <p className="text-sm text-gray-500 mt-1">Public information shown on your profile</p>
            </div>
            <div>
              <h4 className="text-sm font-medium">About</h4>
              <p className="text-xs text-gray-500">Write about yourself</p>
            </div>
            <div>
              <h4 className="text-sm font-medium">Links</h4>
              <p className="text-xs text-gray-500">Add links like GitHub, Website, etc.</p>
            </div>
          </div>

          {/* right column (content) */}
          <div className="md:col-span-2 space-y-6">
            {/* Picture editor inline */}
            {editingPicture && (
              <Card>
                <CardContent>
                  <div className="flex items-start gap-4">
                    <div className="w-32">
                      {avatarUrl ? (
                        <img src={avatarUrl} alt="avatar" className="w-32 h-32 rounded-full object-cover border" />
                      ) : (
                        <div className="w-32 h-32 rounded-full bg-gray-200 flex items-center justify-center text-2xl font-semibold border">
                          {displayedUsername?.slice(0, 1).toUpperCase()}
                        </div>
                      )}
                    </div>

                    <div className="flex-1">
                      <Label>Picture URL</Label>
                      <Input value={picture} onChange={(e) => setPicture(e.target.value)} placeholder="https://..." />
                      <div className="flex gap-2 mt-3">
                        <Button onClick={savePicture} disabled={busy}><Check className="w-4 h-4" /></Button>
                        <Button variant="secondary" onClick={cancelPicture}><X className="w-4 h-4" /></Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Bio section */}
            <Card>
              <CardContent>
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-sm font-medium">Bio</h4>
                    <p className="text-xs text-gray-500">A short description about you</p>
                  </div>

                  <div>
                    {!editingBio ? (
                      <button onClick={() => setEditingBio(true)} className="text-gray-500 hover:text-gray-700">
                        <Edit3 className="w-4 h-4" />
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="mt-3">
                  {!editingBio ? (
                    <div className="whitespace-pre-wrap text-sm text-gray-700">{bio || <span className="text-gray-400">No bio yet.</span>}</div>
                  ) : (
                    <div className="space-y-2">
                      <Textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={5} />
                      <div className="flex gap-2">
                        <Button onClick={saveBio} disabled={busy}><Check className="w-4 h-4" /></Button>
                        <Button variant="secondary" onClick={cancelBio}><X className="w-4 h-4" /></Button>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Links section */}
            <Card>
              <CardContent>
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-sm font-medium">Links</h4>
                    <p className="text-xs text-gray-500">Public links shown on your profile</p>
                  </div>
                  <div>
                    <button onClick={addBlankLink} className="flex items-center gap-1 text-sm text-blue-600 hover:underline">
                      <Plus className="w-4 h-4" /> Add link
                    </button>
                  </div>
                </div>

                <div className="mt-3 space-y-3">
                  {links.length === 0 && <div className="text-sm text-gray-500">No links added.</div>}

                  {links.map((l) => {
                    const isEditing = editingLinkId === l.id;
                    return (
                      <div key={l.id} className="flex items-center justify-between gap-4">
                        {!isEditing ? (
                          <div className="flex-1">
                            <div className="text-sm font-medium">{l.name || <span className="text-gray-400">Unnamed</span>}</div>
                            <a href={l.url || "#"} target="_blank" rel="noreferrer" className="text-xs text-blue-600">
                              {l.url || "No URL"}
                            </a>
                          </div>
                        ) : (
                          <div className="flex-1 grid grid-cols-12 gap-2">
                            <Input
                              value={l.name}
                              onChange={(e) => updateLinkField(l.id, "name", e.target.value)}
                              className="col-span-4"
                              placeholder="Name (GitHub)"
                            />
                            <Input
                              value={l.url}
                              onChange={(e) => updateLinkField(l.id, "url", e.target.value)}
                              className="col-span-7"
                              placeholder="https://..."
                            />
                          </div>
                        )}

                        <div className="flex items-center gap-2">
                          {!isEditing ? (
                            <>
                              <button onClick={() => setEditingLinkId(l.id)} className="text-gray-500 hover:text-gray-700">
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button onClick={() => deleteLinkConfirm(l.id)} className="text-red-500 hover:text-red-700">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          ) : (
                            <>
                              <Button size="sm" onClick={() => saveLink(l.id)} disabled={busy}>
                                <Check className="w-4 h-4" />
                              </Button>
                              <Button variant="secondary" size="sm" onClick={() => cancelEditLink(l.id)} disabled={busy}>
                                <X className="w-4 h-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </main>
  );
}
