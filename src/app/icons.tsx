import type { Mood, Place } from "../lib/types";

// Simple line drawings on a 24 by 24 grid.
const DRAWINGS = {
  all: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  beach: "M3 20c3-2 6-2 9 0s6 2 9 0M12 17V5M4 11a8 7 0 0 1 16 0zM12 4v1",
  culture: "M3 9 12 4l9 5zM5 9v9M10 9v9M14 9v9M19 9v9M3 20h18",
  art: "M12 3a9 9 0 1 0 0 18c2 0 2-1.500 1.300-2.700-.8-1.500.2-2.800 1.700-2.800h2.500A3.500 3.500 0 0 0 21 12c0-5-4-9-9-9zM7.500 11h.01M10.500 7h.01M15 7.500h.01",
  food: "M3 11h18a9 8 0 0 1-6 7.500V20H9v-1.500A9 8 0 0 1 3 11zM8 8c-1-1.500 1-2.500 0-4M12 8c-1-1.500 1-2.500 0-4M16 8c-1-1.500 1-2.500 0-4",
  nightlife: "M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM9 9l11-2",
  nature: "M12 21v-9M12 14c-6 0-8-4-8-9 6 0 8 3 8 9zM12 12c0-5 3-7 8-7 0 5-3 8-8 8",
  shopping: "M5 8h14l1 13H4zM8.500 10V7a3.500 3.500 0 0 1 7 0v3",
  family: "M12 3a6 7 0 0 1 6 7c0 4-3 7-6 7s-6-3-6-7a6 7 0 0 1 6-7zM12 17v4M10.500 17h3",
  stay: "M3 19v-12M3 15h18M21 19v-5a3 3 0 0 0-3-3h-7v4M7 12.500a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3z",
} as const;
type Drawing = keyof typeof DRAWINGS;

const MOOD_DRAWING: Record<Mood, Drawing> = {
  beach: "beach", "culture and history": "culture", art: "art", food: "food",
  nightlife: "nightlife", nature: "nature", shopping: "shopping", "family fun": "family",
};

export function Icon({ name }: { name: Drawing }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.750" strokeLinecap="round" strokeLinejoin="round">
      <path d={DRAWINGS[name]} />
    </svg>
  );
}
export const moodIcon = (mood: Mood) => MOOD_DRAWING[mood];
/** Places without a photo get a drawing of what they are best known for here. */
export const placeIcon = (place: Place): Drawing => (place.kind === "stay" ? "stay" : MOOD_DRAWING[place.moods[0]]);
