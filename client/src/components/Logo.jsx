// The AskHive mark from the design canvas: a hexagon with a question mark.
// variant="light" is the white version used on the teal sign-in panel.
export default function Logo({ size = 34, variant = "default" }) {
  const light = variant === "light";
  return (
    <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <svg width={size} height={size} viewBox="0 0 34 34" aria-hidden="true" style={{ flex: "none" }}>
        <path d="M17 1.5l13.4 7.75v15.5L17 32.5 3.6 24.75V9.25z" fill={light ? "#fff" : "#0F766E"} />
        <path
          d="M13.1 13.3a3.9 3.9 0 117.3 1.9c-.9 1.4-3.4 2-3.4 4.1"
          fill="none"
          stroke={light ? "#0F766E" : "#fff"}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="17" cy="24" r="1.7" fill="#F59E0B" />
      </svg>
      <span
        style={{
          fontFamily: "Space Grotesk",
          fontSize: size > 34 ? 24 : 20,
          fontWeight: 700,
          letterSpacing: "-0.01em",
          color: light ? "#fff" : "#18201D",
        }}
      >
        Ask<span style={{ color: light ? "#5EEAD4" : "#0F766E" }}>Hive</span>
      </span>
    </span>
  );
}
