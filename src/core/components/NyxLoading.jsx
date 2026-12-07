import { Lottie } from "lottie-react";
import animationData from "../../assets/loading-style.json";

export default function NyxLoading({
  label = "Loading...",
  size = 180,
  fullPage = false,
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: fullPage ? "60vh" : "180px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "4px",
        width: "100%",
        color: "#64748b",
        textAlign: "center",
      }}
    >
      {animationData ? (
        <Lottie
          src={animationData}
          loop
          autoplay
          style={{ width: size, height: size }}
        />
      ) : (
        <div
          aria-hidden="true"
          style={{
            width: "44px",
            height: "44px",
            border: "4px solid #e2e8f0",
            borderTopColor: "#ae1236",
            borderRadius: "50%",
            animation: "nyx-loading-spin 0.8s linear infinite",
          }}
        />
      )}
      <span
        style={{
          marginTop: animationData ? "-18px" : "8px",
          fontSize: "13px",
          fontWeight: 700,
          letterSpacing: "0.02em",
        }}
      >
        {label}
      </span>
      <style>{`
        @keyframes nyx-loading-spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
