import type { Anchor, Widget } from "../overlay/widgets";
import type { SavedSearch } from "./saved-search";

export interface SavedSearchesWidget extends Widget {
  anchor: Anchor;
  /** newest first */
  searches: SavedSearch[];
}
