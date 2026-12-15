export default function PostMetadata({ post }) {
  const badges = [
    post.category,
    post.difficulty,
    ...(post.tags || []).map((tag) => `#${tag}`),
  ].filter(Boolean);

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, margin: "8px 0" }}>
      {badges.map((badge) => (
        <span
          key={badge}
          style={{
            border: "1px solid #cbd5e1",
            borderRadius: 12,
            padding: "2px 8px",
            fontSize: 12,
          }}
        >
          {badge}
        </span>
      ))}
    </div>
  );
}
