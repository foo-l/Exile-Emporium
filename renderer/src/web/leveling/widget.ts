import { Anchor, Widget } from "../overlay/widgets";

export interface XpWidget extends Widget {
  anchor: Anchor;
  showExp: boolean;
  /** Shows and hides the widget. Configs saved before it have no such field. */
  toggleKey?: string | null;
}
