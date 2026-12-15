import { useEffect, useState } from "react";
import { Link } from "react-router";
import { apiRequest } from "../api/client";
import PostMetadata from "../components/PostMetadata";

const controlClass =
  "rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 transition focus:border-sky-400 focus:outline-none";

async function requestPosts(
  searchTerm,
  { limit, offset, sort, category, difficulty, tag },
) {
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
    <main className="mx-auto max-w-4xl px-4 pb-12 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight text-slate-50">
        CTF &amp; Infra Write-Ups
      </h1>

      <form
        onSubmit={handleSearch}
        className="mt-5 mb-6 grid gap-3 rounded-xl border border-slate-800 bg-slate-900/80 p-4"
      >
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            placeholder="Search title, slug, or summary..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={`${controlClass} flex-1`}
          />
          <button
            type="submit"
            className="cursor-pointer rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
          >
            Search / Filter
          </button>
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
              className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-700"
            >
              Clear
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className={controlClass}
          >
            <option value="">All categories</option>
            {["Web", "Pwn", "Crypto", "Reverse", "Forensics", "Misc", "Infra"].map(
              (item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ),
            )}
          </select>

          <select
            aria-label="Filter by difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className={controlClass}
          >
            <option value="">All difficulties</option>
            {["Easy", "Medium", "Hard", "Insane"].map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>

          <input
            type="text"
            placeholder="Filter by tag"
            aria-label="Filter by tag"
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            className={`${controlClass} w-36`}
          />

          <label className="flex items-center gap-2 text-xs text-slate-400">
            Sort
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className={controlClass}
            >
              <option value="newest">Newest</option>
              <option value="views">Most viewed</option>
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs text-slate-400">
            Per page
            <select
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
              className={controlClass}
            >
              <option value="10">10</option>
              <option value="20">20</option>
              <option value="50">50</option>
            </select>
          </label>
        </div>
      </form>

      {error && (
        <p className="mb-4 rounded-lg border border-rose-500/30 bg-rose-950/40 px-3.5 py-2.5 text-sm text-rose-300">
          {error}
        </p>
      )}
      {loading && (
        <p className="text-sm text-slate-400">Loading write-ups...</p>
      )}

      {!loading && posts.length === 0 && (
        <p className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 text-sm text-slate-400">
          No write-ups found yet.
        </p>
      )}

      <div className="grid gap-4">
        {posts.map((post) => (
          <article
            key={post.id}
            className="rounded-xl border border-slate-800 bg-slate-900/80 p-5 transition hover:border-slate-700"
          >
            <h2 className="text-xl font-semibold tracking-tight text-slate-50">
              <Link
                to={`/posts/${post.slug}`}
                className="transition hover:text-sky-400"
              >
                {post.title}
              </Link>
            </h2>
            {post.summary && (
              <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                {post.summary}
              </p>
            )}
            <PostMetadata post={post} />
            <small className="block font-mono text-xs text-slate-400">
              Slug: {post.slug} · Views: {post.views}
            </small>
          </article>
        ))}
      </div>

      {!loading && (
        <nav
          aria-label="Write-up pagination"
          className="mt-6 flex items-center justify-between"
        >
          <button
            type="button"
            disabled={offset === 0}
            onClick={() => loadPosts(Math.max(0, offset - Number(limit)))}
            className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>
          <span className="font-mono text-xs text-slate-400">
            Page {Math.floor(offset / Number(limit)) + 1}
          </span>
          <button
            type="button"
            disabled={posts.length < Number(limit)}
            onClick={() => loadPosts(offset + Number(limit))}
            className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
          </button>
        </nav>
      )}
    </main>
  );
}
