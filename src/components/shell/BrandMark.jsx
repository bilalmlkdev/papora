import { useNavigate } from "react-router-dom";

const BrandMark = ({ className = "h-12 w-auto" }) => {
  const navigate = useNavigate();

  return (
    <button
      type="button"
      onClick={() => navigate("/")}
      aria-label="Papora home"
      className={`cursor-pointer select-none ${className}`}
    >
      <svg
        viewBox="0 0 196 48"
        className="h-full w-auto"
        role="img"
        aria-label="Papora"
      >
        <defs>
          <linearGradient id="papora-mark-ink" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#26262A" />
            <stop offset="0.5" stopColor="#0D0D0F" />
            <stop offset="1" stopColor="#050506" />
          </linearGradient>
          <linearGradient id="papora-mark-cream" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#FCF9F2" />
            <stop offset="1" stopColor="#E9E0CE" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#papora-mark-ink)" />
        <rect
          x="2.75"
          y="2.75"
          width="42.5"
          height="42.5"
          rx="11.25"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.09"
          strokeWidth="1.5"
        />
        <path
          d="M17 35 V13 h9 a8.5 8.5 0 0 1 0 17 h-9"
          fill="none"
          stroke="url(#papora-mark-cream)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text
          x="58"
          y="33"
          fontFamily="Inter, sans-serif"
          fontSize="25"
          fontWeight="600"
          letterSpacing="-0.6"
          fill="#0D0D0F"
        >
          Papora
        </text>
      </svg>
    </button>
  );
};

export default BrandMark;
