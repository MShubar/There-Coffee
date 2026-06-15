type ProductCardProps = {
  name: string;
  description?: string;
  price: number;
  currency: string;
  index: number;
};

export default function ProductCard({
  name,
  description,
  price,
  currency,
  index,
}: ProductCardProps) {
  const displayPrice =
    price % 1 === 0 ? price.toString() : price.toFixed(2).replace(/0$/, "");

  return (
    <li className="dish" style={{ animationDelay: `${index * 60}ms` }}>
      <div className="dish-main">
        <h3 className="dish-name">{name}</h3>
        {description && <p className="dish-desc">{description}</p>}
      </div>

      <span className="dish-price">
        <span className="dish-amount">{displayPrice}</span>
        <span className="dish-currency">{currency}</span>
      </span>
    </li>
  );
}
