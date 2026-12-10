/* eslint-disable */

declare module "*.vue" {
  import type { DefineComponent } from "vue";
  const component: DefineComponent<{}, {}, any>;
  export default component;
}

declare module "vue3-apexcharts" {
  import type { DefineComponent } from "vue";
  type Chart = DefineComponent<{}, {}, any>;
  const component: Chart & { default?: Chart };
  export default component;
}

declare module "*.json" {
  const value: any;
  export default value;
}
