import { useEffect, useState } from "react";
import { apiRequest } from "../api/client";
import RichTextEditor from "../components/RichTextEditor";

const BLANK_CONTENT = {
  type: "doc",
  content: [{ type: "paragraph" }],
};
const CATEGORIES = [
  "Web",
  "Pwn",
  "Crypto",
  "Reverse",
  "Forensics",
  "Misc",
  "Infra",
];
const DIFFICULTIES = ["Easy", "Medium", "Hard", "Insane"];

const inputClass =
  "w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 transition focus:border-sky-400 focus:outline-none";

function slugFromTitle(value) {
  return value
    .toLowerCase()
    .trim()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function AdminPage() {
  const [posts, setPosts] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [summary, setSummary] = useState("");
  const [category, setCategory] = useState("Misc");
  const [difficulty, setDifficulty] = useState("Medium");
  const [tagsText, setTagsText] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [content, setContent] = useState(BLANK_CONTENT);
  const [editorKey, setEditorKey] = useState(0);
  const [statusMsg, setStatusMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function fetchPosts() {
      try {
        const data = await apiRequest("/posts?limit=200", { auth: true });
        if (active) setPosts(data);
      } catch (err) {
        if (active) setError(err.message);
      }
    }
    fetchPosts();
    return () => {
      active = false;
    };
  }, []);

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setSlug("");
    setSlugEdited(false);
    setSummary("");
    setCategory("Misc");
    setDifficulty("Medium");
    setTagsText("");
    setIsPublished(true);
    setContent(BLANK_CONTENT);
    setEditorKey((k) => k + 1);
  }

  function startEdit(post) {
    setEditingId(post.id);
    setTitle(post.title);
    setSlug(post.slug);
    setSlugEdited(false);
    setSummary(post.summary || "");
    setCategory(post.category || "Misc");
    setDifficulty(post.difficulty || "Medium");
    setTagsText((post.tags || []).join(", "));
    setIsPublished(post.is_published ?? true);
    setContent(post.content || BLANK_CONTENT);
    setEditorKey((k) => k + 1);
    setStatusMsg("");
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setStatusMsg("");

    const payload = {
      title: title.trim(),
      slug: slug.trim().toLowerCase(),
      summary: summary.trim() || null,
      content,
      category,
      difficulty,
      tags: [
        ...new Set(
          tagsText
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean),
        ),
      ],
      is_published: isPublished,
    };

    try {
      if (editingId) {
        await apiRequest(`/posts/${editingId}`, {
          method: "PATCH",
          body: payload,
          auth: true,
        });
        setStatusMsg("Write-up updated.");
      } else {
        await apiRequest("/posts", {
          method: "POST",
          body: payload,
          auth: true,
        });
        setStatusMsg(isPublished ? "Write-up published." : "Draft saved.");
      }
      resetForm();
      const data = await apiRequest("/posts?limit=200", { auth: true });
      setPosts(data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(postId) {
    setError("");
    setStatusMsg("");
    try {
      await apiRequest(`/posts/${postId}`, {
        method: "DELETE",
        auth: true,
      });
      if (editingId === postId) {
        resetForm();
      }
      setStatusMsg("Write-up deleted.");
      const data = await apiRequest("/posts?limit=200", { auth: true });
      setPosts(data);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 pb-14 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-slate-50">
        Admin Write-Up Manager
      </h1>

      {statusMsg && (
        <p className="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-950/40 px-3.5 py-2.5 text-sm text-emerald-300">
          {statusMsg}
        </p>
      )}
      {error && (
        <p className="mt-4 rounded-lg border border-rose-500/30 bg-rose-950/40 px-3.5 py-2.5 text-sm text-rose-300">
          {error}
        </p>
      )}

      <form
        onSubmit={handleSubmit}
        className="mt-5 mb-10 grid gap-3.5 rounded-xl border border-slate-800 bg-slate-900/80 p-6"
      >
        <input
          type="text"
          placeholder="Write-up Title"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (!slugEdited) setSlug(slugFromTitle(e.target.value));
          }}
          className={inputClass}
          required
        />
        <input
          type="text"
          placeholder="Slug (e.g. htb-lame-writeup)"
          value={slug}
          onChange={(e) => {
            setSlug(e.target.value);
            setSlugEdited(true);
          }}
          className={inputClass}
          required
        />
        <input
          type="text"
          placeholder="Short summary (optional)"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          className={inputClass}
        />

        <div className="grid gap-3.5 sm:grid-cols-2">
          <label className="block text-sm text-slate-300">
            Category
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={`${inputClass} mt-1.5`}
            >
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm text-slate-300">
            Difficulty
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className={`${inputClass} mt-1.5`}
            >
              {DIFFICULTIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
        </div>

        <input
          type="text"
          placeholder="Tags (comma-separated)"
          value={tagsText}
          onChange={(e) => setTagsText(e.target.value)}
          className={inputClass}
        />

        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-300">
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(e) => setIsPublished(e.target.checked)}
            className="h-4 w-4 rounded border-slate-700 bg-slate-950 accent-sky-400"
          />
          Published (turn off to save as a draft)
        </label>

        <RichTextEditor
          value={content}
          onChange={setContent}
          editable={true}
          resetKey={editorKey}
        />

        <div className="mt-1 flex flex-wrap gap-2.5">
          <button
            type="submit"
            className="cursor-pointer rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
          >
            {editingId ? "Save Changes" : "Publish Write-Up"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-700"
            >
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      <h2 className="text-xl font-semibold tracking-tight text-slate-100">
        Existing Write-Ups
      </h2>
      <div className="mt-3.5 grid gap-3">
        {posts.map((post) => (
          <div
            key={post.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/75 px-4 py-3.5"
          >
            <div>
              <strong className="text-sm font-semibold text-slate-100">
                {post.title}
              </strong>{" "}
              <small className="font-mono text-xs text-slate-400">
                ({post.slug})
              </small>
              {!post.is_published && (
                <span className="ml-2 rounded border border-amber-500/30 bg-amber-950/40 px-2 py-0.5 font-mono text-xs text-amber-300">
                  Draft
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => startEdit(post)}
                className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-sky-500/40 hover:bg-slate-700"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => handleDelete(post.id)}
                className="cursor-pointer rounded-lg border border-rose-500/30 bg-rose-950/40 px-3 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-900/50"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
