import {
  Sunrise,
  Utensils,
  Brain,
  Wind,
  PersonStanding,
  Heart,
  Sun,
  HandHeart,
  Infinity,
  Sparkles,
  Moon,
} from "lucide-react";
import {
  PILLAR_DATA,
  isPillarSlug,
  type PillarCategory,
  type PillarData,
  type PillarSlug,
} from "@domain/pillars";

export { TOTAL_JOURNEY_DAYS } from "@domain/journey-day";
export { isPillarSlug };
export type { PillarCategory, PillarSlug };

export interface Pillar extends PillarData {
  icon: typeof Sunrise;
  color: string;
  bgColor: string;
  /** Hero image path served from /public - used on rich pillar cards. */
  image: string;
}

type PillarUi = Pick<Pillar, "icon" | "color" | "bgColor" | "image">;

const UI: Record<PillarSlug, PillarUi> = {
  "morning-initiation": { icon: Sunrise, color: "#FFD700", bgColor: "bg-yellow-500/20", image: "/images/pillars/pillar-morning-initiation.jpg" },
  "nutrition-fasting": { icon: Utensils, color: "#4CAF50", bgColor: "bg-green-500/20", image: "/images/pillars/pillar-nutrition-fasting.jpg" },
  "thoughts-intention": { icon: Brain, color: "#9C27B0", bgColor: "bg-purple-500/20", image: "/images/pillars/pillar-thoughts-intention.jpg" },
  "breathing-meditation": { icon: Wind, color: "#00BCD4", bgColor: "bg-cyan-500/20", image: "/images/pillars/pillar-breathing-meditation.jpg" },
  "movement": { icon: PersonStanding, color: "#FF5722", bgColor: "bg-orange-500/20", image: "/images/pillars/pillar-movement.jpg" },
  "healing-meditation": { icon: Heart, color: "#E91E63", bgColor: "bg-pink-500/20", image: "/images/pillars/pillar-healing-meditation.jpg" },
  "gratitude": { icon: HandHeart, color: "#8BC34A", bgColor: "bg-lime-500/20", image: "/images/pillars/pillar-gratitude.jpg" },
  "sandhya-meditation": { icon: Sun, color: "#FFC107", bgColor: "bg-amber-500/20", image: "/images/pillars/pillar-sandhya-meditation.jpg" },
  "brahman-connection": { icon: Infinity, color: "#673AB7", bgColor: "bg-violet-500/20", image: "/images/pillars/pillar-brahman-connection.jpg" },
  "divine-manifestation": { icon: Sparkles, color: "#A855F7", bgColor: "bg-purple-500/20", image: "/images/pillars/pillar-divine-manifestation.jpg" },
  "sleep-optimization": { icon: Moon, color: "#3F51B5", bgColor: "bg-indigo-500/20", image: "/images/pillars/pillar-sleep-optimization.jpg" },
};

export const PILLARS: Pillar[] = PILLAR_DATA.map((p) => ({ ...p, ...UI[p.slug] }));

export const getPillarBySlug = (slug: string): Pillar | undefined =>
  PILLARS.find((p) => p.slug === slug);

export const getPillarsByCategory = (category: PillarCategory): Pillar[] =>
  PILLARS.filter((p) => p.category === category);
