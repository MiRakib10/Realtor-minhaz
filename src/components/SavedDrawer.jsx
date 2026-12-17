"use client";

import { useEffect } from "react";

export default function SavedDrawer({
  isOpen,
  savedProperties,
  onClose,
  onViewProperty,
  onRemoveProperty,
  onInquireAll
}) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="drawer-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="drawerTitle">
        <div className="drawer-header">
          <div>
            <p className="eyebrow">Shortlist</p>
            <h3 id="drawerTitle">Saved Properties</h3>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close saved properties"
          >
            &times;
          </button>
        </div>

        <div className="drawer-content">
          {savedProperties.length === 0 ? (
            <div className="empty-state">
              <h3>No saved homes yet</h3>
              <p>Tap the heart icon on any property card to compare your favorites here.</p>
            </div>
          ) : (
            savedProperties.map((prop) => (
              <div className="saved-item" key={prop.id}>
                <img src={prop.image} alt={prop.title} />
                <div className="saved-item-info">
                  <h4>{prop.title}</h4>
                  <div className="saved-item-price">{prop.priceDisplay}</div>
                  <div className="saved-item-actions">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onViewProperty(prop);
                      }}
                    >
                      View Details
                    </button>
                    <button
                      type="button"
                      className="remove-saved"
                      onClick={() => onRemoveProperty(prop.id)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="drawer-footer">
          <a
            href="#contact"
            className="btn btn-primary btn-full"
            onClick={() => {
              onClose();
              onInquireAll(savedProperties);
            }}
          >
            Ask Minhaz About Saved Homes
          </a>
        </div>
      </aside>
    </div>
  );
}
