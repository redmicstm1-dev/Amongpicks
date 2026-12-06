// File: src/app/icon.tsx
import { ImageResponse } from "next/og";

export const size = {
  width: 32,
  height: 32,
};

export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#18181B",
          borderRadius: "8px",
          position: "relative",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
          fontSize: 19,
          fontWeight: 800,
          letterSpacing: "-0.04em",
        }}
      >
        <span>A</span>
        <div
          style={{
            position: "absolute",
            right: "5px",
            bottom: "5px",
            width: "6px",
            height: "6px",
            borderRadius: "9999px",
            background: "#EA580C",
          }}
        />
      </div>
    ),
    {
      ...size,
    }
  );
}