export default function PostMetadata({ post }) {
  const badges = [
    post.category,
    post.difficulty,
    ...(post.tags || []).map((tag) => `#${tag}`),
  ].filter(Boolean);

  return (
    <div className="my-2.5 flex flex-wrap gap-2">
      {badges.map((badge, index) => {
        const isPrimary = index < 2;
        return (
          <span
            key={badge}
            className={
              isPrimary
                ? "rounded-md border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 font-mono text-xs font-medium text-sky-300"
                : "rounded-md border border-slate-800 bg-slate-900 px-2.5 py-0.5 font-mono text-xs text-slate-300"
            }
          >
            {badge}
          </span>
        );
      })}
    </div>
  );
}
