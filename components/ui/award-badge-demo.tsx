import React from "react";
import { AwardBadge } from "@/components/ui/award-badge";
const demoLink = "https://www.producthunt.com/golden-kitty-awards/hall-of-fame?year=2024#bootstrapped-small-teams-2";
export const GoldenKitty = () => <AwardBadge type="golden-kitty" link={demoLink} />;
export const ProductOfTheDay = () => <AwardBadge type="product-of-the-day" place={1} link={demoLink} />;
export const ProductOfTheMonth = () => <AwardBadge type="product-of-the-month" place={2} link={demoLink} />;
export const ProductOfTheWeek = () => <AwardBadge type="product-of-the-week" place={3} link={demoLink} />;
