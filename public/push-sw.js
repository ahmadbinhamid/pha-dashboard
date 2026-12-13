// push-sw.js
// Imported by the generated service worker: shows and opens push alerts.

// Safari revokes push if an alert is received but never shown.
const MUST_SHOW = /AppleWebKit/.test(navigator.userAgent) && !/Chrome\//.test(navigator.userAgent);

const ICON = "/icons/icon-192.png";
// Customers' payment pages share this origin; never take those tabs over.
const isDashboard = (client) => !new URL(client.url).pathname.startsWith("/pay/");

async function dashboardTabs() {
  const tabs = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  return tabs.filter(isDashboard);
}

async function showAlert({ title, body, url, tag }) {
  // A dashboard on screen already shows its own pop-up.
  const onScreen = (await dashboardTabs()).some((tab) => tab.visibilityState === "visible");
  if (onScreen && !MUST_SHOW) return;
  await self.registration.showNotification(title, {
    body,
    icon: ICON,
    badge: ICON,
    tag,
    // Same-tag alerts replace silently otherwise, hiding new chat messages.
    renotify: true,
    data: { url },
  });
}

async function openAlert(path) {
  const target = new URL(path, self.location.origin);
  if (target.origin !== self.location.origin) return;
  const [tab] = await dashboardTabs();
  if (!tab) {
    await self.clients.openWindow(target.href);
    return;
  }
  await tab.focus();
  // The app routes itself, so unsaved work isn't lost to a reload.
  tab.postMessage({ type: "push:navigate", path: target.pathname + target.search });
}

self.addEventListener("push", (event) => {
  if (event.data) event.waitUntil(showAlert(event.data.json()));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(openAlert(event.notification.data?.url ?? "/"));
});
