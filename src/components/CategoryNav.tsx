type CategoryNavProps = {
  sections: Array<{
    category: { _id: string; name?: string };
    items: unknown[];
  }>;
  selectedId: string;
  onSelect: (id: string) => void;
};

export default function CategoryNav({
  sections,
  selectedId,
  onSelect,
}: CategoryNavProps) {
  return (
    <nav className="cat-nav" aria-label="Menu categories">
      <div className="cat-nav-track">
        {sections.map(({ category, items }) => {
          const active = selectedId === category._id;
          return (
            <button
              key={category._id}
              type="button"
              onClick={() => onSelect(category._id)}
              className={`cat-chip${active ? " cat-chip--active" : ""}`}
              aria-current={active ? "true" : undefined}
            >
              <span className="cat-chip-label">{category.name ?? "menu"}</span>
              <span className="cat-chip-count">
                {String(items.length).padStart(2, "0")}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
