const openSiteBtn = document.getElementById("openSite");
const claimedBtn = document.getElementById("claimed");
const resetBtn = document.getElementById("reset");
const statusEl = document.getElementById("status");
const countdownEl = document.getElementById("countdown");

function msToHms(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${h}h ${m}m ${s}s`;
}

function refreshStatus() {
  chrome.runtime.sendMessage({ type: "get-status" }, (resp) => {
    if (!resp) return;
    const { lastClaimedAt, msUntilNext } = resp;
    if (!lastClaimedAt) {
      statusEl.textContent = "Not claimed yet (or reset).";
      countdownEl.textContent = "";
    } else {
      const date = new Date(lastClaimedAt);
      statusEl.textContent = `Last claimed: ${date.toLocaleString()}`;
      countdownEl.textContent = `Time until next reminder: ${msToHms(msUntilNext)}`;
    }
  });
}

openSiteBtn.addEventListener("click", () => {
  chrome.tabs.create({ url: "https://stake.us" });
  chrome.action.setBadgeText({ text: "" });
});

claimedBtn.addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "mark-claimed" }, () => {
    refreshStatus();
  });
});

resetBtn.addEventListener("click", () => {
  chrome.runtime.sendMessage({ type: "reset-claim" }, () => {
    refreshStatus();
  });
});

setInterval(refreshStatus, 1000);
refreshStatus();
