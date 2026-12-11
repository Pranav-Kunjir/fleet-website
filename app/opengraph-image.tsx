import { ImageResponse } from "next/og";

export const alt =
  "Fleet Pune — Sports Community, Running Club & Weekend Events in Pune";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          backgroundColor: "#0d0a12",
          color: "#F5F3EF",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top bar: Fleet emblem + Pune tag */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "18px",
            }}
          >
            <svg
              width="64"
              height="50"
              viewBox="0 0 100 78"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M48.4 73V32.5C48.4 23.2 42.8 19.8 35.5 17.1L4 5.5L11.6 22.8L31.8 34.2L15.8 29.6L22.6 42.2L48.4 73Z"
                fill="#FF4438"
              />
              <path
                d="M51.6 73V32.5C51.6 23.2 57.2 19.8 64.5 17.1L96 5.5L88.4 22.8L68.2 34.2L84.2 29.6L77.4 42.2L51.6 73Z"
                fill="#FF4438"
              />
            </svg>
            <span
              style={{
                fontSize: "28px",
                fontWeight: 900,
                letterSpacing: "-0.03em",
                textTransform: "uppercase",
              }}
            >
              FLEET PUNE
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              backgroundColor: "#FF4438",
              color: "#ffffff",
              padding: "10px 20px",
              fontSize: "18px",
              fontWeight: 800,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
            }}
          >
            PUNE · INDIA
          </div>
        </div>

        {/* Center headline */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "14px",
          }}
        >
          <div
            style={{
              fontSize: "24px",
              color: "#FF4438",
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            START ANYWHERE, CELEBRATE TOGETHER
          </div>
          <div
            style={{
              fontSize: "78px",
              fontWeight: 900,
              lineHeight: 0.94,
              letterSpacing: "-0.04em",
              textTransform: "uppercase",
              color: "#F5F3EF",
            }}
          >
            PUTS PUNE SPORTS IN MOVEMENT
          </div>
        </div>

        {/* Bottom sports & URL bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(245, 243, 239, 0.2)",
            paddingTop: "24px",
            fontSize: "22px",
            color: "#d5cdc0",
          }}
        >
          <span>
            Running · Football · Cricket · Badminton · Pickleball · Cycling
          </span>
          <span
            style={{
              color: "#FF4438",
              fontWeight: 800,
            }}
          >
            www.fleetpune.in
          </span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
