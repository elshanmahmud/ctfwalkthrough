import { useEffect, useState } from "react";
import { Link } from "react-router";
import { apiRequest } from "../api";

export default function HomePage() {
  const [posts, setPosts] = useState([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function loadPosts(searchTerm = "") {
    setLoading(true);
    setError("");
    try {
      const trimmed = searchTerm.trim();
      const endpoint = trimmed
        ? `/posts/search?q=${encodeURIComponent(trimmed)}`
        : "/posts";
      const data = await apiRequest(endpoint);
      setPosts(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPosts();
  }, []);

  function handleSearch(e) {
    e.preventDefault();
    loadPosts(query);
  }

  return (
    <main style={{ maxWidth: 800, margin: "0 auto", padding: "0 20px" }}>
      <h1>CTF &amp; Infra Write-Ups</h1>

      <form
        onSubmit={handleSearch}
        style={{ display: "flex", gap: 8, marginBottom: 20 }}
      >
        <input
          type="text"
          placeholder="Search title, slug, or summary..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ flex: 1, padding: 8 }}
        />
        <button type="submit">Search</button>
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              loadPosts("");
            }}
          >
            Clear
          </button>
        )}
      </form>

      {error && <p style={{ color: "crimson" }}>{error}</p>}
      {loading && <p>Loading write-ups...</p>}

      {!loading && posts.length === 0 && <p>No write-ups found yet.</p>}

      <div style={{ display: "grid", gap: 16 }}>
        {posts.map((post) => (
          <article
            key={post.id}
            style={{ border: "1px solid #e2e8f0", padding: 16 }}
          >
            <h2 style={{ margin: "0 0 6px" }}>
              <Link to={`/posts/${post.slug}`}>{post.title}</Link>
            </h2>
            {post.summary && (
              <p style={{ margin: "0 0 8px" }}>{post.summary}</p>
            )}
            <small>
              Slug: {post.slug} · Views: {post.views}
            </small>
          </article>
        ))}
      </div>
    </main>
  );
}
