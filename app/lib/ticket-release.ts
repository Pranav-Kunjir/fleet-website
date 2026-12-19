import {
  compareTicketTierOrder,
  type DbEvent,
  type DbTicketTier,
} from "@/app/lib/db-events";

/**
 * Public ticket tier shape sent to the client. Remaining seat counts are
 * intentionally NOT included — only whether the tier is sold out.
 */
export interface PublicTicketTier {
  id: string;
  name: string;
  description: string | null;
  price: number;
  maxPerOrder: number;
  soldOut: boolean;
}

export interface ResolvedPublicTickets {
  /** Tiers the visitor should see right now (already ordered). */
  tiers: PublicTicketTier[];
  /** False when the admin has hidden every tier — hide the ticket section. */
  hasVisibleTiers: boolean;
  /** True when dynamic release has visible tiers but every one is sold out. */
  soldOut: boolean;
}

/**
 * Applies admin visibility + release mode server-side so hidden/locked tiers
 * never reach the public page payload:
 *
 *  - standard: every visible tier is shown (sold-out ones disabled, no counts).
 *  - dynamic: only the first visible tier in release order that still has
 *    seats is shown. The next visible tier appears automatically once the
 *    current one has zero seats remaining.
 */
export function resolvePublicTickets(
  event: Pick<DbEvent, "ticketReleaseMode">,
  tiers: DbTicketTier[],
): ResolvedPublicTickets {
  const visible = tiers
    .filter((tier) => tier.isVisible)
    .sort(compareTicketTierOrder);

  if (visible.length === 0) {
    return { tiers: [], hasVisibleTiers: false, soldOut: false };
  }

  const toPublicTier = (
    tier: DbTicketTier,
    soldOut: boolean,
  ): PublicTicketTier => ({
    id: tier.id,
    name: tier.name,
    description: tier.description,
    price: tier.price,
    maxPerOrder: tier.maxPerOrder,
    soldOut,
  });

  if (event.ticketReleaseMode === "dynamic") {
    const current = visible.find((tier) => tier.spotsLeft > 0);
    if (!current) {
      return { tiers: [], hasVisibleTiers: true, soldOut: true };
    }
    return {
      tiers: [toPublicTier(current, false)],
      hasVisibleTiers: true,
      soldOut: false,
    };
  }

  const publicTiers = visible.map((tier) =>
    toPublicTier(tier, tier.spotsLeft <= 0),
  );
  return {
    tiers: publicTiers,
    hasVisibleTiers: true,
    soldOut: publicTiers.every((tier) => tier.soldOut),
  };
}
