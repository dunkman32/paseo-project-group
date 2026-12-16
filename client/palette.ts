export interface Swatch {
  id: string;
  name: string;
  fill: string;
  text: string;
}

// Fills are the user's choice, not theme colors, so each one carries its own readable text color.
export const PALETTE: readonly Swatch[] = [
  { id: "red", name: "Red", fill: "#E5484D", text: "#FFFFFF" },
  { id: "orange", name: "Orange", fill: "#F76B15", text: "#FFFFFF" },
  { id: "amber", name: "Amber", fill: "#FFC53D", text: "#21201C" },
  { id: "green", name: "Green", fill: "#30A46C", text: "#FFFFFF" },
  { id: "teal", name: "Teal", fill: "#12A594", text: "#FFFFFF" },
  { id: "blue", name: "Blue", fill: "#0090FF", text: "#FFFFFF" },
  { id: "indigo", name: "Indigo", fill: "#3E63DD", text: "#FFFFFF" },
  { id: "violet", name: "Violet", fill: "#8E4EC6", text: "#FFFFFF" },
  { id: "pink", name: "Pink", fill: "#D6409F", text: "#FFFFFF" },
  { id: "gray", name: "Gray", fill: "#8B8D98", text: "#FFFFFF" },
  { id: "white", name: "White", fill: "#FFFFFF", text: "#1C2024" },
  { id: "black", name: "Black", fill: "#111113", text: "#EDEEF0" },
];

export function swatchFor(id: string | null): Swatch | null {
  return PALETTE.find((swatch) => swatch.id === id) ?? null;
}
