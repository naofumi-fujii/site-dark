// Turns the dark colors on and off per site. A site is identified by its match pattern, such as "https://example.com/*".
import { SITE_CSS } from "./sites.js";

// Sites that are dark from the start
const DEFAULT_SITES = chrome.runtime.getManifest().host_permissions;

// Tells whether a match pattern covers the URL
function covers(site, url) {
  const [protocol, , host] = site.split("/");
  if (url.protocol !== protocol) return false;
  return host.startsWith("*.") ? `.${url.hostname}`.endsWith(host.slice(1)) : url.hostname === host;
}

// Returns the site of a tab, or undefined for a page that cannot be changed, such as chrome:// pages.
// Chrome tells the URL only after a click on the icon, or for a site the extension has access to.
function siteOf(tab) {
  if (!/^https?:/.test(tab.url)) return undefined;
  const url = new URL(tab.url);
  const known = [...DEFAULT_SITES, ...Object.keys(SITE_CSS)];
  return known.find((site) => covers(site, url)) ?? `${url.protocol}//${url.hostname}/*`;
}

// Lists the CSS files of a site
function cssOf(site) {
  return ["dark.css", SITE_CSS[site]].filter(Boolean);
}

// Reads the on/off state of every known site: the defaults, overwritten by what the user chose
async function loadStates() {
  const defaults = Object.fromEntries(DEFAULT_SITES.map((site) => [site, true]));
  return { ...defaults, ...(await chrome.storage.local.get()) };
}

// Makes Chrome add the CSS of the sites that are on before their pages are painted.
// Chrome keeps the list across restarts, but drops it when the extension is updated.
async function registerSites(states) {
  await chrome.scripting.unregisterContentScripts();
  await chrome.scripting.registerContentScripts(
    Object.keys(states)
      .filter((site) => states[site])
      .map((site) => ({ id: site, matches: [site], css: cssOf(site), runAt: "document_start" })),
  );
}

// Shows the state on the toolbar icon of a tab
async function showState({ id: tabId }, on) {
  await chrome.action.setBadgeText({ tabId, text: on ? "ON" : "" });
  await chrome.action.setTitle({ tabId, title: on ? "このサイトを元の配色に戻す" : "このサイトを暗い配色にする" });
}

// Changes a page that is already open (dark.css reads the mark)
async function changePage({ id: tabId }, site, on) {
  if (on) await chrome.scripting.insertCSS({ target: { tabId }, files: cssOf(site) });
  await chrome.scripting.executeScript({
    target: { tabId },
    func: (on) => {
      if (on) delete document.documentElement.dataset.siteDark;
      else document.documentElement.dataset.siteDark = "off";
    },
    args: [on],
  });
}

// Changes every open page of a site. Tabs that cannot be changed, such as error pages, are left alone.
async function changeOpenTabs(site, on) {
  const tabs = await chrome.tabs.query({ url: site });
  await Promise.allSettled(tabs.flatMap((tab) => [showState(tab, on), changePage(tab, site, on)]));
}

chrome.runtime.onInstalled.addListener(async () => {
  const states = await loadStates();
  await registerSites(states);
  for (const site of Object.keys(states)) {
    if (states[site]) await changeOpenTabs(site, true);
  }
});

chrome.action.onClicked.addListener(async (tab) => {
  const site = siteOf(tab);
  if (!site) return;

  // Both have to be called before any await: Chrome shows the permission dialog only in direct response to the click
  const hadAccess = chrome.permissions.contains({ origins: [site] });
  const hasAccess = await chrome.permissions.request({ origins: [site] });
  if (!hasAccess) return;

  // One at a time, so that a double click turns the site on and off again
  await navigator.locks.request("toggle", async () => {
    const states = await loadStates();
    // Without access the page was not dark, whatever was saved
    const on = !(states[site] && (await hadAccess));
    await chrome.storage.local.set({ [site]: on });
    await registerSites({ ...states, [site]: on });
    await changeOpenTabs(site, on);
  });
});

// Chrome clears the icon's state on every page load
chrome.tabs.onUpdated.addListener(async (tabId, change, tab) => {
  const site = change.status && siteOf(tab);
  if (!site) return;
  const states = await loadStates();
  if (!(site in states)) return;

  const updates = [showState(tab, states[site])];
  // The back button can bring back a page that Chrome kept from before the site was switched
  if (change.status === "complete") updates.push(changePage(tab, site, states[site]));
  await Promise.allSettled(updates);
});
