export const BADGE_DEFINITIONS = [
  {
    key: "FIRST_TUTORIAL",
    name: "First Step",
    description: "Complete your first tutorial",
    threshold: 1,
  },
  {
    key: "THREE_TUTORIALS",
    name: "Getting Started",
    description: "Complete 3 tutorials",
    threshold: 3,
  },
  {
    key: "FIVE_TUTORIALS",
    name: "On a Roll",
    description: "Complete 5 tutorials",
    threshold: 5,
  },
  {
    key: "TEN_TUTORIALS",
    name: "IoT Enthusiast",
    description: "Complete 10 tutorials",
    threshold: 10,
  },
  {
    key: "TWENTY_FIVE_TUTORIALS",
    name: "IoT Expert",
    description: "Complete 25 tutorials",
    threshold: 25,
  },
] as const;

export type BadgeKey = (typeof BADGE_DEFINITIONS)[number]["key"];
export type BadgeDefinition = (typeof BADGE_DEFINITIONS)[number];
