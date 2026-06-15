import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Link } from "react-router-dom";
import type { Id } from "../../convex/_generated/dataModel";

type ItemForm = {
  name: string;
  description: string;
  price: string;
};

type HoursRow = { days: string; open: string; close: string };

const emptyItemForm: ItemForm = { name: "", description: "", price: "" };

const TIME_OPTIONS: string[] = (() => {
  const out: string[] = [];
  for (let h = 0; h < 24; h++) {
    for (const m of [0, 30]) {
      const period = h < 12 ? "am" : "pm";
      const hour12 = h % 12 === 0 ? 12 : h % 12;
      out.push(`${hour12}:${m.toString().padStart(2, "0")} ${period}`);
    }
  }
  return out;
})();

export default function AdminPage() {
  const data = useQuery(api.menu.getAdminData);
  const updateSettings = useMutation(api.menu.updateSettings);
  const createCategory = useMutation(api.menu.createCategory);
  const updateCategory = useMutation(api.menu.updateCategory);
  const deleteCategory = useMutation(api.menu.deleteCategory);
  const createMenuItem = useMutation(api.menu.createMenuItem);
  const updateMenuItem = useMutation(api.menu.updateMenuItem);
  const deleteMenuItem = useMutation(api.menu.deleteMenuItem);
  const reorderCategories = useMutation(api.menu.reorderCategories);
  const reorderMenuItems = useMutation(api.menu.reorderMenuItems);
  const seedDatabase = useMutation(api.seed.seedDatabase);
  const resetAndSeed = useMutation(api.seed.resetAndSeed);

  const [status, setStatus] = useState("");
  const [settingsForm, setSettingsForm] = useState<{
    shopName: string;
    tagline: string;
    currency: string;
    wifiCode: string;
    openingHours: HoursRow[];
  }>({
    shopName: "",
    tagline: "",
    currency: "",
    wifiCode: "",
    openingHours: [],
  });
  const [settingsInitialized, setSettingsInitialized] = useState(false);

  useEffect(() => {
    if (data?.settings && !settingsInitialized) {
      setSettingsForm({
        shopName: data.settings.shopName,
        tagline: data.settings.tagline ?? "",
        currency: data.settings.currency,
        wifiCode: data.settings.wifiCode ?? "",
        openingHours: data.settings.openingHours ?? [],
      });
      setSettingsInitialized(true);
    }
  }, [data?.settings, settingsInitialized]);
  const [addingItemTo, setAddingItemTo] = useState<Id<"categories"> | null>(
    null,
  );
  const [newItem, setNewItem] = useState<ItemForm>(emptyItemForm);
  const [editingItem, setEditingItem] = useState<Id<"menuItems"> | null>(null);
  const [editItemForm, setEditItemForm] = useState<ItemForm>(emptyItemForm);

  if (data === undefined) {
    return <div className="admin-page"><p className="admin-loading">loading…</p></div>;
  }

  const isEmpty = !data.settings && data.sections.length === 0;

  const showStatus = (message: string) => {
    setStatus(message);
    setTimeout(() => setStatus(""), 3000);
  };

  const handleSaveSettings = async () => {
    const cleanedHours = settingsForm.openingHours.filter((h) =>
      h.days.trim(),
    );
    await updateSettings({
      shopName: settingsForm.shopName,
      tagline: settingsForm.tagline || undefined,
      currency: settingsForm.currency,
      wifiCode: settingsForm.wifiCode || undefined,
      openingHours: cleanedHours.length ? cleanedHours : undefined,
    });
    showStatus("Settings saved");
  };

  const addHoursRow = () => {
    setSettingsForm((prev) => ({
      ...prev,
      openingHours: [
        ...prev.openingHours,
        { days: "", open: "7:00 am", close: "10:00 pm" },
      ],
    }));
  };

  const updateHoursRow = (
    index: number,
    field: keyof HoursRow,
    value: string,
  ) => {
    setSettingsForm((prev) => ({
      ...prev,
      openingHours: prev.openingHours.map((row, i) =>
        i === index ? { ...row, [field]: value } : row,
      ),
    }));
  };

  const removeHoursRow = (index: number) => {
    setSettingsForm((prev) => ({
      ...prev,
      openingHours: prev.openingHours.filter((_, i) => i !== index),
    }));
  };

  const handleSeed = async () => {
    const result = await seedDatabase();
    showStatus(result.message);
  };

  const handleReset = async () => {
    if (!confirm("Reset all menu data and restore defaults?")) return;
    const result = await resetAndSeed();
    setSettingsInitialized(false);
    showStatus(result.message);
  };

  const handleMoveCategory = async (
    categoryId: Id<"categories">,
    direction: "up" | "down",
  ) => {
    const ids = data.sections.map((s) => s.category._id);
    const index = ids.indexOf(categoryId);
    const swapIndex = direction === "up" ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= ids.length) return;
    [ids[index], ids[swapIndex]] = [ids[swapIndex], ids[index]];
    await reorderCategories({ orderedIds: ids });
    showStatus("Category order updated");
  };

  const handleMoveItem = async (
    categoryId: Id<"categories">,
    itemId: Id<"menuItems">,
    direction: "up" | "down",
  ) => {
    const section = data.sections.find((s) => s.category._id === categoryId);
    if (!section) return;
    const ids = section.items.map((i) => i._id);
    const index = ids.indexOf(itemId);
    const swapIndex = direction === "up" ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= ids.length) return;
    [ids[index], ids[swapIndex]] = [ids[swapIndex], ids[index]];
    await reorderMenuItems({ categoryId, orderedIds: ids });
    showStatus("Item order updated");
  };

  const handleAddItem = async (categoryId: Id<"categories">) => {
    const price = parseFloat(newItem.price);
    if (!newItem.name.trim() || isNaN(price)) return;
    await createMenuItem({
      categoryId,
      name: newItem.name.trim(),
      description: newItem.description.trim() || undefined,
      price,
    });
    setNewItem(emptyItemForm);
    setAddingItemTo(null);
    showStatus("Item added");
  };

  const startEditItem = (
    id: Id<"menuItems">,
    name: string,
    description: string | undefined,
    price: number,
  ) => {
    setEditingItem(id);
    setEditItemForm({
      name,
      description: description ?? "",
      price: price.toString(),
    });
  };

  const handleSaveItem = async () => {
    if (!editingItem) return;
    const price = parseFloat(editItemForm.price);
    if (!editItemForm.name.trim() || isNaN(price)) return;
    await updateMenuItem({
      id: editingItem,
      name: editItemForm.name.trim(),
      description: editItemForm.description.trim() || undefined,
      price,
    });
    setEditingItem(null);
    showStatus("Item updated");
  };


  return (
    <div className="admin-page">
      <header className="admin-header">
        <div>
          <h1>Backoffice</h1>
          <p className="admin-subtitle">there° coffee roasters</p>
        </div>
        <Link to="/" className="admin-view-link">
          view menu →
        </Link>
      </header>

      {status && <div className="admin-status">{status}</div>}

      {isEmpty && (
        <section className="admin-card admin-card--highlight">
          <h2>Get started</h2>
          <p>Your database is empty. Seed it with the menu from your physical menu card.</p>
          <button type="button" className="btn btn--primary" onClick={handleSeed}>
            seed menu data
          </button>
        </section>
      )}

      <section className="admin-card">
        <h2>Shop settings</h2>
        <div className="admin-form-grid">
          <label>
            Shop name
            <input
              value={settingsForm.shopName}
              onChange={(e) =>
                setSettingsForm({ ...settingsForm, shopName: e.target.value })
              }
            />
          </label>
          <label>
            Tagline
            <input
              value={settingsForm.tagline}
              onChange={(e) =>
                setSettingsForm({ ...settingsForm, tagline: e.target.value })
              }
            />
          </label>
          <label>
            Currency
            <input
              value={settingsForm.currency}
              onChange={(e) =>
                setSettingsForm({ ...settingsForm, currency: e.target.value })
              }
            />
          </label>
          <label>
            WiFi code
            <input
              value={settingsForm.wifiCode}
              onChange={(e) =>
                setSettingsForm({ ...settingsForm, wifiCode: e.target.value })
              }
            />
          </label>
        </div>

        <div className="admin-hours">
          <div className="admin-hours-head">
            <span className="admin-hours-title">Opening hours</span>
            <button
              type="button"
              className="btn btn--secondary btn--small"
              onClick={addHoursRow}
            >
              + add row
            </button>
          </div>

          {settingsForm.openingHours.length === 0 ? (
            <p className="admin-hours-empty">
              No hours set. Add a row to get started.
            </p>
          ) : (
            <div className="admin-hours-list">
              {settingsForm.openingHours.map((row, index) => (
                <div key={index} className="admin-hours-row">
                  <input
                    className="admin-hours-days"
                    value={row.days}
                    placeholder="days · e.g. sat–wed"
                    onChange={(e) =>
                      updateHoursRow(index, "days", e.target.value)
                    }
                  />
                  <div className="admin-hours-times">
                    <select
                      value={row.open}
                      onChange={(e) =>
                        updateHoursRow(index, "open", e.target.value)
                      }
                    >
                      {TIME_OPTIONS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                    <span className="admin-hours-dash">–</span>
                    <select
                      value={row.close}
                      onChange={(e) =>
                        updateHoursRow(index, "close", e.target.value)
                      }
                    >
                      {TIME_OPTIONS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    className="btn-icon admin-hours-remove"
                    onClick={() => removeHoursRow(index)}
                    title="Remove row"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <button type="button" className="btn btn--primary" onClick={handleSaveSettings}>
          save settings
        </button>
      </section>

      <section className="admin-card">
        <div className="admin-card-header">
          <h2>Categories & items</h2>
          <div className="admin-card-actions">
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => {
                const name = prompt("Category name");
                if (name?.trim()) {
                  createCategory({ name: name.trim() }).then(() =>
                    showStatus("Category added"),
                  );
                }
              }}
            >
              + category
            </button>
            {!isEmpty && (
              <button type="button" className="btn btn--danger" onClick={handleReset}>
                reset to defaults
              </button>
            )}
          </div>
        </div>

        {data.sections.map((section, sectionIndex) => (
          <div key={section.category._id} className="admin-section">
            <div className="admin-section-header">
              <div className="admin-section-controls">
                <button
                  type="button"
                  className="btn-icon"
                  disabled={sectionIndex === 0}
                  onClick={() =>
                    handleMoveCategory(section.category._id, "up")
                  }
                  title="Move up"
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="btn-icon"
                  disabled={sectionIndex === data.sections.length - 1}
                  onClick={() =>
                    handleMoveCategory(section.category._id, "down")
                  }
                  title="Move down"
                >
                  ↓
                </button>
              </div>

              <input
                className="admin-category-name"
                value={section.category.name ?? ""}
                placeholder="Category name"
                onChange={(e) =>
                  updateCategory({
                    id: section.category._id,
                    name: e.target.value,
                  })
                }
              />

              <div className="admin-section-meta">
                <label className="admin-toggle">
                  <input
                    type="checkbox"
                    checked={section.category.isVisible}
                    onChange={(e) =>
                      updateCategory({
                        id: section.category._id,
                        isVisible: e.target.checked,
                      })
                    }
                  />
                  visible
                </label>
              </div>

              <button
                type="button"
                className="btn btn--danger btn--small"
                onClick={() => {
                  if (confirm("Delete this category and all its items?")) {
                    deleteCategory({ id: section.category._id }).then(() =>
                      showStatus("Category deleted"),
                    );
                  }
                }}
              >
                delete
              </button>
            </div>

            <ul className="admin-item-list">
              {section.items.map((item, itemIndex) => (
                <li key={item._id} className="admin-item">
                  {editingItem === item._id ? (
                    <div className="admin-item-edit">
                      <input
                        value={editItemForm.name}
                        onChange={(e) =>
                          setEditItemForm({
                            ...editItemForm,
                            name: e.target.value,
                          })
                        }
                        placeholder="name"
                      />
                      <input
                        value={editItemForm.description}
                        onChange={(e) =>
                          setEditItemForm({
                            ...editItemForm,
                            description: e.target.value,
                          })
                        }
                        placeholder="description"
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={editItemForm.price}
                        onChange={(e) =>
                          setEditItemForm({
                            ...editItemForm,
                            price: e.target.value,
                          })
                        }
                        placeholder="price"
                      />
                      <button
                        type="button"
                        className="btn btn--primary btn--small"
                        onClick={handleSaveItem}
                      >
                        save
                      </button>
                      <button
                        type="button"
                        className="btn btn--secondary btn--small"
                        onClick={() => setEditingItem(null)}
                      >
                        cancel
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="admin-item-info">
                        <span className="admin-item-name">{item.name}</span>
                        <span className="admin-item-price">
                          {item.price} {data.settings?.currency ?? ""}
                        </span>
                        {item.description && (
                          <span className="admin-item-desc">{item.description}</span>
                        )}
                      </div>
                      <div className="admin-item-actions">
                        <button
                          type="button"
                          className="btn-icon"
                          disabled={itemIndex === 0}
                          onClick={() =>
                            handleMoveItem(
                              section.category._id,
                              item._id,
                              "up",
                            )
                          }
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="btn-icon"
                          disabled={itemIndex === section.items.length - 1}
                          onClick={() =>
                            handleMoveItem(
                              section.category._id,
                              item._id,
                              "down",
                            )
                          }
                        >
                          ↓
                        </button>
                        <label className="admin-toggle">
                          <input
                            type="checkbox"
                            checked={item.isVisible}
                            onChange={(e) =>
                              updateMenuItem({
                                id: item._id,
                                isVisible: e.target.checked,
                              })
                            }
                          />
                          visible
                        </label>
                        <button
                          type="button"
                          className="btn btn--secondary btn--small"
                          onClick={() =>
                            startEditItem(
                              item._id,
                              item.name,
                              item.description,
                              item.price,
                            )
                          }
                        >
                          edit
                        </button>
                        <button
                          type="button"
                          className="btn btn--danger btn--small"
                          onClick={() => {
                            if (confirm("Delete this item?")) {
                              deleteMenuItem({ id: item._id }).then(() =>
                                showStatus("Item deleted"),
                              );
                            }
                          }}
                        >
                          delete
                        </button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>

            {addingItemTo === section.category._id ? (
              <div className="admin-add-item">
                <input
                  value={newItem.name}
                  onChange={(e) =>
                    setNewItem({ ...newItem, name: e.target.value })
                  }
                  placeholder="item name"
                />
                <input
                  value={newItem.description}
                  onChange={(e) =>
                    setNewItem({ ...newItem, description: e.target.value })
                  }
                  placeholder="description (optional)"
                />
                <input
                  type="number"
                  step="0.01"
                  value={newItem.price}
                  onChange={(e) =>
                    setNewItem({ ...newItem, price: e.target.value })
                  }
                  placeholder="price"
                />
                <button
                  type="button"
                  className="btn btn--primary btn--small"
                  onClick={() => handleAddItem(section.category._id)}
                >
                  add
                </button>
                <button
                  type="button"
                  className="btn btn--secondary btn--small"
                  onClick={() => {
                    setAddingItemTo(null);
                    setNewItem(emptyItemForm);
                  }}
                >
                  cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn btn--secondary btn--small admin-add-btn"
                onClick={() => setAddingItemTo(section.category._id)}
              >
                + add item
              </button>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
