// Content script for handling text selection and save popup

const STORAGE_KEY = "highlights";
let savePopup = null;
let selectedText = "";

// Create the save popup element
function createSavePopup() {
  const popup = document.createElement("div");
  popup.id = "highlight-saver-popup";
  popup.innerHTML = `
    <button id="highlight-saver-btn">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 20h9"/>
        <path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/>
      </svg>
      Save Highlight
    </button>
  `;
  popup.style.display = "none";
  document.body.appendChild(popup);
  
  // Add click handler
  popup.querySelector("#highlight-saver-btn").addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    saveHighlight();
  });
  
  return popup;
}

// Position and show the popup near the selection
function showPopup(x, y) {
  if (!savePopup) {
    savePopup = createSavePopup();
  }
  
  // Calculate position - try to center above the selection
  const popupWidth = 140;
  const popupHeight = 40;
  
  let left = x - popupWidth / 2;
  let top = y - popupHeight - 10;
  
  // Ensure popup stays within viewport
  const padding = 10;
  if (left < padding) left = padding;
  if (left + popupWidth > window.innerWidth - padding) {
    left = window.innerWidth - popupWidth - padding;
  }
  if (top < padding) {
    top = y + 20; // Show below if no space above
  }
  
  savePopup.style.left = `${left + window.scrollX}px`;
  savePopup.style.top = `${top + window.scrollY}px`;
  savePopup.style.display = "block";
  
  // Reset button state
  const btn = savePopup.querySelector("#highlight-saver-btn");
  btn.disabled = false;
  btn.innerHTML = `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 20h9"/>
      <path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/>
    </svg>
    Save Highlight
  `;
}

// Hide the popup
function hidePopup() {
  if (savePopup) {
    savePopup.style.display = "none";
  }
}

// Generate unique ID
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

// Save the highlight to storage
function saveHighlight() {
  if (!selectedText.trim()) return;
  
  const btn = savePopup.querySelector("#highlight-saver-btn");
  btn.disabled = true;
  btn.innerHTML = `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="spinning">
      <circle cx="12" cy="12" r="10"/>
    </svg>
    Saving...
  `;
  
  const highlight = {
    id: generateId(),
    text: selectedText.trim(),
    pageUrl: window.location.href,
    pageTitle: document.title,
    savedAt: Date.now()
  };
  
  chrome.storage.local.get({ [STORAGE_KEY]: [] }, (data) => {
    const highlights = data[STORAGE_KEY];
    highlights.push(highlight);
    
    chrome.storage.local.set({ [STORAGE_KEY]: highlights }, () => {
      // Show success state
      btn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20 6 9 17l-5-5"/>
        </svg>
        Saved!
      `;
      btn.classList.add("saved");
      
      // Hide popup after a short delay
      setTimeout(() => {
        hidePopup();
        // Clear selection
        window.getSelection()?.removeAllRanges();
      }, 1000);
    });
  });
}

// Handle text selection
function handleSelection(e) {
  // Ignore if clicking on our popup
  if (savePopup && savePopup.contains(e.target)) {
    return;
  }
  
  // Small delay to let selection complete
  setTimeout(() => {
    const selection = window.getSelection();
    const text = selection?.toString().trim();
    
    if (text && text.length > 0) {
      selectedText = text;
      
      // Get selection position
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      
      // Position popup at the top center of selection
      const x = rect.left + rect.width / 2;
      const y = rect.top;
      
      showPopup(x, y);
    } else {
      hidePopup();
    }
  }, 10);
}

// Handle clicks outside to hide popup
function handleClickOutside(e) {
  if (savePopup && !savePopup.contains(e.target)) {
    const selection = window.getSelection();
    const text = selection?.toString().trim();
    
    if (!text) {
      hidePopup();
    }
  }
}

// Handle scroll to reposition or hide popup
function handleScroll() {
  const selection = window.getSelection();
  const text = selection?.toString().trim();
  
  if (text && savePopup && savePopup.style.display !== "none") {
    // Reposition popup
    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top;
    showPopup(x, y);
  }
}

// Initialize
document.addEventListener("mouseup", handleSelection);
document.addEventListener("touchend", handleSelection);
document.addEventListener("click", handleClickOutside);
window.addEventListener("scroll", handleScroll, { passive: true });

// Handle keyboard selection (Shift+Arrow keys, Ctrl+A, etc.)
document.addEventListener("keyup", (e) => {
  if (e.shiftKey || e.key === "a" && (e.ctrlKey || e.metaKey)) {
    handleSelection(e);
  }
});
