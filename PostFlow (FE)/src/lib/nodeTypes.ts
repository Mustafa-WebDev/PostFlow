import {
  Type, AlignLeft, Image as ImageIcon, Palette, MousePointerClick, Hash, Smartphone
} from "lucide-react";
import type { NodeTypeDef } from "../types/types";

/**
 * The palette of input node types available for post creation.
 * Adding a new node type later = add one entry here. Nothing else needs to change —
 * the canvas, graph engine, and execution engine all read from this list.
 */
export const NODE_TYPES: NodeTypeDef[] = [
  { id: "title", label: "Title", icon: Type, color: "#60A5FA", hint: "Headline text", placeholder: "e.g. Summer Sale is Live" },
  { id: "tagline", label: "Tagline", icon: AlignLeft, color: "#A78BFA", hint: "Supporting line", placeholder: "e.g. Up to 50% off, this week only" },
  { id: "image", label: "Image Reference", icon: ImageIcon, color: "#34D399", hint: "Visual asset", placeholder: "e.g. product-flatlay-01.png" },
  { id: "colorTheme", label: "Color Theme", icon: Palette, color: "#FBBF24", hint: "Palette / mood", placeholder: "e.g. warm coral + cream" },
  { id: "cta", label: "CTA Text", icon: MousePointerClick, color: "#F472B6", hint: "Call to action", placeholder: "e.g. Shop the sale" },
  { id: "hashtags", label: "Hashtags", icon: Hash, color: "#5EEAD4", hint: "Discovery tags", placeholder: "e.g. #summersale #newdrop" },
  { id: "platform", label: "Target Platform", icon: Smartphone, color: "#FB923C", hint: "Where it's posted", placeholder: "e.g. Instagram" },
];

export const TYPE_BY_ID: Record<string, NodeTypeDef> = Object.fromEntries(
  NODE_TYPES.map((t) => [t.id, t])
);

