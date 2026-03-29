const LIST_ID = "highlights-list";
const STORAGE_KEY = "highlights";
const APIKEY_KEY = "gemini_api_key";
const MODEL_STORAGE_KEY = "gemini_model_id";

/**
 * Default model for new installs — aligns with Gemini API free (unpaid) tier Flash lineup
 * (late March 2026): prefer Flash / Flash-Lite, not Pro. Use “List models” for exact ids.
 * Typical free-tier options: gemini-3-flash, gemini-3.1-flash-lite, gemini-2.5-flash,
 * gemini-2.5-flash-lite.
 */
const DEFAULT_GEMINI_MODEL = "gemini-3-flash-preview";

/**
 * Stored ids that are outdated or off free-tier defaults; rewritten once to the replacement.
 */
const DEPRECATED_GEMINI_MODEL_IDS = {
  "gemini-3-pro-preview": "gemini-3.1-pro-preview",
  "gemini-3.0-pro-preview": "gemini-3.1-pro-preview",
  "gemini-2.0-flash": "gemini-3-flash-preview",
};

const GEMINI_LIST_MODELS_BASE =
  "https://generativelanguage.googleapis.com/v1beta/models";

// Format timestamp to readable date
function formatTime(ts) {
  try {
    const date = new Date(ts);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined
    });
  } catch {
    return "";
  }
}

// Update stats bar
function updateStats(count) {
  const statsEl = document.getElementById("highlight-count");
  const clearBtn = document.getElementById("clear-all-btn");
  
  statsEl.textContent = `${count} highlight${count !== 1 ? "s" : ""}`;
  clearBtn.disabled = count === 0;
}

// Render highlights list
function renderList(highlights) {
  const list = document.getElementById(LIST_ID);
  list.innerHTML = "";

  if (!highlights || highlights.length === 0) {
    updateStats(0);
    const li = document.createElement("li");
    li.className = "empty";
    li.innerHTML = `
      <svg class="empty-icon" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 20h9"/>
        <path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/>
      </svg>
      <span>No highlights yet</span><br/>
      <small style="font-style: normal; opacity: 0.7;">Select text on any page to save it here</small>
    `;
    list.appendChild(li);
    return;
  }

  updateStats(highlights.length);

  // Sort by most recent first
  const sorted = [...highlights].sort((a, b) => b.savedAt - a.savedAt);

  sorted.forEach((item, index) => {
    const li = document.createElement("li");
    li.dataset.id = item.id;

    // Highlight text
    const pText = document.createElement("p");
    pText.className = "highlight-text";
    pText.textContent = item.text ?? "";

    // Meta info
    const meta = document.createElement("div");
    meta.className = "highlight-meta";

    const title = document.createElement("span");
    title.className = "title";
    title.textContent = item.pageTitle || "Untitled page";
    title.title = item.pageTitle || "";

    const urlLink = document.createElement("a");
    urlLink.className = "url";
    urlLink.href = item.pageUrl || "#";
    urlLink.textContent = item.pageUrl || "";
    urlLink.target = "_blank";
    urlLink.rel = "noopener noreferrer";

    const time = document.createElement("time");
    time.dateTime = new Date(item.savedAt).toISOString();
    time.textContent = formatTime(item.savedAt);

    meta.appendChild(title);
    if (item.pageUrl) meta.appendChild(urlLink);
    meta.appendChild(time);

    // Action buttons
    const actions = document.createElement("div");
    actions.className = "highlight-actions";

    // Copy button
    const copyBtn = document.createElement("button");
    copyBtn.className = "btn-action btn-copy";
    copyBtn.innerHTML = `
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>
        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>
      </svg>
      Copy
    `;
    copyBtn.onclick = () => copyHighlight(item.text, copyBtn);

    // Summarize button
    const summarizeBtn = document.createElement("button");
    summarizeBtn.className = "btn-action btn-summarize";
    summarizeBtn.innerHTML = `
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 3v18"/>
        <rect width="18" height="18" x="3" y="3" rx="2"/>
        <path d="M3 12h18"/>
      </svg>
      Summarize
    `;
    summarizeBtn.onclick = () => summarizeHighlight(item.text, summarizeBtn);

    // Delete button
    const deleteBtn = document.createElement("button");
    deleteBtn.className = "btn-action btn-delete";
    deleteBtn.innerHTML = `
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 6h18"/>
        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
      </svg>
      Delete
    `;
    deleteBtn.onclick = () => deleteHighlight(item.id);

    actions.appendChild(copyBtn);
    actions.appendChild(summarizeBtn);
    actions.appendChild(deleteBtn);

    li.appendChild(pText);
    li.appendChild(meta);
    li.appendChild(actions);
    list.appendChild(li);
  });
}

// Copy highlight text
async function copyHighlight(text, btn) {
  try {
    await navigator.clipboard.writeText(text);
    btn.classList.add("copied");
    btn.innerHTML = `
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M20 6 9 17l-5-5"/>
      </svg>
      Copied!
    `;
    setTimeout(() => {
      btn.classList.remove("copied");
      btn.innerHTML = `
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>
          <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>
        </svg>
        Copy
      `;
    }, 2000);
  } catch (err) {
    console.error("Failed to copy:", err);
  }
}

// Delete a highlight
function deleteHighlight(id) {
  chrome.storage.local.get({ [STORAGE_KEY]: [] }, (data) => {
    const highlights = data[STORAGE_KEY].filter((h) => h.id !== id);
    chrome.storage.local.set({ [STORAGE_KEY]: highlights });
  });
}

// Clear all highlights
function clearAllHighlights() {
  if (confirm("Are you sure you want to delete all highlights?")) {
    chrome.storage.local.set({ [STORAGE_KEY]: [] });
  }
}

// Get API key
async function getApiKey() {
  return new Promise((resolve) => {
    chrome.storage.local.get({ [APIKEY_KEY]: "" }, (data) => {
      resolve(data[APIKEY_KEY]);
    });
  });
}

// Save API key
function saveApiKey(key) {
  chrome.storage.local.set({ [APIKEY_KEY]: key });
}

function saveGeminiModelId(modelId) {
  chrome.storage.local.set({ [MODEL_STORAGE_KEY]: modelId });
}

function resolveGeminiModelId(raw) {
  const id = String(raw || DEFAULT_GEMINI_MODEL).trim() || DEFAULT_GEMINI_MODEL;
  return DEPRECATED_GEMINI_MODEL_IDS[id] || id;
}

function getGeminiModelId() {
  return new Promise((resolve) => {
    chrome.storage.local.get({ [MODEL_STORAGE_KEY]: DEFAULT_GEMINI_MODEL }, (data) => {
      const stored = data[MODEL_STORAGE_KEY];
      const resolved = resolveGeminiModelId(stored);
      const storedNorm = stored == null ? null : String(stored).trim();
      if (storedNorm != null && storedNorm !== resolved) {
        chrome.storage.local.set({ [MODEL_STORAGE_KEY]: resolved }, () => resolve(resolved));
        return;
      }
      resolve(resolved);
    });
  });
}

/** Strip `models/` prefix from API `name` field. */
function modelResourceToId(resourceName) {
  return String(resourceName || "").replace(/^models\//, "");
}

/**
 * GET https://generativelanguage.googleapis.com/v1beta/models (paginated).
 */
async function fetchAllGeminiModels(apiKey) {
  const collected = [];
  let pageToken = null;
  do {
    const params = new URLSearchParams({
      key: apiKey,
      pageSize: "100",
    });
    if (pageToken) params.set("pageToken", pageToken);
    const url = `${GEMINI_LIST_MODELS_BASE}?${params.toString()}`;
    const response = await fetch(url);
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || "ListModels request failed");
    }
    collected.push(...(data.models || []));
    pageToken = data.nextPageToken || null;
  } while (pageToken);
  return collected;
}

/** Models that declare `generateContent` in supportedGenerationMethods. */
async function listGeminiModelsForGenerateContent(apiKey) {
  const all = await fetchAllGeminiModels(apiKey);
  return all.filter((m) =>
    (m.supportedGenerationMethods || []).includes("generateContent")
  );
}

// Show API key modal
function showApiKeyModal() {
  document.getElementById("apikey-modal").classList.remove("hidden");
  chrome.storage.local.get(
    { [APIKEY_KEY]: "", [MODEL_STORAGE_KEY]: DEFAULT_GEMINI_MODEL },
    (data) => {
      document.getElementById("apikey-input").value = data[APIKEY_KEY] || "";
      const storedModel = data[MODEL_STORAGE_KEY];
      const resolved = resolveGeminiModelId(storedModel);
      const storedNorm =
        storedModel == null ? null : String(storedModel).trim();
      if (storedNorm != null && storedNorm !== resolved) {
        saveGeminiModelId(resolved);
      }
      document.getElementById("gemini-model-input").value = resolved;
      const status = document.getElementById("models-list-status");
      if (status) status.textContent = "";
    }
  );
}

// Hide API key modal
function hideApiKeyModal() {
  document.getElementById("apikey-modal").classList.add("hidden");
}

// Show summary modal
function showSummaryModal() {
  const modal = document.getElementById("summary-modal");
  const content = document.getElementById("summary-content");
  content.innerHTML = `
    <div class="loading-spinner"></div>
    <p style="text-align: center;">Generating summary...</p>
  `;
  modal.classList.remove("hidden");
}

// Hide summary modal
function hideSummaryModal() {
  document.getElementById("summary-modal").classList.add("hidden");
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Summarize highlight using Google Gemini
async function summarizeHighlight(text, btn) {
  const apiKey = await getApiKey();

  if (!apiKey) {
    showApiKeyModal();
    return;
  }

  btn.disabled = true;
  btn.innerHTML = `
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="spinning">
      <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
    </svg>
    Loading...
  `;

  showSummaryModal();

  const modelId = await getGeminiModelId();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    modelId
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            {
              text: "You are a helpful assistant that provides concise summaries. Summarize the user's text in 2-3 sentences, capturing the key points.",
            },
          ],
        },
        contents: [
          {
            role: "user",
            parts: [{ text }],
          },
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 512,
        },
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      let msg = data.error?.message || "API request failed";
      if (/not found|ListModels/i.test(msg)) {
        msg +=
          " Open the API key dialog, click “List models”, and choose a model id that supports generateContent.";
      }
      throw new Error(msg);
    }

    const parts = data.candidates?.[0]?.content?.parts ?? [];
    const summary = parts
      .map((p) => p.text)
      .filter(Boolean)
      .join("")
      .trim();

    if (!summary) {
      const block = data.promptFeedback?.blockReason;
      throw new Error(
        block
          ? `Response blocked (${block}). Try different text or check API settings.`
          : "No summary returned. Try again or pick a different model in the extension code."
      );
    }

    document.getElementById("summary-content").innerHTML = `
      <p class="summary-text">${escapeHtml(summary)}</p>
    `;
  } catch (err) {
    document.getElementById("summary-content").innerHTML = `
      <div class="error-message">
        <strong>Error:</strong> ${escapeHtml(err.message)}
      </div>
    `;
  } finally {
    btn.disabled = false;
    btn.innerHTML = `
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 3v18"/>
        <rect width="18" height="18" x="3" y="3" rx="2"/>
        <path d="M3 12h18"/>
      </svg>
      Summarize
    `;
  }
}

// Load highlights from storage
function load() {
  chrome.storage.local.get({ [STORAGE_KEY]: [] }, (data) => {
    renderList(data[STORAGE_KEY]);
  });
}

// Initialize
document.addEventListener("DOMContentLoaded", () => {
  load();

  // Clear all button
  document.getElementById("clear-all-btn").onclick = clearAllHighlights;

  // Modal close buttons
  document.getElementById("close-modal").onclick = hideSummaryModal;
  document.getElementById("close-apikey-modal").onclick = hideApiKeyModal;

  // Click backdrop to close modals
  document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
    backdrop.onclick = (e) => {
      e.target.closest(".modal").classList.add("hidden");
    };
  });

  // Save API key + model id
  document.getElementById("save-apikey-btn").onclick = () => {
    const key = document.getElementById("apikey-input").value.trim();
    const model =
      document.getElementById("gemini-model-input").value.trim() ||
      DEFAULT_GEMINI_MODEL;
    if (key) {
      saveApiKey(key);
      saveGeminiModelId(model);
      hideApiKeyModal();
    }
  };

  document.getElementById("list-models-btn").onclick = async () => {
    const key = document.getElementById("apikey-input").value.trim();
    const status = document.getElementById("models-list-status");
    const datalist = document.getElementById("gemini-models-datalist");
    if (!key) {
      status.textContent = "Enter your API key first, then list models.";
      return;
    }
    status.textContent = "Calling ListModels…";
    datalist.innerHTML = "";
    try {
      const models = await listGeminiModelsForGenerateContent(key);
      datalist.innerHTML = models
        .map((m) => {
          const id = modelResourceToId(m.name);
          return `<option value="${escapeHtml(id)}"></option>`;
        })
        .join("");
      status.textContent = `${models.length} model(s) support generateContent — use suggestions or type an id, then Save.`;
    } catch (e) {
      status.textContent = e.message || "ListModels failed.";
    }
  };
});

// Listen for storage changes
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && Object.prototype.hasOwnProperty.call(changes, STORAGE_KEY)) {
    renderList(changes[STORAGE_KEY].newValue ?? []);
  }
});
