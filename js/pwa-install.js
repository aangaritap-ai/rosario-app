export function setupInstallPrompt() {
  let deferredEvent = null;
  let closed = false;
  const banner = document.getElementById("install-banner");
  const btnInstall = document.getElementById("btn-install");
  const btnDismiss = document.getElementById("btn-dismiss-install");
  if (!banner) return;
  const defaultText = banner.querySelector(".install-text").textContent;

  const dismissedKey = "rosario_install_dismissed_v2";
  const alreadyDismissed = localStorage.getItem(dismissedKey) === "1";
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;

  const isIOS = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  const isAndroid = /android/i.test(window.navigator.userAgent);

  const showInstructions = (text) => {
    banner.querySelector(".install-text").textContent = text;
    btnInstall.hidden = true;
    banner.hidden = false;
  };

  if (isStandalone || alreadyDismissed) {
    banner.hidden = true;
  } else if (isIOS) {
    showInstructions("Para instalar: toca Compartir (⬆) y luego «Agregar a pantalla de inicio».");
  } else {
    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      deferredEvent = event;
      if (closed) return;
      banner.querySelector(".install-text").textContent = defaultText;
      btnInstall.hidden = false;
      banner.hidden = false;
    });
    window.addEventListener("appinstalled", () => {
      banner.hidden = true;
    });
    // Hay navegadores que no ofrecen el botón automático: ahí explicamos cómo hacerlo.
    if (isAndroid) {
      setTimeout(() => {
        if (!deferredEvent && !closed) {
          showInstructions("Para instalar: abre esta página en Chrome, toca el menú ⋮ y luego «Agregar a la pantalla principal».");
        }
      }, 5000);
    }
  }

  if (btnInstall) {
    btnInstall.addEventListener("click", async () => {
      if (!deferredEvent) return;
      const event = deferredEvent;
      deferredEvent = null; // el navegador solo permite usarlo una vez
      closed = true;
      banner.hidden = true;
      await event.prompt();
    });
  }
  if (btnDismiss) {
    btnDismiss.addEventListener("click", () => {
      closed = true;
      banner.hidden = true;
      try {
        localStorage.setItem(dismissedKey, "1");
      } catch (e) {
        /* sin almacenamiento disponible, simplemente ocultamos por esta sesión */
      }
    });
  }
}
