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
    <main style={{ maxWidth: 900, margin: "0 auto", padding: "0 20px" }}>
      <h1>Admin Write-Up Manager</h1>
      {statusMsg && <p style={{ color: "seagreen" }}>{statusMsg}</p>}
      {error && <p style={{ color: "crimson" }}>{error}</p>}

      <form
        onSubmit={handleSubmit}
        style={{ display: "grid", gap: 12, marginBottom: 40 }}
      >
        <input
          type="text"
          placeholder="Write-up Title"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (!slugEdited) setSlug(slugFromTitle(e.target.value));
          }}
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
          required
        />
        <input
          type="text"
          placeholder="Short summary (optional)"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />
        <label>
          Category
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label>
          Difficulty
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
          >
            {DIFFICULTIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <input
          type="text"
          placeholder="Tags (comma-separated)"
          value={tagsText}
          onChange={(e) => setTagsText(e.target.value)}
        />
        <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(e) => setIsPublished(e.target.checked)}
          />
          Published (turn off to save as a draft)
        </label>

        <RichTextEditor
          value={content}
          onChange={setContent}
          editable={true}
          resetKey={editorKey}
        />

        <div style={{ display: "flex", gap: 8 }}>
          <button type="submit">
            {editingId ? "Save Changes" : "Publish Write-Up"}
          </button>
          {editingId && (
            <button type="button" onClick={resetForm}>
              Cancel Edit
            </button>
          )}
        </div>
      </form>

      <h2>Existing Write-Ups</h2>
      <div style={{ display: "grid", gap: 10 }}>
        {posts.map((post) => (
          <div
            key={post.id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              border: "1px solid #e2e8f0",
              padding: 12,
            }}
          >
            <div>
              <strong>{post.title}</strong> <small>({post.slug})</small>
              {!post.is_published && <small> · Draft</small>}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" onClick={() => startEdit(post)}>
                Edit
              </button>
              <button type="button" onClick={() => handleDelete(post.id)}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
