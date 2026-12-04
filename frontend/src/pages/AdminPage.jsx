import { useEffect, useState } from "react";
import { apiRequest } from "../api";
import RichTextEditor from "../components/RichTextEditor";

const BLANK_CONTENT = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

export default function AdminPage() {
  const [posts, setPosts] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState(BLANK_CONTENT);
  const [editorKey, setEditorKey] = useState(0);
  const [statusMsg, setStatusMsg] = useState("");
  const [error, setError] = useState("");

  async function fetchPosts() {
    const data = await apiRequest("/posts");
    setPosts(data);
  }

  useEffect(() => {
    fetchPosts().catch((err) => setError(err.message));
  }, []);

  function resetForm() {
    setEditingId(null);
    setTitle("");
    setSlug("");
    setSummary("");
    setContent(BLANK_CONTENT);
    setEditorKey((k) => k + 1);
  }

  function startEdit(post) {
    setEditingId(post.id);
    setTitle(post.title);
    setSlug(post.slug);
    setSummary(post.summary || "");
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
        setStatusMsg("Write-up published.");
      }
      resetForm();
      await fetchPosts();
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
      await fetchPosts();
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
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        <input
          type="text"
          placeholder="Slug (e.g. htb-lame-writeup)"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          required
        />
        <input
          type="text"
          placeholder="Short summary (optional)"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />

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
