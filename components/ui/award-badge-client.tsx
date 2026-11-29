import React from "react";
import { createRoot } from "react-dom/client";
import { AwardBadge } from "./award-badge";

document.querySelectorAll<HTMLElement>("[data-award-badge]").forEach((node) => {
  const type = (node.dataset.type || "product-of-the-day") as React.ComponentProps<typeof AwardBadge>["type"];
  const place = node.dataset.place ? Number(node.dataset.place) : undefined;
  const link = node.dataset.link;
  const label = node.dataset.label;
  createRoot(node).render(<AwardBadge type={type} place={place} link={link} label={label} />);
});
