(() => {
    const POPUP_ID = "highlight-saver-selection-popup";
    const STORAGE_KEY = "highlights";

    /**
     * Selection must fall inside this element (same idea as myDiv in the docs).
     * Use document.getElementById("myDiv") if you only want selections inside that node.
     */
    const SELECTION_ROOT = document.body || document.documentElement;

    /** Cached when the floating control is shown — clicking would otherwise clear the selection. */
    let pendingHighlightText = "";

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
      cursor: pointer;
      user-select: none;
      pointer-events: auto;
      opacity: 0;
      visibility: hidden;
      transform: translate(-50%, 0);
      transition: opacity 0.12s ease, visibility 0.12s ease;
    }
    #${POPUP_ID}:hover {
      background: #252540;
    }
    #${POPUP_ID}.hs-visible {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
    }
  `;
    document.documentElement.appendChild(style);

    let popup = document.getElementById(POPUP_ID);
    if (!popup) {
        popup = document.createElement("button");
        popup.type = "button";
        popup.id = POPUP_ID;
        popup.setAttribute("role", "tooltip");
        popup.textContent = "Highlight Text";
        document.documentElement.appendChild(popup);
    }

    // Do not call preventDefault() on mousedown — that can block the button's click in Chrome.

    popup.addEventListener(
        "click",
        (e) => {
            e.preventDefault();
            e.stopPropagation();

            console.log("[HighlightSaver] Highlight Text clicked", {
                hasPendingText: Boolean(pendingHighlightText),
                preview: pendingHighlightText ? pendingHighlightText.slice(0, 80) : "",
            });

            const text = pendingHighlightText;
            if (!text) return;

        const entry = {
            id: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
            text,
            pageUrl: location.href,
            pageTitle: document.title,
            savedAt: Date.now(),
        };

        chrome.storage.local.get({ [STORAGE_KEY]: [] }, (data) => {
            const highlights = [entry, ...(data[STORAGE_KEY] || [])];
            chrome.storage.local.set({ [STORAGE_KEY]: highlights }, () => {
                hidePopup();
                const sel = window.getSelection();
                if (sel) sel.removeAllRanges();
            });
        });
        },
        true
    );

    function hidePopup() {
        pendingHighlightText = "";
        popup.classList.remove("hs-visible");
    }

    function placePopup(rect, selection) {
        const margin = 8;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        let left = rect.left + rect.width / 2;
        let top = rect.bottom + margin;

        pendingHighlightText = selection.toString().trim();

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

    function hasMeaningfulSelection(selection) {
        if (!selection || selection.isCollapsed) return false;
        return selection.toString().trim().length > 0;
    }

    function tryShowPopupForSelection(selection) {
        if (!hasMeaningfulSelection(selection)) {
            hidePopup();
            return;
        }

        if (selection.rangeCount > 0) {
            const range = selection.getRangeAt(0);
            const container = range.commonAncestorContainer;

            if (SELECTION_ROOT.contains(container)) {
                let rect;
                try {
                    rect = range.getBoundingClientRect();
                } catch {
                    rect = null;
                }
                if (rect && rect.width > 0 && rect.height > 0) {
                    placePopup(rect, selection);
                    return;
                }
            }
        }

        hidePopup();
    }

    let selectionDebounce;
    document.addEventListener("selectionchange", () => {
        clearTimeout(selectionDebounce);
        selectionDebounce = setTimeout(() => {
            const selection = window.getSelection();

            if (hasMeaningfulSelection(selection)) {
                console.log("User has selected text:", selection.toString());
            } else {
                console.log("No text selected");
            }

            tryShowPopupForSelection(selection);
        }, 10);
    });

    window.addEventListener("scroll", hidePopup, true);
    window.addEventListener("resize", () => {
        tryShowPopupForSelection(window.getSelection());
    });

    console.log("[HighlightSaver] Content script loaded on:", window.location.href);
})();
