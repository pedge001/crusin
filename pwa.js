const install = document.querySelector("#install");
const status = document.querySelector("#availability");
const dialog = document.querySelector("#appHelp");
const standalone = matchMedia("(display-mode: standalone)");
let promptEvent;
function installed() {
  install.hidden = standalone.matches || navigator.standalone === true;
}
installed();
standalone.addEventListener?.("change", installed);
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  promptEvent = e;
});
window.addEventListener("appinstalled", () => {
  promptEvent = null;
  install.hidden = true;
  dialog.close();
});
install.onclick = async () => {
  if (promptEvent) {
    const event = promptEvent;
    promptEvent = null;
    await event.prompt();
    return;
  }
  const ios =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  document.querySelector("#instructions").textContent = ios
    ? "In Safari, tap Share, then Add to Home Screen. If prompted, enable Open as Web App and tap Add."
    : "Open your browser menu and choose Install Pacific Rush or Add to Home Screen. In Safari on Mac, use File → Add to Dock.";
  dialog.showModal();
};
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) dialog.close();
});
let ready = !!navigator.serviceWorker?.controller;
let registration;
function update() {
  if (registration?.waiting && navigator.serviceWorker.controller) {
    status.textContent = "Update ready · Close all game tabs and reopen";
    return;
  }
  status.textContent = ready
    ? navigator.onLine
      ? "Offline ready"
      : "Offline · Local times"
    : "Online only";
}
window.addEventListener("online", update);
window.addEventListener("offline", update);
if ("serviceWorker" in navigator && window.isSecureContext) {
  if (ready) update();
  navigator.serviceWorker
    .register("./sw.js", { updateViaCache: "none" })
    .then((reg) => {
      registration = reg;
      update();
      const watch = () => {
        const worker = reg.installing;
        worker?.addEventListener("statechange", () => {
          if (
            worker.state === "installed" &&
            navigator.serviceWorker.controller
          )
            status.textContent =
              "Update ready · Close all game tabs and reopen";
        });
      };
      watch();
      reg.addEventListener("updatefound", watch);
      return navigator.serviceWorker.ready;
    })
    .then(() => {
      ready = true;
      update();
    })
    .catch(update);
} else update();
