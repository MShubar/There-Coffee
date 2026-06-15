import { useEffect, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Link } from "react-router-dom";
import BrandTitle from "../components/BrandTitle";
import CategoryNav from "../components/CategoryNav";
import ProductCard from "../components/ProductCard";

function useBahrainClock() {
  const [time, setTime] = useState("");

  useEffect(() => {
    const update = () => {
      setTime(
        new Intl.DateTimeFormat("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "Asia/Bahrain",
        }).format(new Date()),
      );
    };
    update();
    const id = setInterval(update, 1000 * 30);
    return () => clearInterval(id);
  }, []);

  return time;
}

export default function MenuPage() {
  const menu = useQuery(api.menu.getMenu);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const clock = useBahrainClock();

  const sections = menu?.sections ?? [];
  const settings = menu?.settings;

  useEffect(() => {
    if (sections.length === 0) return;
    const hash = window.location.hash.slice(1);
    const fromHash = sections.find((s) => s.category._id === hash);
    setSelectedId(fromHash?.category._id ?? sections[0].category._id);
  }, [sections]);

  const handleSelectCategory = (id: string) => {
    setSelectedId(id);
    window.history.replaceState(null, "", `#${id}`);
  };

  if (menu === undefined) {
    return (
      <div className="site">
        <div className="site-loading">brewing the menu…</div>
      </div>
    );
  }

  if (!settings || sections.length === 0) {
    return (
      <div className="site site--empty">
        <p className="site-empty-text">menu coming soon</p>
        <Link to="/admin" className="site-admin-link">
          manage menu
        </Link>
      </div>
    );
  }

  const activeSection =
    sections.find((s) => s.category._id === selectedId) ?? sections[0];

  return (
    <div className="site">
      <div className="grain" aria-hidden="true" />

      <div className="topbar">
        <span className="topbar-loc">harbour row · manama</span>
        <span className="topbar-dot" aria-hidden="true" />
        <span className="topbar-time">
          {clock && <>{clock} local</>}
        </span>
      </div>

      <header className="hero">
        <span className="hero-eyebrow">est. bahrain · specialty coffee</span>
        <BrandTitle name={settings.shopName} />
        {settings.tagline && <p className="hero-tagline">{settings.tagline}</p>}

          {((settings.openingHours && settings.openingHours.length > 0) ||
            settings.wifiCode) && (
            <div className="hero-meta">
              {settings.openingHours && settings.openingHours.length > 0 && (
                <div className="hero-meta-item">
                  <span className="hero-meta-label">hours</span>
                  <span className="hero-meta-value">
                    {settings.openingHours.map((h, i) => (
                      <span key={i} className="hero-hours-row">
                        <span className="hero-hours-days">{h.days}</span>
                        {h.open} – {h.close}
                      </span>
                    ))}
                  </span>
                </div>
              )}
            {settings.wifiCode && (
              <div className="hero-meta-item">
                <span className="hero-meta-label">wifi</span>
                <span className="hero-meta-value">{settings.wifiCode}</span>
              </div>
            )}
          </div>
        )}

        <span className="hero-scroll" aria-hidden="true">
          the menu
        </span>
      </header>

      <div className="menu-shell">
        <CategoryNav
          sections={sections}
          selectedId={activeSection.category._id}
          onSelect={handleSelectCategory}
        />

        <main className="menu-body" key={activeSection.category._id}>
          <div className="menu-head">
            <div className="menu-head-titles">
              <h2 className="menu-head-title">
                {activeSection.category.name ?? "menu"}
              </h2>
            </div>
            <span className="menu-head-count">
              {activeSection.items.length}
              {activeSection.items.length === 1 ? " item" : " items"}
            </span>
          </div>

          <ul className="dish-grid">
            {activeSection.items.map((item, index) => (
              <ProductCard
                key={item._id}
                name={item.name}
                description={item.description}
                price={item.price}
                currency={settings.currency}
                index={index}
              />
            ))}
          </ul>
        </main>
      </div>

      <footer className="site-footer">
        <span className="site-footer-mark">
          there<span className="site-footer-dot" aria-hidden="true" />
        </span>
        <span className="site-footer-tag">coffee roasters · bahrain</span>
        <Link to="/admin" className="site-admin-link">
          admin
        </Link>
      </footer>
    </div>
  );
}
