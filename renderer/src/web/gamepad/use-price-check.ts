import { watch } from "vue";
import { AppConfig } from "@/web/Config";
import { Host } from "@/web/background/IPC";
import { pressStep } from "./buttons";

const GAMEPAD_POLL_MS = 50;

/** Polls the controllers while a button is chosen; only the overlay window sends. */
export function useGamepadPriceCheck() {
  if (!Host.isElectron) return;

  watch(
    () => AppConfig().gamepadPriceCheck.join(),
    (_, __, onCleanup) => {
      const buttons = [...AppConfig().gamepadPriceCheck];
      if (!buttons.length) return;
      let { released } = pressStep(new Set(), navigator.getGamepads(), buttons);
      // The timer sends nothing by itself: it only notices the player's press.
      const timer = setInterval(() => {
        const step = pressStep(released, navigator.getGamepads(), buttons);
        released = step.released;
        if (step.pressed) {
          Host.sendEvent({
            name: "OVERLAY->MAIN::gamepad-price-check",
            payload: undefined,
          });
        }
      }, GAMEPAD_POLL_MS);
      onCleanup(() => clearInterval(timer));
    },
    { immediate: true },
  );
}
