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
      // a button already down is not a new press
      let held = pressStep(false, navigator.getGamepads(), buttons).held;
      // The timer sends nothing by itself: it only notices the player's press.
      const timer = setInterval(() => {
        const step = pressStep(held, navigator.getGamepads(), buttons);
        held = step.held;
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
