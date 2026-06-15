type BrandTitleProps = {
  name: string;
};

export default function BrandTitle({ name }: BrandTitleProps) {
  const match = name.match(/^there°?\s*(.*)$/i);

  if (match) {
    return (
      <h1 className="hero-title">
        <span className="hero-title-word">
          there<span className="hero-title-dot" aria-hidden="true" />
        </span>
        {match[1] && <span className="hero-title-sub">{match[1]}</span>}
      </h1>
    );
  }

  return <h1 className="hero-title">{name}</h1>;
}
