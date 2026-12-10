"use client";

import { useCallback, useRef } from "react";

/**
 * 8 unique hand-drawn aesthetic squiggly underline paths (viewBox="0 0 310 40").
 * Every hover randomly picks a new path (guaranteed different from the last hover).
 */
export const SQUIGGLY_PATHS: string[] = [
  // Variant 0: Organic multi-wave scribble
  "M5 20.9999C26.7762 16.2245 49.5532 11.5572 71.7979 14.6666C84.9553 16.5057 97.0392 21.8432 109.987 24.3888C116.413 25.6523 123.012 25.5143 129.042 22.6388C135.981 19.3303 142.586 15.1422 150.092 13.3333C156.799 11.7168 161.702 14.6225 167.887 16.8333C181.562 21.7212 194.975 22.6234 209.252 21.3888C224.678 20.0548 239.912 17.991 255.42 18.3055C272.027 18.6422 288.409 18.867 305 17.9999",
  // Variant 1: Playful rhythmic wave
  "M5 29.5014C9.61174 24.4515 12.9521 17.9873 20.9532 17.5292C23.7742 17.3676 27.0987 17.7897 29.6575 19.0014C33.2644 20.7093 35.6481 24.0004 39.4178 25.5014C48.3911 29.0744 55.7503 25.7731 63.3048 21.0292C67.9902 18.0869 73.7668 16.1366 79.3721 17.8903C85.1682 19.7036 88.2173 26.2464 94.4121 27.2514C102.584 28.5771 107.023 25.5064 113.276 20.6125C119.927 15.4067 128.83 12.3333 137.249 15.0014C141.418 16.3225 143.116 18.7528 146.581 21.0014C149.621 22.9736 152.78 23.6197 156.284 24.2514C165.142 25.8479 172.315 17.5185 179.144 13.5014C184.459 10.3746 191.785 8.74853 195.868 14.5292C199.252 19.3205 205.597 22.9057 211.621 22.5014C215.553 22.2374 220.183 17.8356 222.979 15.5569C225.4 13.5845 227.457 11.1105 230.742 10.5292C232.718 10.1794 234.784 12.9691 236.164 14.0014C238.543 15.7801 240.717 18.4775 243.356 19.8903C249.488 23.1729 255.706 21.2551 261.079 18.0014C266.571 14.6754 270.439 11.5202 277.146 13.6125C280.725 14.7289 283.221 17.209 286.393 19.0014C292.321 22.3517 298.255 22.5014 305 22.5014",
  // Variant 2: Expressive brush loop & sweep
  "M5 24.2592C26.233 20.2879 47.7083 16.9968 69.135 13.8421C98.0469 9.5853 128.407 4.02322 158.059 5.14674C172.583 5.69708 187.686 8.66104 201.598 11.9696C207.232 13.3093 215.437 14.9471 220.137 18.3619C224.401 21.4596 220.737 25.6575 217.184 27.6168C208.309 32.5097 197.199 34.281 186.698 34.8486C183.159 35.0399 147.197 36.2657 155.105 26.5837C158.11 22.9053 162.993 20.6229 167.764 18.7924C178.386 14.7164 190.115 12.1115 201.624 10.3984C218.367 7.90626 235.528 7.06127 252.521 7.49276C258.455 7.64343 264.389 7.92791 270.295 8.41825C280.321 9.25056 296 10.8932 305 13.0242",
  // Variant 3: Lightning Z-slash flourish
  "M5 29.8857C52.3147 26.9322 99.4329 21.6611 146.503 17.1765C151.753 16.6763 157.115 15.9505 162.415 15.6551C163.28 15.6069 165.074 15.4123 164.383 16.4275C161.704 20.3627 157.134 23.7551 153.95 27.4983C153.209 28.3702 148.194 33.4751 150.669 34.6605C153.638 36.0819 163.621 32.6063 165.039 32.2029C178.55 28.3608 191.49 23.5968 204.869 19.5404C231.903 11.3436 259.347 5.83254 288.793 5.12258C294.094 4.99476 299.722 4.82265 305 5.45025",
  // Variant 4: Double-back underline swoop
  "M17.0039 32.6826C32.2307 32.8412 47.4552 32.8277 62.676 32.8118C67.3044 32.807 96.546 33.0555 104.728 32.0775C113.615 31.0152 104.516 28.3028 102.022 27.2826C89.9573 22.3465 77.3751 19.0254 65.0451 15.0552C57.8987 12.7542 37.2813 8.49399 44.2314 6.10216C50.9667 3.78422 64.2873 5.81914 70.4249 5.96641C105.866 6.81677 141.306 7.58809 176.75 8.59886C217.874 9.77162 258.906 11.0553 300 14.4892",
  // Variant 5: Smooth hand-drawn arc with dip
  "M4.99805 22.5C42 15.2 84 26.8 126 19.4C164 12.6 202 25.5 244 17.8C266 13.8 286 16.4 304.998 15.2",
  // Variant 6: Energetic triple-crest squiggle
  "M5 24C22 10 44 32 68 18C92 4 116 31 144 19C172 7 198 30 226 16C252 5 278 26 305 15",
  // Variant 7: Sweeping calligraphy wave with tail kick
  "M5 26C48 12 92 29 138 14C174 3 206 28 242 21C266 16 284 8 305 18",
];

function getRandomVariantIndex(excludeIndex: number): number {
  if (SQUIGGLY_PATHS.length <= 1) return 0;
  let next = Math.floor(Math.random() * SQUIGGLY_PATHS.length);
  if (next === excludeIndex) {
    next = (next + 1 + Math.floor(Math.random() * (SQUIGGLY_PATHS.length - 1))) % SQUIGGLY_PATHS.length;
  }
  return next;
}

/**
 * Smoothly scrolls the window to an in-page hash anchor (#about, #runs, #manifesto)
 * or top of page ("/") using an eased requestAnimationFrame curve.
 */
export function smoothScrollToHref(
  e: React.MouseEvent<HTMLAnchorElement>,
  href: string
) {
  // Next.js Link should navigate normally when the target is on another page.
  const targetHref = href.startsWith("/#") ? href.slice(1) : href;
  const isHomePage = window.location.pathname === "/";

  if (targetHref === "/") {
    if (!isHomePage) return;
    e.preventDefault();
    animateWindowScrollTo(0, 850);
    window.history.pushState(null, "", "/");
    return;
  }

  if (targetHref.startsWith("#") && targetHref.length > 1) {
    if (!isHomePage) return;
    const id = targetHref.slice(1);
    const targetEl = document.getElementById(id);
    if (targetEl) {
      e.preventDefault();
      const targetY =
        targetEl.getBoundingClientRect().top + window.scrollY;
      animateWindowScrollTo(targetY, 850);
      window.history.pushState(null, "", targetHref);
    }
  }
}

function animateWindowScrollTo(targetY: number, durationMs = 850) {
  const startY = window.scrollY;
  const delta = targetY - startY;
  if (Math.abs(delta) < 2) return;

  const startTime = performance.now();

  const easeInOutCubic = (t: number) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const step = (now: number) => {
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / durationMs);
    const eased = easeInOutCubic(progress);
    window.scrollTo(0, startY + delta * eased);
    if (progress < 1) {
      requestAnimationFrame(step);
    }
  };

  requestAnimationFrame(step);
}

export interface SquigglyUnderlineProps {
  /** Initial variant index before the first hover randomizes it */
  variant?: number;
  /** Keep the line visible by default and re-draw left-to-right on hover */
  alwaysVisible?: boolean;
  /** Stroke color (defaults to royal blue #0033ff) */
  color?: string;
  /** Stroke thickness inside viewBox 0 0 310 40 */
  strokeWidth?: number;
  /** Extra classes for positioning the SVG container */
  className?: string;
}

/**
 * Hook + SVG component to attach randomized left-to-right squiggly draw animation on every hover.
 */
export function useSquigglyHover(alwaysVisible = false, initialVariant = 0) {
  const pathRef = useRef<SVGPathElement>(null);
  const currentVariantRef = useRef<number>(
    ((initialVariant % SQUIGGLY_PATHS.length) + SQUIGGLY_PATHS.length) %
      SQUIGGLY_PATHS.length
  );

  const onMouseEnter = useCallback(() => {
    const path = pathRef.current;
    if (!path) return;

    // Pick a new random squiggly SVG path different from the previous one
    const nextVariant = getRandomVariantIndex(currentVariantRef.current);
    currentVariantRef.current = nextVariant;
    path.setAttribute("d", SQUIGGLY_PATHS[nextVariant]);

    // Cancel any running animations on this path
    path.getAnimations().forEach((anim) => anim.cancel());

    // Animate drawing from left to right (strokeDashoffset: 1 -> 0)
    path.animate(
      [
        { strokeDashoffset: 1, opacity: 1 },
        { strokeDashoffset: 0, opacity: 1 },
      ],
      {
        duration: 460,
        easing: "cubic-bezier(0.65, 0, 0.35, 1)",
        fill: "forwards",
      }
    );
  }, []);

  const onMouseLeave = useCallback(() => {
    const path = pathRef.current;
    if (!path || alwaysVisible) return;

    path.getAnimations().forEach((anim) => anim.cancel());

    // Animate undrawing from left to right out the end (strokeDashoffset: 0 -> -1)
    const exitAnim = path.animate(
      [
        { strokeDashoffset: 0, opacity: 1 },
        { strokeDashoffset: -1, opacity: 1 },
      ],
      {
        duration: 400,
        easing: "cubic-bezier(0.65, 0, 0.35, 1)",
        fill: "forwards",
      }
    );

    exitAnim.onfinish = () => {
      if (!pathRef.current) return;
      pathRef.current.style.strokeDashoffset = "1";
    };
  }, [alwaysVisible]);

  return {
    pathRef,
    hoverHandlers: {
      onMouseEnter,
      onMouseLeave,
    },
  };
}

export default function SquigglyUnderline({
  variant = 0,
  alwaysVisible = false,
  color = "#FF4438",
  strokeWidth = 10,
  className = "",
  pathRef,
}: SquigglyUnderlineProps & {
  pathRef?: React.RefObject<SVGPathElement | null>;
}) {
  const pathData =
    SQUIGGLY_PATHS[
      ((variant % SQUIGGLY_PATHS.length) + SQUIGGLY_PATHS.length) %
        SQUIGGLY_PATHS.length
    ];

  return (
    <svg
      viewBox="0 0 310 40"
      fill="none"
      preserveAspectRatio="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={{ color }}
      className={`pointer-events-none w-full overflow-visible ${className}`}
    >
      <path
        ref={pathRef}
        d={pathData}
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        style={{
          strokeDasharray: 1,
          strokeDashoffset: alwaysVisible ? 0 : 1,
        }}
      />
    </svg>
  );
}
