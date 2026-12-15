"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/dashboard", label: "Create event" },
  { href: "/dashboard/admins", label: "Admins" },
];

export default function DashboardNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Dashboard" className="flex flex-row gap-1 lg:flex-col">
      {LINKS.map((link) => {
        const isActive =
          link.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname.startsWith(link.href);

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={isActive ? "page" : undefined}
            className={`flex items-center border-l-2 px-3 py-2.5 text-[11px] font-extrabold uppercase tracking-[-0.02em] transition-colors duration-200 ${
              isActive
                ? "border-[#FF4438] bg-white/5 text-[#F5F3EF]"
                : "border-transparent text-white/50 hover:border-white/20 hover:text-[#F5F3EF]"
            }`}
          >
            {link.label}
          </Link>
        );
      })}

      <Link
        href="/"
        className="flex items-center border-l-2 border-transparent px-3 py-2.5 text-[11px] font-extrabold uppercase tracking-[-0.02em] text-white/50 transition-colors duration-200 hover:border-white/20 hover:text-[#F5F3EF] lg:mt-6"
      >
        Back to site
      </Link>
    </nav>
  );
}
