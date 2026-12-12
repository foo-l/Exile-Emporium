import { onBeforeUnmount, ref } from "vue";

const CHECK_MARK_MS = 2000;

/** Copies text to the clipboard and shows a check mark for two seconds afterwards. */
export function useCopyFeedback() {
  const copied = ref(false);
  let resetCopied: ReturnType<typeof setTimeout> | undefined;
  onBeforeUnmount(() => clearTimeout(resetCopied));

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // the browser refused: the check mark stays away
      copied.value = false;
      return;
    }
    copied.value = true;
    clearTimeout(resetCopied);
    resetCopied = setTimeout(() => (copied.value = false), CHECK_MARK_MS);
  }

  return { copied, copy };
}
