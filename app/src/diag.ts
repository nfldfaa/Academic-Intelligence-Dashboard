/* Diagnostik sementara: tampilkan error global di layar. */
const show = (msg: string) => {
  let el = document.getElementById("diag");
  if (!el) {
    el = document.createElement("pre");
    el.id = "diag";
    el.setAttribute("role", "alert");
    el.style.cssText = "position:fixed;left:8px;right:8px;bottom:8px;z-index:99999;background:#fff;color:#b00;font:12px monospace;padding:8px;border:1px solid #b00;white-space:pre-wrap;max-height:50vh;overflow:auto";
    document.body.appendChild(el);
  }
  el.textContent += msg + "\n";
};
window.addEventListener("error", (e) => show("error: " + (e.error?.stack || e.message)));
window.addEventListener("unhandledrejection", (e) => show("rejection: " + String((e.reason as Error)?.stack || e.reason)));
const orig = console.error;
console.error = (...a: unknown[]) => {
  show("console.error: " + a.map((x) => (x instanceof Error ? x.stack : String(x))).join(" ").slice(0, 1500));
  orig(...a);
};
new MutationObserver(() => {
  const r = document.getElementById("root");
  if (r && !r.childElementCount) show("root kosong pada " + location.hash);
}).observe(document.getElementById("root")!, { childList: true });
export {};
