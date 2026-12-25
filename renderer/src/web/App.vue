<template>
  <div id="app" class="font-poe-sc text-sm">
    <OverlayWindow />
  </div>
</template>

<script setup lang="ts">
import OverlayWindow from "./overlay/OverlayWindow.vue";
</script>

<style lang="postcss">
/* only the icon styles in use: no brand icons, no v4/v5 font names */
@import url("@fortawesome/fontawesome-free/css/fontawesome.min.css");
@import url("@fortawesome/fontawesome-free/css/solid.min.css");
@import url("@fortawesome/fontawesome-free/css/regular.min.css");
/* only the animations in use; a new one needs its file here and, for a class, a rule below */
@import url("animate.css/source/_vars.css");
@import url("animate.css/source/fading_entrances/fadeIn.css");
@import url("animate.css/source/fading_entrances/fadeInRight.css");
@import url("animate.css/source/back_exits/backOutDown.css");
@import url("animate.css/source/sliding_entrances/slideInDown.css");
@import url("animate.css/source/attention_seekers/shakeX.css");
@import url("../assets/font.css");
@tailwind base;
@tailwind components;
@tailwind utilities;

/* animate.css's source files name their classes without the animate__ prefix */
.animate__animated {
  animation-duration: var(--animate-duration);
  animation-fill-mode: both;
}
.animate__fadeIn {
  animation-name: fadeIn;
}
.animate__fadeInRight {
  animation-name: fadeInRight;
}
.animate__backOutDown {
  animation-name: backOutDown;
}

.table-stripped tbody tr:nth-child(odd) {
  background: #353f52;
}

#app {
  height: 100vh;
  display: flex;
  flex-direction: column;
  /* align-items: center; */
  overflow: hidden;
  justify-content: space-between;

  :focus {
    outline: 0;
  }

  button:focus-visible,
  a:focus-visible,
  [tabindex]:focus-visible {
    outline: 1px solid theme("colors.gray.400");
    outline-offset: -1px;
  }
}

.layout-column {
  display: flex;
  flex-direction: column;
  height: 100%;
}

::-webkit-scrollbar {
  width: 0.875rem;
}

::-webkit-scrollbar-track {
  -webkit-box-shadow: inset 0 0 0.375rem rgba(0, 0, 0, 0.3);
}

::-webkit-scrollbar-thumb {
  -webkit-box-shadow: inset 0 0 0.375rem rgba(0, 0, 0, 0.5);
}

input[type="number"]::-webkit-inner-spin-button,
input[type="number"]::-webkit-outer-spin-button {
  -webkit-appearance: none;
}

.btn {
  @apply bg-gray-700;
  @apply px-2 py-1;
  @apply text-gray-400;
  @apply leading-none;
  @apply rounded;
}

/* :where keeps these below a utility such as hover:bg-red-800 on the same button */
.btn:where(:hover:not(:disabled)) {
  @apply bg-gray-600 text-gray-100;
}

.btn:where(:active:not(:disabled)) {
  @apply bg-gray-800;
}

.btn:disabled {
  @apply cursor-not-allowed opacity-50;
}

/* after .btn, or its border and text colour lose to it */
.btn-primary {
  @apply border border-gray-500 text-gray-100;
}

@media (prefers-reduced-motion: reduce) {
  *,
  ::before,
  ::after {
    animation: none !important;
  }
}

/* hit targets for a trackpad, a touch screen or a controller pointer */
.large-controls {
  button,
  select,
  textarea,
  input:not([type="checkbox"], [type="radio"], [type="range"]) {
    min-height: 2.75rem;
  }

  button,
  input[type="number"] {
    min-width: 2.75rem;
  }

  [role="checkbox"],
  [role="radio"],
  [role="switch"],
  button.items-baseline {
    align-items: center;
  }

  [role="checkbox"] > i,
  [role="radio"] > i,
  [role="switch"] > i,
  button > .fa-square,
  button > .fa-check-square {
    min-width: 1.75rem;
    font-size: 1.5rem;
  }

  input[type="checkbox"],
  input[type="radio"] {
    width: 1.5rem;
    height: 1.5rem;
  }

  label:has(input[type="checkbox"]) {
    min-height: 2.75rem;
    align-items: center;
  }

  span.cursor-pointer {
    display: inline-block;
    min-height: 2.75rem;
  }

  /* taller rows: the stats scroll in their own box, and what still does not fit scrolls with the window's content */
  .stat-list {
    max-height: 30vh;
    overflow-y: auto;
  }

  #price-window .layout-column.p-4 {
    overflow-y: auto;
  }

  #price-window .layout-column.p-4 > .layout-column {
    flex-shrink: 0;
  }

  /* the marks of the OCR review stay beside their lines of text */
  .font-mono button {
    min-width: 0;
    min-height: 0;
  }
}

.btn-icon {
  @apply text-xs text-gray-600;
}

@keyframes ring {
  0% {
    -webkit-transform: rotate(-15deg);
    -ms-transform: rotate(-15deg);
    transform: rotate(-15deg);
  }

  2% {
    -webkit-transform: rotate(15deg);
    -ms-transform: rotate(15deg);
    transform: rotate(15deg);
  }

  4% {
    -webkit-transform: rotate(-18deg);
    -ms-transform: rotate(-18deg);
    transform: rotate(-18deg);
  }

  6% {
    -webkit-transform: rotate(18deg);
    -ms-transform: rotate(18deg);
    transform: rotate(18deg);
  }

  8% {
    -webkit-transform: rotate(-22deg);
    -ms-transform: rotate(-22deg);
    transform: rotate(-22deg);
  }

  10% {
    -webkit-transform: rotate(22deg);
    -ms-transform: rotate(22deg);
    transform: rotate(22deg);
  }

  12% {
    -webkit-transform: rotate(-18deg);
    -ms-transform: rotate(-18deg);
    transform: rotate(-18deg);
  }

  14% {
    -webkit-transform: rotate(18deg);
    -ms-transform: rotate(18deg);
    transform: rotate(18deg);
  }

  16% {
    -webkit-transform: rotate(-12deg);
    -ms-transform: rotate(-12deg);
    transform: rotate(-12deg);
  }

  18% {
    -webkit-transform: rotate(12deg);
    -ms-transform: rotate(12deg);
    transform: rotate(12deg);
  }

  20% {
    -webkit-transform: rotate(0deg);
    -ms-transform: rotate(0deg);
    transform: rotate(0deg);
  }
}

.faa-ring {
  animation: ring 2s ease;
  transform-origin-x: 50%;
  transform-origin-y: 0px;
  transform-origin-z: initial;
}
</style>
