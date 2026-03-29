(() => {
  const POPUP_ID = "highlight-saver-selection-popup";

  const style = document.createElement("style");
  style.textContent = `
    #${POPUP_ID} {
      position: fixed;
      z-index: 2147483647;
      margin: 0;
      padding: 6px 12px;
      border: none;
      border-radius: 6px;
      background: #1a1a2e;
      color: #eee;
      font-family: system-ui, -apple-system, Segoe UI, sans-serif;
      font-size: 13px;
      font-weight: 600;
      line-height: 1.3;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
      cursor: default;
      user-select: none;
      pointer-events: auto;
      opacity: 0;
      visibility: hidden;
      transform: translate(-50%, 0);
      transition: opacity 0.12s ease, visibility 0.12s ease;
    }
    #${POPUP_ID}.hs-visible {
      opacity: 1;
      visibility: visible;
    }
  `;
  document.documentElement.appendChild(style);

  let popup = document.getElementById(POPUP_ID);
  if (!popup) {
    popup = document.createElement("div");
    popup.id = POPUP_ID;
    popup.setAttribute("role", "tooltip");
    popup.textContent = "Highlight Text";
    document.documentElement.appendChild(popup);
  }

  function hidePopup() {
    popup.classList.remove("hs-visible");
  }

  function getSelectionRect() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null;
    const text = sel.toString().trim();
    if (!text) return null;
    try {
      return sel.getRangeAt(0).getBoundingClientRect();
    } catch {
      return null;
    }
  }

  function placePopup(rect) {
    const margin = 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = rect.left + rect.width / 2;
    let top = rect.bottom + margin;

    popup.classList.add("hs-visible");
    const ph = popup.offsetHeight;
    const pw = popup.offsetWidth;

    if (top + ph > vh - margin) {
      top = rect.top - margin - ph;
    }
    if (left - pw / 2 < margin) {
      left = margin + pw / 2;
    }
    if (left + pw / 2 > vw - margin) {
      left = vw - margin - pw / 2;
    }

    popup.style.left = `${left}px`;
    popup.style.top = `${top}px`;
  }

  function syncPopup() {
    const rect = getSelectionRect();
    if (!rect || (rect.width === 0 && rect.height === 0)) {
      hidePopup();
      return;
    }
    placePopup(rect);
  }

  let selectionDebounce;
  function onSelectionChange() {
    clearTimeout(selectionDebounce);
    selectionDebounce = setTimeout(syncPopup, 10);
  }

  document.addEventListener("mouseup", syncPopup);
  document.addEventListener("keyup", syncPopup);
  document.addEventListener("selectionchange", onSelectionChange);

  window.addEventListener("scroll", hidePopup, true);
  window.addEventListener("resize", syncPopup);

  console.log("[HighlightSaver] Content script loaded on:", window.location.href);
})();
    