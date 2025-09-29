const STORAGE_KEY = "lastClaimedAt";
const ALARM_NAME = "dailyReminderAlarm";
const HOURLY_ALARM = "hourlyNagAlarm";

const REMIND_INTERVAL_MINUTES = 60 * 24; // 24 hours
const NAG_INTERVAL_MINUTES = 60; // 1 hour

async function scheduleNextDailyAlarm() {
  await chrome.alarms.clearAll();
  chrome.alarms.create(ALARM_NAME, { delayInMinutes: REMIND_INTERVAL_MINUTES });
  console.log("Scheduled next daily alarm in", REMIND_INTERVAL_MINUTES, "minutes");
}

async function scheduleHourlyNag() {
  await chrome.alarms.clearAll();
  chrome.alarms.create(HOURLY_ALARM, { delayInMinutes: NAG_INTERVAL_MINUTES, periodInMinutes: NAG_INTERVAL_MINUTES });
  console.log("Scheduled hourly nag until claimed");
}

async function getTimeRemainingMs() {
  const { [STORAGE_KEY]: last } = await chrome.storage.local.get(STORAGE_KEY);
  if (!last) return 0;
  const elapsed = Date.now() - last;
  return Math.max(0, 24 * 3600 * 1000 - elapsed);
}

// Fire when alarms trigger
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === ALARM_NAME || alarm.name === HOURLY_ALARM) {
    const msLeft = await getTimeRemainingMs();

    if (msLeft > 0) {
      // still within 24h window, do nothing
      return;
    }

    // Send reminder notification
    chrome.notifications.create({
      type: "basic",
      iconUrl: "icons/icon48.png",
      title: "Stake Daily Bonus",
      message: "Time to claim your Stake.us daily bonus! Click to open the site.",
      priority: 2
    });

    chrome.action.setBadgeText({ text: "CLAIM" });
    chrome.action.setBadgeBackgroundColor({ color: "#FF6A00" });

    // If this was the 24h alarm, switch to hourly nagging
    if (alarm.name === ALARM_NAME) {
      await scheduleHourlyNag();
    }
  }
});

// Notification click opens Stake.us
chrome.notifications.onClicked.addListener(() => {
  chrome.tabs.create({ url: "https://stake.us" });
  chrome.action.setBadgeText({ text: "" });
});

// Messages from popup or content
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "mark-claimed") {
    const now = Date.now();
    chrome.storage.local.set({ [STORAGE_KEY]: now }, async () => {
      await scheduleNextDailyAlarm();
      chrome.action.setBadgeText({ text: "" });
      sendResponse({ status: "ok", claimedAt: now });
    });
    return true;
  }

  if (message?.type === "reset-claim") {
    chrome.storage.local.remove(STORAGE_KEY, async () => {
      await scheduleNextDailyAlarm();
      chrome.action.setBadgeText({ text: "" });
      sendResponse({ status: "reset" });
    });
    return true;
  }

  if (message?.type === "get-status") {
    (async () => {
      const { [STORAGE_KEY]: last } = await chrome.storage.local.get(STORAGE_KEY);
      const msLeft = await getTimeRemainingMs();
      sendResponse({ lastClaimedAt: last || null, msUntilNext: msLeft });
    })();
    return true;
  }
});

// On install or startup
chrome.runtime.onInstalled.addListener(scheduleNextDailyAlarm);
chrome.runtime.onStartup.addListener(scheduleNextDailyAlarm);
