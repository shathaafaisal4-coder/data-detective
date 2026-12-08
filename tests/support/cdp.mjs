// Minimal Chrome DevTools Protocol driver (no extra dependency): launches the installed
// Chrome headless with a fresh profile and gives a small page API for tests.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(p => p && existsSync(p));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let nextPort = 9400 + Math.floor(Math.random() * 400);

export async function launch() {
  if (!CHROME) throw new Error("Chrome not found (set CHROME_PATH)");
  const prof = mkdtempSync(join(tmpdir(), "dd-cdp-")), port = nextPort++;
  const cp = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, "--no-first-run", "--no-default-browser-check",
    "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "about:blank"], { stdio: "ignore" });
  let tabs;
  for (let i = 0; i < 100; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (tabs.some(t => t.type === "page")) break; } catch { } await sleep(150); }
  const ws = new WebSocket(tabs.find(t => t.type === "page").webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const pend = new Map(); const errors = []; const failed = [];
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
    if (m.method === "Runtime.exceptionThrown") errors.push("exception: " + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).slice(0, 300));
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push("console.error: " + m.params.args.map(a => a.value ?? a.description).join(" ").slice(0, 300));
    if (m.method === "Log.entryAdded" && m.params.entry.level === "error" && !/net::ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(m.params.entry.text)) errors.push("log: " + m.params.entry.text.slice(0, 300));
    if (m.method === "Network.loadingFailed" && !m.params.canceled) failed.push(m.params.errorText);
  };
  const send = (method, params = {}) => new Promise((r, j) => { const i = ++id; pend.set(i, m => m.error ? j(new Error(method + ": " + m.error.message)) : r(m.result)); ws.send(JSON.stringify({ id: i, method, params })); });
  await send("Runtime.enable"); await send("Log.enable"); await send("Network.enable"); await send("Page.enable");
  const page = {
    errors, failed, send,
    async size(w, h) { await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 }); },
    async goto(url, wait = 2500) { await send("Page.navigate", { url }); await sleep(wait); },
    async eval(expr) {
      const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error("eval failed: " + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
      return r.result.value;
    },
    async waitFor(expr, timeout = 15000, every = 150) {
      const t0 = Date.now();
      for (;;) { const v = await page.eval(expr).catch(() => null); if (v) return v; if (Date.now() - t0 > timeout) throw new Error("timeout waiting for: " + expr); await sleep(every); }
    },
    async key(key, code, text) {
      if (text == null && key === "Enter") text = String.fromCharCode(13);
      await send("Input.dispatchKeyEvent", { type: "keyDown", key, code, text, windowsVirtualKeyCode: { Tab: 9, Enter: 13, Escape: 27, ArrowDown: 40 }[key] });
      await send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: { Tab: 9, Enter: 13, Escape: 27, ArrowDown: 40 }[key] });
    },
    async type(text) { await send("Input.insertText", { text }); },
    async offline(on) { await send("Network.emulateNetworkConditions", { offline: on, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); },
    async shot(file) {
      const lm = (await send("Page.getLayoutMetrics")).cssContentSize, v = await page.eval("[innerWidth, innerHeight]");
      const r = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width: v[0], height: Math.min(Math.max(lm.height, v[1]), 6000), scale: 1 } });
      const { writeFileSync } = await import("node:fs"); writeFileSync(file, Buffer.from(r.data, "base64"));
    },
    // screenshot of a scrolling overlay at its full height: the viewport is stretched to the panel, then restored
    async shotPanel(file, panelExpr) {
      const [w, h, mobile] = await page.eval("[innerWidth, innerHeight, innerWidth < 600]");
      const full = await page.eval(`(${panelExpr}).scrollHeight`);
      await send("Emulation.setDeviceMetricsOverride", { width: w, height: Math.min(full, 7000), deviceScaleFactor: 1, mobile });
      await sleep(400);
      const r = await send("Page.captureScreenshot", { format: "png" });
      const { writeFileSync } = await import("node:fs"); writeFileSync(file, Buffer.from(r.data, "base64"));
      await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile });
    },
    async close() { try { ws.close(); } catch { } cp.kill(); await sleep(300); try { rmSync(prof, { recursive: true, force: true }); } catch { } }
  };
  return page;
}
export { sleep };
