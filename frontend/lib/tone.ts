import type { BadgeTone } from "@/components/ui";
import type { IssueSeverity, IssueStatus } from "@/lib/types";

/** Shared severity/status → badge colour mapping (citizen + staff + admin). */
export const SEVERITY_TONE: Record<IssueSeverity, BadgeTone> = {
  low: "neutral",
  medium: "accent",
  high: "warn",
  critical: "danger",
};

export const STATUS_TONE: Record<IssueStatus, BadgeTone> = {
  open: "outline",
  in_progress: "warn",
  resolved: "ok",
};
