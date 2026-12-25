import type { Anchor, Widget } from "../overlay/widgets";
import type { Reward } from "./rewards";

export interface CampaignRewardsWidget extends Widget {
  anchor: Anchor;
  /** oldest first */
  rewards: Reward[];
}
