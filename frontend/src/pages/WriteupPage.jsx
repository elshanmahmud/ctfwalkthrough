import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { apiRequest } from "../api/client";
import { useAuth } from "../auth/authContext";
import RichTextEditor from "../components/RichTextEditor";
import PostMetadata from "../components/PostMetadata";

const textareaClass =
  "w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 placeholder-slate-500 transition focus:border-sky-400 focus:outline-none";

export default function WriteupPage() {
  const { slug } = useParams();
  const { user, isAdmin } = useAuth();

  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editedCommentText, setEditedCommentText] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const loadComments = useCallback(async (postId) => {
    const list = await apiRequest(`/posts/${postId}/comments`);
    setComments(list);
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const foundPost = await apiRequest(`/posts/${slug}`);
        if (!active) return;
        setPost(foundPost);
        await loadComments(foundPost.id);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [slug, loadComments]);

  async function handleCommentSubmit(e) {
    e.preventDefault();
    if (!post || !commentText.trim()) return;
    setError("");
    try {
      await apiRequest(`/posts/${post.id}/comments`, {
        method: "POST",
        body: { content: commentText.trim() },
        auth: true,
      });
      setCommentText("");
      await loadComments(post.id);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteComment(commentId) {
    if (!post) return;
    setError("");
    try {
      await apiRequest(`/posts/${post.id}/comments/${commentId}`, {
        method: "DELETE",
        auth: true,
      });
      await loadComments(post.id);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleEditCommentSubmit(e, commentId) {
    e.preventDefault();
    if (!post || !editedCommentText.trim()) return;
    setError("");
    try {
      await apiRequest(`/posts/${post.id}/comments/${commentId}`, {
        method: "PATCH",
        body: { content: editedCommentText.trim() },
        auth: true,
      });
      setEditingCommentId(null);
      setEditedCommentText("");
      await loadComments(post.id);
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return (
      <p className="mx-auto max-w-3xl px-4 py-8 text-sm text-slate-400">
        Loading write-up...
      </p>
    );
  }
  if (error && !post) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <p className="rounded-lg border border-rose-500/30 bg-rose-950/40 px-3.5 py-2.5 text-sm text-rose-300">
          {error}
        </p>
        <p className="mt-4 text-sm">
          <Link
            to="/"
            className="text-sky-400 hover:text-sky-300 hover:underline"
          >
            Back to write-ups
          </Link>
        </p>
      </main>
    );
  }
  if (!post) return null;

  return (
    <main className="mx-auto max-w-3xl px-4 pb-14 sm:px-6">
      <p className="mb-4 text-sm">
        <Link
          to="/"
          className="text-sky-400 hover:text-sky-300 hover:underline"
        >
          &larr; All write-ups
        </Link>
      </p>

      <article className="rounded-xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-50">
          {post.title}
        </h1>
        <PostMetadata post={post} />
        <p className="font-mono text-xs text-slate-400">
          Views: {post.views}
        </p>
        {post.summary && (
          <p className="mt-3 border-l-2 border-slate-700 pl-3.5 text-sm italic text-slate-300">
            {post.summary}
          </p>
        )}

        <div className="mt-6">
          <RichTextEditor value={post.content} editable={false} />
        </div>
      </article>

      <section className="mt-8 rounded-xl border border-slate-800 bg-slate-900/70 p-6">
        <h3 className="text-lg font-semibold text-slate-100">
          Comments ({comments.length})
        </h3>
        {error && (
          <p className="mt-3 rounded-lg border border-rose-500/30 bg-rose-950/40 px-3.5 py-2 text-sm text-rose-300">
            {error}
          </p>
        )}

        {user ? (
          <form onSubmit={handleCommentSubmit} className="mt-4 mb-6 grid gap-2.5">
            <textarea
              rows={3}
              placeholder="Write a comment..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              className={textareaClass}
            />
            <button
              type="submit"
              className="w-fit cursor-pointer rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
            >
              Post Comment
            </button>
          </form>
        ) : (
          <p className="mt-3 mb-5 text-sm text-slate-400">
            <Link
              to="/login"
              className="text-sky-400 hover:text-sky-300 hover:underline"
            >
              Log in
            </Link>{" "}
            to post a comment.
          </p>
        )}

        <div className="grid gap-3">
          {comments.map((c) => {
            const canDelete = user && (user.id === c.user_id || isAdmin);
            const canEdit = user && user.id === c.user_id;
            return (
              <div
                key={c.id}
                className="rounded-lg border border-slate-800 bg-slate-950/80 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-sm font-semibold text-slate-100">
                    {c.user?.username || `User #${c.user_id}`}
                  </strong>
                  <div className="flex gap-2">
                    {canEdit && editingCommentId !== c.id && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCommentId(c.id);
                          setEditedCommentText(c.content);
                        }}
                        className="cursor-pointer rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
                      >
                        Edit
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(c.id)}
                        className="cursor-pointer rounded-md border border-rose-500/30 bg-rose-950/40 px-2.5 py-1 text-xs font-medium text-rose-300 transition hover:bg-rose-900/50"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>

                {editingCommentId === c.id ? (
                  <form
                    onSubmit={(e) => handleEditCommentSubmit(e, c.id)}
                    className="mt-2.5 grid gap-2"
                  >
                    <textarea
                      rows={3}
                      value={editedCommentText}
                      onChange={(e) => setEditedCommentText(e.target.value)}
                      maxLength={5000}
                      className={textareaClass}
                      required
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="cursor-pointer rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-sky-400"
                      >
                        Save comment
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCommentId(null);
                          setEditedCommentText("");
                        }}
                        className="cursor-pointer rounded-md border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    {c.content}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
