/**
 * Ontario Tech branding. Logo artwork is the university's own (public/brand), taken from the
 * April 2026 brand guidelines. Never recolour, stretch or rearrange it; keep clear space around it.
 */

/** Ontario Tech primary logo. `reverse` is the version for Future Blue backgrounds. Minimum width 150px. */
export function OntarioTechLogo({ width = 170, reverse = false }: { width?: number; reverse?: boolean }) {
  return (
    <img
      src={reverse ? "/brand/ontariotech-primary-reverse-on-future-blue.svg" : "/brand/ontariotech-primary-full-colour.svg"}
      width={Math.max(150, width)}
      height={Math.round((Math.max(150, width) * 32.813) / 151.693)}
      alt="Ontario Tech University"
      className="ot-logo"
    />
  );
}

/** The shield symbol on its own, for tiny spaces only (the guide allows it where the full logo can't fit). */
export function LogoMark({ size = 32, title }: { size?: number; title?: string }) {
  return (
    <img
      src="/brand/ontariotech-symbol-full-colour.svg"
      width={Math.round((size * 40.72) / 51.198)}
      height={size}
      alt={title ?? ""}
      aria-hidden={title ? undefined : true}
      className="logo-mark"
    />
  );
}

/** Logo, then the app's name set apart from it (outside the logo's clear space) — not a lockup. */
export function Wordmark({ reverse = false, sub }: { reverse?: boolean; sub?: string }) {
  return (
    <span className="wordmark-inner">
      <OntarioTechLogo width={150} reverse={reverse} />
      <span className="wordmark-text">
        Room Scheduler
        {sub && <em>{sub}</em>}
      </span>
    </span>
  );
}

/** The Ontario Tech Arrow, sitting flush in the top-right corner as a tab. */
export function CornerArrow({ size = 40 }: { size?: number }) {
  return <img src="/brand/corner-arrow.svg" width={size} height={size} alt="" aria-hidden className="corner-arrow" />;
}
