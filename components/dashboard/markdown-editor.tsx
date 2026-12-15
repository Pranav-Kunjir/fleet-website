"use client";

import ReactMarkdown from "react-markdown";
import { Eye, Pencil } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { labelClass } from "@/components/dashboard/form-styles";
import { markdownComponents } from "@/components/markdown-content";

export type MarkdownTab = "write" | "preview";

interface MarkdownEditorProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  tab: MarkdownTab;
  onTabChange: (tab: MarkdownTab) => void;
  label: string;
  hint?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
}

export function MarkdownEditor({
  id,
  value,
  onChange,
  tab,
  onTabChange,
  label,
  hint,
  placeholder,
  required = false,
  disabled = false,
}: MarkdownEditorProps) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Label htmlFor={id} className={labelClass}>
          {label}
          {required && (
            <span className="ml-0.5 text-[#bef264]" aria-hidden="true">
              *
            </span>
          )}
        </Label>

        <div
          role="tablist"
          aria-label={`${label} editor mode`}
          className="inline-flex rounded-lg border border-white/10 bg-white/[0.03] p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "write"}
            onClick={() => onTabChange("write")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#bef264]/60",
              tab === "write"
                ? "bg-[#bef264] text-black"
                : "text-white/60 hover:text-white",
            )}
          >
            <Pencil className="size-3" aria-hidden="true" />
            Write
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "preview"}
            onClick={() => onTabChange("preview")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#bef264]/60",
              tab === "preview"
                ? "bg-[#bef264] text-black"
                : "text-white/60 hover:text-white",
            )}
          >
            <Eye className="size-3" aria-hidden="true" />
            Live Preview
          </button>
        </div>
      </div>

      {tab === "write" ? (
        <Textarea
          id={id}
          name="event_description"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          rows={12}
          spellCheck
          className="min-h-[260px] resize-y rounded-lg border-white/10 bg-white/[0.04] px-3.5 py-3 font-mono text-[13px] leading-relaxed text-white shadow-none placeholder:text-white/30 focus-visible:border-[#bef264] focus-visible:ring-2 focus-visible:ring-[#bef264]/25 disabled:opacity-50"
        />
      ) : (
        <div
          id={id}
          role="tabpanel"
          aria-live="polite"
          style={{ "--md-accent": "#bef264" } as React.CSSProperties}
          className="min-h-[260px] rounded-lg border border-white/10 bg-white/[0.02] px-4 py-3"
        >
          {value.trim() ? (
            <div className="text-sm">
              <ReactMarkdown components={markdownComponents}>
                {value}
              </ReactMarkdown>
            </div>
          ) : (
            <p className="text-sm text-white/35">
              Nothing to preview yet — switch to Write and start typing.
            </p>
          )}
        </div>
      )}

      {hint && <p className="text-xs text-white/40">{hint}</p>}
    </div>
  );
}
