const LIST_ID = "highlights-list";
const STORAGE_KEY = "highlights";

function formatTime(ts) {
  try {
    return new Date(ts).toLocaleString();
  } catch {
    return "";
  }
}

function renderList(highlights) {
  const list = document.getElementById(LIST_ID);
  list.innerHTML = "";

  if (!highlights || highlights.length === 0) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = "No highlights yet. Select text on a page and click Highlight Text.";
    list.appendChild(li);
    return;
  }

  highlights.forEach((item) => {
    const li = document.createElement("li");

    const pText = document.createElement("p");
    pText.className = "highlight-text";
    pText.textContent = item.text ?? "";

    const meta = document.createElement("p");
    meta.className = "highlight-meta";

    const title = document.createElement("span");
    title.className = "title";
    title.textContent = item.pageTitle || item.pageUrl || "—";
    title.title = item.pageUrl || "";

    const time = document.createElement("time");
    time.dateTime = new Date(item.savedAt).toISOString();
    time.textContent = formatTime(item.savedAt);

    meta.appendChild(title);
    meta.appendChild(time);
    li.appendChild(pText);
    li.appendChild(meta);
    list.appendChild(li);
  });
}

function load() {
  chrome.storage.local.get({ [STORAGE_KEY]: [] }, (data) => {
    renderList(data[STORAGE_KEY]);
  });
}

load();

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "local" && Object.prototype.hasOwnProperty.call(changes, STORAGE_KEY)) {
    renderList(changes[STORAGE_KEY].newValue ?? []);
  }
});
