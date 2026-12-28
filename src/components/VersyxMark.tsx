/**
 * Official Versyx Digital monochrome isometric cube mark, matching
 * public/branding/versyx-mark.svg.
 */
export function VersyxMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 28 28"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M14 3.5 23 8.6v10.3L14 24 5 18.9V8.6z" stroke="#ececec" strokeOpacity="0.45" />
      <path d="M14 3.5 23 8.6 14 13.7 5 8.6z" fill="#0e0e0e" stroke="#ececec" strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M14 13.7V24" stroke="#ececec" />
      <circle cx="14" cy="13.7" r="1.4" fill="#ececec" />
    </svg>
  );
}
