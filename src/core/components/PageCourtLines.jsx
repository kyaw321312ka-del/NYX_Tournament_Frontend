export default function PageCourtLines({ className = "" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 400 220"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        x="10"
        y="10"
        width="380"
        height="200"
        rx="4"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <path
        d="M10 25h380M10 195h380M32 10v200M368 10v200M144 10v200M256 10v200M10 110h134M256 110h134"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M200 4v212"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeDasharray="7 9"
      />
    </svg>
  );
}
