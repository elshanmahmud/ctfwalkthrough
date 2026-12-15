import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { apiRequest } from "../api/client";
import { useAuth } from "../auth/authContext";
import RichTextEditor from "../components/RichTextEditor";
import PostMetadata from "../components/PostMetadata";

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

  if (loading) return <p style={{ padding: 20 }}>Loading write-up...</p>;
  if (error && !post) {
    return (
      <main style={{ maxWidth: 800, margin: "0 auto", padding: "0 20px" }}>
        <p style={{ color: "crimson" }}>{error}</p>
        <Link to="/">Back to write-ups</Link>
      </main>
    );
  }
  if (!post) return null;

  return (
    <main style={{ maxWidth: 800, margin: "0 auto", padding: "0 20px" }}>
      <p>
        <Link to="/">&larr; All write-ups</Link>
      </p>
      <h1>{post.title}</h1>
      <PostMetadata post={post} />
      <p>
        <small>Views: {post.views}</small>
      </p>
      {post.summary && (
        <p>
          <em>{post.summary}</em>
        </p>
      )}

      <div style={{ marginTop: 20, marginBottom: 40 }}>
        <RichTextEditor value={post.content} editable={false} />
      </div>

      <hr />

      <section style={{ marginTop: 24 }}>
        <h3>Comments ({comments.length})</h3>
        {error && <p style={{ color: "crimson" }}>{error}</p>}

        {user ? (
          <form onSubmit={handleCommentSubmit} style={{ marginBottom: 24 }}>
            <textarea
              rows={3}
              placeholder="Write a comment..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              style={{ width: "100%", padding: 8, marginBottom: 8 }}
            />
            <button type="submit">Post Comment</button>
          </form>
        ) : (
          <p>
            <Link to="/login">Log in</Link> to post a comment.
          </p>
        )}

        <div style={{ display: "grid", gap: 12 }}>
          {comments.map((c) => {
            const canDelete = user && (user.id === c.user_id || isAdmin);
            const canEdit = user && user.id === c.user_id;
            return (
              <div
                key={c.id}
                style={{ border: "1px solid #e2e8f0", padding: 12 }}
              >
                <div
                  style={{ display: "flex", justifyContent: "space-between" }}
                >
                  <strong>{c.user?.username || `User #${c.user_id}`}</strong>
                  <div style={{ display: "flex", gap: 8 }}>
                    {canEdit && editingCommentId !== c.id && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCommentId(c.id);
                          setEditedCommentText(c.content);
                        }}
                      >
                        Edit
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(c.id)}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
                {editingCommentId === c.id ? (
                  <form
                    onSubmit={(e) => handleEditCommentSubmit(e, c.id)}
                    style={{ display: "grid", gap: 8, marginTop: 8 }}
                  >
                    <textarea
                      rows={3}
                      value={editedCommentText}
                      onChange={(e) => setEditedCommentText(e.target.value)}
                      maxLength={5000}
                      required
                    />
                    <div style={{ display: "flex", gap: 8 }}>
                      <button type="submit">Save comment</button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCommentId(null);
                          setEditedCommentText("");
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <p style={{ margin: "8px 0 0" }}>{c.content}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
