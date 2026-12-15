"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fieldClass, labelClass } from "@/components/dashboard/form-styles";

export interface TicketTierDraft {
  id: string;
  ticket_name: string;
  ticket_description: string;
  ticket_cap: string;
  ticket_price: string;
}

export function createInitialTier(id: string): TicketTierDraft {
  return {
    id,
    ticket_name: "",
    ticket_description: "",
    ticket_cap: "",
    ticket_price: "0",
  };
}

interface TicketTierBuilderProps {
  tiers: TicketTierDraft[];
  onChange: (next: TicketTierDraft[]) => void;
  /** Used to create unique ids for newly added tiers. */
  nextId: () => string;
  disabled?: boolean;
}

const RequiredMark = () => (
  <span className="ml-0.5 text-[#bef264]" aria-hidden="true">
    *
  </span>
);

export function TicketTierBuilder({
  tiers,
  onChange,
  nextId,
  disabled = false,
}: TicketTierBuilderProps) {
  const updateTier = (index: number, patch: Partial<TicketTierDraft>) => {
    onChange(
      tiers.map((tier, i) => (i === index ? { ...tier, ...patch } : tier)),
    );
  };

  const addTier = () => {
    onChange([...tiers, createInitialTier(nextId())]);
  };

  const removeTier = (index: number) => {
    if (tiers.length <= 1) return;
    onChange(tiers.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-4">
      {tiers.map((tier, index) => {
        const prefix = `tier-${index}`;
        return (
          <div
            key={tier.id}
            className="rounded-xl border border-white/10 bg-white/[0.02] p-4"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#bef264]">
                Tier {index + 1}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled || tiers.length <= 1}
                onClick={() => removeTier(index)}
                className="h-7 gap-1.5 px-2 text-xs text-white/50 hover:bg-red-500/10 hover:text-red-400 disabled:pointer-events-none disabled:opacity-30"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                Remove
              </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor={`${prefix}-name`} className={labelClass}>
                  Ticket name
                  <RequiredMark />
                </Label>
                <Input
                  id={`${prefix}-name`}
                  name={`ticket_name_${index}`}
                  value={tier.ticket_name}
                  onChange={(event) =>
                    updateTier(index, { ticket_name: event.target.value })
                  }
                  placeholder="e.g. Free Runner Pass or 5v5 Turf Player"
                  required
                  maxLength={80}
                  autoComplete="off"
                  className={fieldClass}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor={`${prefix}-description`} className={labelClass}>
                  Description
                  <span className="ml-1 normal-case tracking-normal text-white/35">
                    optional
                  </span>
                </Label>
                <Input
                  id={`${prefix}-description`}
                  name={`ticket_description_${index}`}
                  value={tier.ticket_description}
                  onChange={(event) =>
                    updateTier(index, { ticket_description: event.target.value })
                  }
                  placeholder="Includes hydration & post-run coffee"
                  maxLength={140}
                  autoComplete="off"
                  className={fieldClass}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor={`${prefix}-cap`} className={labelClass}>
                  Capacity
                  <RequiredMark />
                </Label>
                <Input
                  id={`${prefix}-cap`}
                  name={`ticket_cap_${index}`}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  step={1}
                  value={tier.ticket_cap}
                  onChange={(event) =>
                    updateTier(index, { ticket_cap: event.target.value })
                  }
                  placeholder="e.g. 20"
                  required
                  className={fieldClass}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor={`${prefix}-price`} className={labelClass}>
                  Price (INR)
                  <RequiredMark />
                </Label>
                <div className="relative">
                  <span
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-white/40"
                    aria-hidden="true"
                  >
                    ₹
                  </span>
                  <Input
                    id={`${prefix}-price`}
                    name={`ticket_price_${index}`}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    value={tier.ticket_price}
                    onChange={(event) =>
                      updateTier(index, { ticket_price: event.target.value })
                    }
                    placeholder="0"
                    required
                    className={`${fieldClass} pl-7`}
                  />
                </div>
                <p className="text-xs text-white/40">
                  Set 0 for a free pass.
                </p>
              </div>
            </div>
          </div>
        );
      })}

      <Button
        type="button"
        variant="outline"
        onClick={addTier}
        disabled={disabled}
        className="h-11 w-full gap-2 rounded-xl border-dashed border-white/20 bg-transparent text-sm font-semibold text-white shadow-none hover:border-[#bef264] hover:bg-[#bef264]/10 hover:text-[#bef264] disabled:opacity-50"
      >
        <Plus className="size-4" aria-hidden="true" />
        Add Ticket Tier
      </Button>
    </div>
  );
}
