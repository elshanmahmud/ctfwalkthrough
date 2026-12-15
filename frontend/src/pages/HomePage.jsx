import { useEffect, useState } from "react";
import { Link } from "react-router";
import { apiRequest } from "../api/client";
import PostMetadata from "../components/PostMetadata";

async function requestPosts(searchTerm, { limit, offset, sort, category, difficulty, tag }) {
  const params = new URLSearchParams({
    limit,
    offset: String(offset),
    sort,
  });
  if (searchTerm.trim()) params.set("q", searchTerm.trim());
  if (category) params.set("category", category);
  if (difficulty) params.set("difficulty", difficulty);
  if (tag.trim()) params.set("tag", tag.trim());
  const endpoint = searchTerm.trim()
    ? `/posts/search?${params}`
    : `/posts?${params}`;
  return apiRequest(endpoint);
}

export default function HomePage() {
  const [posts, setPosts] = useState([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [tag, setTag] = useState("");
  const [sort, setSort] = useState("newest");
  const [limit, setLimit] = useState("10");
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function loadPosts(
    nextOffset = offset,
    searchTerm = query,
    filterOverrides = {},
  ) {
    setLoading(true);
    setError("");
    try {
      const filters = {
        category,
        difficulty,
        tag,
        ...filterOverrides,
      };
      const data = await requestPosts(searchTerm, {
        limit,
        offset: nextOffset,
        sort,
        ...filters,
      });
      setPosts(data);
      setOffset(nextOffset);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function loadInitialPosts() {
      try {
        const data = await requestPosts("", {
          limit: "10",
          offset: 0,
          sort: "newest",
          category: "",
          difficulty: "",
          tag: "",
        });
        if (active) setPosts(data);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadInitialPosts();
    return () => {
      active = false;
    };
  }, []);

  function handleSearch(e) {
    e.preventDefault();
    loadPosts(0, query);
  }

  return (
    <main style={{ maxWidth: 800, margin: "0 auto", padding: "0 20px" }}>
      <h1>CTF &amp; Infra Write-Ups</h1>

      <form onSubmit={handleSearch} style={{ display: "grid", gap: 8, marginBottom: 20 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <input
            type="text"
            placeholder="Search title, slug, or summary..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ flex: 1, padding: 8 }}
          />
          <button type="submit">Search / Filter</button>
          {(query || category || difficulty || tag) && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategory("");
                setDifficulty("");
                setTag("");
                loadPosts(0, "", { category: "", difficulty: "", tag: "" });
              }}
            >
              Clear
            </button>
          )}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">All categories</option>
            {["Web", "Pwn", "Crypto", "Reverse", "Forensics", "Misc", "Infra"].map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
          <select
            aria-label="Filter by difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
          >
            <option value="">All difficulties</option>
            {["Easy", "Medium", "Hard", "Insane"].map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Filter by tag"
            aria-label="Filter by tag"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
          />
          <label>
            Sort
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="newest">Newest</option>
              <option value="views">Most viewed</option>
            </select>
          </label>
          <label>
            Per page
            <select value={limit} onChange={(e) => setLimit(e.target.value)}>
              <option value="10">10</option>
              <option value="20">20</option>
              <option value="50">50</option>
            </select>
          </label>
        </div>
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
            <PostMetadata post={post} />
            <small>
              Slug: {post.slug} · Views: {post.views}
            </small>
          </article>
        ))}
      </div>
      {!loading && (
        <nav
          aria-label="Write-up pagination"
          style={{ display: "flex", justifyContent: "space-between", marginTop: 20 }}
        >
          <button
            type="button"
            disabled={offset === 0}
            onClick={() => loadPosts(Math.max(0, offset - Number(limit)))}
          >
            Previous
          </button>
          <span>Page {Math.floor(offset / Number(limit)) + 1}</span>
          <button
            type="button"
            disabled={posts.length < Number(limit)}
            onClick={() => loadPosts(offset + Number(limit))}
          >
            Next
          </button>
        </nav>
      )}
    </main>
  );
}
