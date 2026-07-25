import { render } from "preact";
import { registerSW } from "virtual:pwa-register";
import { App } from "./App";
import "./styles.css";

render(<App />, document.getElementById("app")!);

const updateServiceWorker = registerSW({
  onNeedRefresh() {
    window.dispatchEvent(
      new CustomEvent("okami:update-ready", {
        detail: () => updateServiceWorker(true)
      })
    );
  },
  onOfflineReady() {
    window.dispatchEvent(new CustomEvent("okami:offline-ready"));
  }
});
