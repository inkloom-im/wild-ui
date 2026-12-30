import {
  type CSSProperties,
  type ReactNode,
  type RefObject,
  useId,
  useLayoutEffect,
  useState,
} from 'react';

export type SprayPalette = 'taxi' | 'subway' | 'cyan' | 'lime';

export interface SprayPaletteMeta {
  id: SprayPalette;
  label: string;
  zh: string;
  swatch: string;
  ink: string;
  darkAccent: string;
}

export const SPRAY_PALETTES: readonly SprayPaletteMeta[] = [
  {
    id: 'taxi',
    label: 'Studio Ochre',
    zh: '暖赭金',
    swatch: '#F4C430',
    ink: '#161512',
    darkAccent: '#F0C64A',
  },
  {
    id: 'subway',
    label: 'Riso Coral',
    zh: '印画朱砂',
    swatch: '#E85D4A',
    ink: '#111111',
    darkAccent: '#F07260',
  },
  {
    id: 'cyan',
    label: 'Cobalt Mist',
    zh: '钴釉青',
    swatch: '#5CC8E6',
    ink: '#111111',
    darkAccent: '#68D2F0',
  },
  {
    id: 'lime',
    label: 'Moss Chartreuse',
    zh: '苔藓青柠',
    swatch: '#A7D948',
    ink: '#111111',
    darkAccent: '#B4E35B',
  },
];

function joinClasses(...names: Array<string | false | null | undefined>): string {
  return names.filter(Boolean).join(' ');
}

function escapeAttrValue(value: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(value);
  }
  return value.replace(/["\\]/g, '\\$&');
}

function prefersReducedMotionNow(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Keith Haring / street-zine radial ink rays and hard speckle dots.
 * Fires a crisp 340ms burst keyed on `burstKey`, with zero blur.
 */
export function ActionRays({
  burstKey,
  graffiti = true,
  className,
}: {
  burstKey: number;
  graffiti?: boolean;
  className?: string;
}) {
  if (!graffiti || burstKey <= 0) return null;

  return (
    <svg
      key={burstKey}
      className={joinClasses('ml-rays', className)}
      viewBox="0 0 160 120"
      aria-hidden="true"
      focusable="false"
    >
      <g className="ml-rays-group" stroke="currentColor" strokeWidth="3.5" strokeLinecap="square">
        <line x1="20" y1="22" x2="6" y2="8" />
        <line x1="42" y1="10" x2="36" y2="2" />
        <line x1="118" y1="12" x2="124" y2="2" />
        <line x1="140" y1="24" x2="154" y2="10" />
        <line x1="148" y1="60" x2="158" y2="60" />
        <line x1="140" y1="96" x2="154" y2="110" />
        <line x1="20" y1="98" x2="6" y2="112" />
        <line x1="12" y1="60" x2="2" y2="60" />
      </g>
      <g className="ml-rays-speckles" fill="var(--ml-spray, #F4C430)" stroke="currentColor" strokeWidth="1.5">
        <circle cx="14" cy="36" r="3" />
        <circle cx="146" cy="38" r="2.8" />
        <circle cx="132" cy="112" r="3.2" />
        <circle cx="28" cy="110" r="2.5" />
      </g>
    </svg>
  );
}

/**
 * NYC "HELLO // TAG" vinyl slap sticker card.
 * Re-triggers spring slap-down animation and ink rays on `slapKey`.
 */
export function SlapSticker({
  tag,
  title,
  subtitle,
  tilt = -3,
  slapKey = 0,
  graffiti = true,
  className,
}: {
  tag: string;
  title: string;
  subtitle?: string;
  tilt?: number;
  slapKey?: number;
  graffiti?: boolean;
  className?: string;
}) {
  const style = {
    '--ml-tilt': graffiti ? `${tilt}deg` : '0deg',
  } as CSSProperties;

  return (
    <div
      className={joinClasses('ml-slap', graffiti ? 'ml-slap--wild' : 'ml-slap--clean', className)}
      style={style}
      data-graffiti-item={graffiti ? 'on' : 'off'}
    >
      <div key={graffiti ? slapKey : 0} className={joinClasses('ml-slap-card', graffiti && slapKey > 0 && 'ml-slap-pop')}>
        <div className="ml-slap-head">
          <span className="ml-slap-tag">{tag}</span>
          {graffiti && <span className="ml-slap-hazard" aria-hidden="true" />}
        </div>
        <div className="ml-slap-body">
          <strong className="ml-slap-title">{title}</strong>
          {subtitle ? <span className="ml-slap-sub">{subtitle}</span> : null}
        </div>
      </div>
      {graffiti && slapKey > 0 ? <ActionRays burstKey={slapKey} graffiti={graffiti} className="ml-slap-rays" /> : null}
    </div>
  );
}

/**
 * Animated fat-cap marker double-swoosh underline (stroke-dashoffset, 260ms).
 */
export function MarkerUnderline({
  active = true,
  graffiti = true,
  children,
  className,
}: {
  active?: boolean;
  graffiti?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const show = Boolean(active && graffiti);

  return (
    <span className={joinClasses('ml-marker-underline', show && 'is-active', className)}>
      <span className="ml-marker-text">{children}</span>
      {show ? (
        <svg
          className="ml-marker-underline-svg"
          viewBox="0 0 220 20"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <path
            className="ml-marker-stroke ml-marker-stroke--a"
            pathLength={1}
            d="M3 11 C46 5, 118 4, 217 8"
          />
          <path
            className="ml-marker-stroke ml-marker-stroke--b"
            pathLength={1}
            d="M16 16 C72 12, 148 11, 206 14"
          />
        </svg>
      ) : null}
    </span>
  );
}

/**
 * Hand-drawn SVG marker oval loop (stroke-dashoffset, 300ms) around KPI/peak tags.
 */
export function MarkerCircle({
  active = true,
  graffiti = true,
  children,
  className,
}: {
  active?: boolean;
  graffiti?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const show = Boolean(active && graffiti);

  return (
    <span className={joinClasses('ml-marker-circle', show && 'is-active', className)}>
      <span className="ml-marker-circle-inner">{children}</span>
      {show ? (
        <svg
          className="ml-marker-circle-svg"
          viewBox="0 0 140 52"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <path
            className="ml-marker-circle-path"
            pathLength={1}
            d="M12 26 C10 10, 42 5, 72 5 C106 5, 132 12, 131 27 C130 42, 98 48, 68 47 C36 46, 11 40, 12 26"
          />
        </svg>
      ) : null}
    </span>
  );
}

const DRIP_CONFIG: Record<2 | 3 | 4, ReadonlyArray<{ x: number; h: number }>> = {
  2: [
    { x: 10, h: 16 },
    { x: 30, h: 11 },
  ],
  3: [
    { x: 8, h: 15 },
    { x: 24, h: 24 },
    { x: 40, h: 12 },
  ],
  4: [
    { x: 6, h: 14 },
    { x: 19, h: 24 },
    { x: 33, h: 11 },
    { x: 46, h: 19 },
  ],
};

/**
 * Crisp 2-4 tick vector paint drips hanging off the bottom edge of a card or bar.
 */
export function StencilDrips({
  graffiti = true,
  count = 3,
  className,
}: {
  graffiti?: boolean;
  count?: 2 | 3 | 4;
  className?: string;
}) {
  if (!graffiti) return null;
  const drips = DRIP_CONFIG[count];

  return (
    <svg
      className={joinClasses('ml-drip', className)}
      viewBox="0 0 58 30"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M0 0 H58 V4 H0 Z" fill="var(--ml-spray, #F4C430)" />
      {drips.map((drip, i) => (
        <g key={`${drip.x}-${i}`}>
          <rect
            x={drip.x}
            y={0}
            width={6}
            height={drip.h}
            rx={3}
            fill="var(--ml-spray, #F4C430)"
            stroke="var(--ml-ink, #111111)"
            strokeWidth="1.5"
          />
          <rect x={drip.x + 0.75} y={-1} width={4.5} height={4} fill="var(--ml-spray, #F4C430)" />
        </g>
      ))}
    </svg>
  );
}

/**
 * Crisp SVG halftone dot-screen corner accent.
 */
export function HalftoneCorner({
  graffiti = true,
  corner = 'top-right',
  className,
}: {
  graffiti?: boolean;
  corner?: 'top-right' | 'bottom-right' | 'top-left';
  className?: string;
}) {
  if (!graffiti) return null;

  const dots: Array<{ cx: number; cy: number; r: number }> = [];
  const cols = 6;
  const rows = 5;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const dx = corner === 'top-left' ? cols - 1 - col : col;
      const dy = corner === 'bottom-right' ? row : rows - 1 - row;
      const weight = dx + dy - 3;
      if (weight <= 0) continue;
      const r = Math.min(3.3, 0.9 + weight * 0.42);
      dots.push({ cx: 7 + col * 11, cy: 7 + row * 11, r });
    }
  }

  return (
    <svg
      className={joinClasses('ml-halftone', `ml-halftone--${corner}`, className)}
      viewBox="0 0 70 58"
      aria-hidden="true"
      focusable="false"
    >
      {dots.map((d) => (
        <circle key={`${d.cx}-${d.cy}`} cx={d.cx} cy={d.cy} r={d.r} />
      ))}
    </svg>
  );
}

/**
 * Diagonal-striped wheatpaste masking tape strip pinned to a corner.
 */
export function TapeCorner({
  graffiti = true,
  position = 'top-left',
  className,
}: {
  graffiti?: boolean;
  position?: 'top-left' | 'top-right';
  className?: string;
}) {
  if (!graffiti) return null;

  return (
    <span
      className={joinClasses('ml-tape', `ml-tape--${position}`, className)}
      aria-hidden="true"
    />
  );
}

/**
 * Animated jagged hand-drawn marker strike-through over text.
 */
export function MarkerStrike({
  struck,
  graffiti = true,
  children,
  className,
}: {
  struck: boolean;
  graffiti?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const handDrawn = struck && graffiti;

  return (
    <span
      className={joinClasses(
        'ml-strike',
        struck && 'is-struck',
        struck && !graffiti && 'ml-strike--plain',
        className,
      )}
    >
      <span className="ml-strike-text">{children}</span>
      {handDrawn ? (
        <svg
          className="ml-strike-svg"
          viewBox="0 0 240 24"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <path
            className="ml-strike-path ml-strike-path--a"
            pathLength={1}
            d="M2 13 L42 9 L86 14 L132 10 L178 13 L238 9"
          />
          <path
            className="ml-strike-path ml-strike-path--b"
            pathLength={1}
            d="M8 16 L68 12 L138 15 L232 12"
          />
        </svg>
      ) : null}
    </span>
  );
}

/**
 * Crisp geometric SVG sun/moon icon that smoothly rotates and morphs its mask/rays.
 */
export function SunMoonMorph({
  dark,
  size = 18,
}: {
  dark: boolean;
  size?: number;
}) {
  const rawId = useId();
  const maskId = `ml-sunmoon-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <svg
      className={joinClasses('ml-sunmoon', dark ? 'is-dark' : 'is-light')}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <mask id={maskId}>
          <rect x="0" y="0" width="24" height="24" fill="white" />
          <circle
            className="ml-sunmoon-cut"
            cx={dark ? 17 : 26}
            cy={dark ? 7 : 2}
            r={dark ? 6.5 : 4}
            fill="black"
          />
        </mask>
      </defs>
      <g className="ml-sunmoon-rays" stroke="currentColor" strokeWidth="2.1" strokeLinecap="square">
        <line x1="12" y1="2" x2="12" y2="4.6" />
        <line x1="12" y1="19.4" x2="12" y2="22" />
        <line x1="2" y1="12" x2="4.6" y2="12" />
        <line x1="19.4" y1="12" x2="22" y2="12" />
        <line x1="4.9" y1="4.9" x2="6.8" y2="6.8" />
        <line x1="17.2" y1="17.2" x2="19.1" y2="19.1" />
        <line x1="19.1" y1="4.9" x2="17.2" y2="6.8" />
        <line x1="6.8" y1="17.2" x2="4.9" y2="19.1" />
      </g>
      <circle
        className="ml-sunmoon-core"
        cx="12"
        cy="12"
        r={dark ? 7.2 : 4.8}
        fill="currentColor"
        mask={`url(#${maskId})`}
      />
    </svg>
  );
}

/**
 * 6 distinct street-editorial graphic SVG posters for the FLIP Contact-Sheet Gallery.
 */
export function PosterArt({
  variant,
  graffiti = true,
  title,
  code,
}: {
  variant: 'subway' | 'zine' | 'wildstyle' | 'stencil' | 'tape' | 'halftone';
  graffiti?: boolean;
  title: string;
  code: string;
}) {
  const rawId = useId();
  const patId = `ml-pat-${variant}-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const spray = 'var(--ml-spray, #F4C430)';

  return (
    <div className={joinClasses('ml-poster', `ml-poster--${variant}`, graffiti ? 'is-graffiti' : 'is-clean')}>
      <svg
        className="ml-poster-svg"
        viewBox="0 0 320 400"
        role="img"
        aria-label={`${code} ${title}`}
      >
        <defs>
          <pattern id={patId} width="12" height="12" patternUnits="userSpaceOnUse">
            <circle cx="6" cy="6" r="2.2" fill="currentColor" opacity="0.24" />
          </pattern>
        </defs>

        {/* Base paper */}
        <rect x="0" y="0" width="320" height="400" fill="var(--rw-surface, #ffffff)" />

        {/* Registration border */}
        <rect
          x="14"
          y="14"
          width="292"
          height="372"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
        />

        {/* Top index bar */}
        <rect x="14" y="14" width="292" height="36" fill="#111111" stroke="currentColor" strokeWidth="2" />
        <text
          x="28"
          y="38"
          fill="#f4f3ee"
          fontFamily="ui-monospace, Consolas, monospace"
          fontSize="14"
          fontWeight="800"
          letterSpacing="1.2"
        >
          {code}
        </text>
        <text
          x="292"
          y="38"
          textAnchor="end"
          fill={graffiti ? spray : '#f4f3ee'}
          fontFamily="ui-monospace, Consolas, monospace"
          fontSize="12"
          fontWeight="800"
        >
          {variant.toUpperCase()}
        </text>

        {/* Variant Artwork */}
        {variant === 'subway' && (
          <g>
            <rect x="14" y="50" width="292" height="276" fill={`url(#${patId})`} />
            <rect x="14" y="74" width="292" height="46" fill={graffiti ? spray : 'currentColor'} />
            <rect x="14" y="120" width="292" height="12" fill="currentColor" />
            <rect x="34" y="154" width="64" height="64" fill="currentColor" />
            <circle cx="66" cy="186" r="22" fill={graffiti ? spray : 'var(--rw-surface, #fff)'} />
            <text x="66" y="194" textAnchor="middle" fill={graffiti ? 'var(--ml-spray-ink, #111111)' : 'currentColor'} fontSize="26" fontWeight="900" fontFamily="system-ui, sans-serif">
              W
            </text>
            <circle cx="152" cy="186" r="30" fill="none" stroke="currentColor" strokeWidth="6" />
            <text x="152" y="195" textAnchor="middle" fill="currentColor" fontSize="26" fontWeight="900" fontFamily="system-ui, sans-serif">
              4
            </text>
            <rect x="206" y="156" width="80" height="60" fill={graffiti ? spray : 'var(--rw-recessed, #f4f3ee)'} stroke="currentColor" strokeWidth="3" />
            <line x1="34" y1="248" x2="286" y2="248" stroke="currentColor" strokeWidth="4" />
            <line x1="34" y1="264" x2="232" y2="264" stroke="currentColor" strokeWidth="4" />
            <line x1="34" y1="280" x2="180" y2="280" stroke="currentColor" strokeWidth="4" />
            {graffiti && (
              <g>
                <path d="M18 120 H112 L106 132 H18 Z" fill={spray} stroke="currentColor" strokeWidth="2" />
                <rect x="44" y="120" width="8" height="34" rx="4" fill={spray} stroke="currentColor" strokeWidth="2" />
                <rect x="78" y="120" width="7" height="22" rx="3.5" fill={spray} stroke="currentColor" strokeWidth="2" />
                <path d="M210 240 L276 292 M276 242 L212 290" stroke={spray} strokeWidth="9" strokeLinecap="square" />
              </g>
            )}
          </g>
        )}

        {variant === 'zine' && (
          <g>
            <rect x="30" y="68" width="124" height="176" fill="var(--rw-recessed, #f4f3ee)" stroke="currentColor" strokeWidth="3" />
            <rect x="166" y="68" width="124" height="176" fill={graffiti ? spray : 'currentColor'} stroke="currentColor" strokeWidth="3" />
            <polygon points="30,244 154,158 154,244" fill="currentColor" />
            <rect x="184" y="88" width="88" height="88" fill={`url(#${patId})`} stroke="currentColor" strokeWidth="2.5" />
            <rect x="30" y="260" width="260" height="48" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="8 6" />
            <text x="160" y="290" textAnchor="middle" fill="currentColor" fontFamily="ui-monospace, Consolas, monospace" fontSize="16" fontWeight="900">
              ISSUE 04 // PRINT RAW
            </text>
            {graffiti && (
              <g>
                <g transform="translate(20 62) rotate(-14)">
                  <rect width="74" height="22" fill={spray} stroke="currentColor" strokeWidth="2.5" />
                </g>
                <path d="M180 184 C178 156, 280 156, 280 188 C280 218, 178 218, 180 184 Z" fill="none" stroke="currentColor" strokeWidth="4" />
                <line x1="256" y1="266" x2="278" y2="250" stroke={spray} strokeWidth="5" />
                <line x1="268" y1="286" x2="288" y2="282" stroke="currentColor" strokeWidth="3" />
              </g>
            )}
          </g>
        )}

        {variant === 'wildstyle' && (
          <g>
            <rect x="14" y="50" width="292" height="276" fill={graffiti ? '#111111' : 'var(--rw-recessed, #f4f3ee)'} />
            <polygon
              points="32,276 86,88 148,108 118,226 178,106 238,128 202,256 284,186 292,238 190,308 146,282 178,176 112,296 32,276"
              fill={graffiti ? spray : 'currentColor'}
              stroke={graffiti ? '#f4f3ee' : 'currentColor'}
              strokeWidth="4"
            />
            <polygon points="36,112 96,92 84,126" fill={graffiti ? '#f4f3ee' : spray} />
            <circle cx="264" cy="96" r="24" fill={graffiti ? spray : 'none'} stroke={graffiti ? '#f4f3ee' : 'currentColor'} strokeWidth="4" />
            {graffiti && (
              <g fill="#f4f3ee">
                <circle cx="54" cy="76" r="5" />
                <circle cx="232" cy="82" r="4" />
                <circle cx="272" cy="144" r="5" />
                <line x1="252" y1="280" x2="284" y2="298" stroke={spray} strokeWidth="5" />
                <line x1="28" y1="74" x2="54" y2="96" stroke={spray} strokeWidth="4" />
              </g>
            )}
          </g>
        )}

        {variant === 'stencil' && (
          <g>
            <rect x="28" y="66" width="264" height="244" fill={`url(#${patId})`} stroke="currentColor" strokeWidth="2" />
            <circle cx="160" cy="184" r="88" fill="none" stroke="currentColor" strokeWidth="14" strokeDasharray="34 14" />
            <circle cx="160" cy="184" r="48" fill={graffiti ? spray : 'currentColor'} stroke="currentColor" strokeWidth="4" />
            <line x1="160" y1="78" x2="160" y2="290" stroke="currentColor" strokeWidth="4" />
            <line x1="54" y1="184" x2="266" y2="184" stroke="currentColor" strokeWidth="4" />
            <rect x="148" y="172" width="24" height="24" fill="var(--rw-surface, #fff)" stroke="currentColor" strokeWidth="4" />
            {graffiti && (
              <g>
                <rect x="116" y="232" width="9" height="46" rx="4.5" fill={spray} stroke="currentColor" strokeWidth="2.5" />
                <rect x="190" y="226" width="8" height="32" rx="4" fill={spray} stroke="currentColor" strokeWidth="2.5" />
                <rect x="220" y="76" width="60" height="24" fill="#111111" stroke="currentColor" strokeWidth="1.5" />
                <text x="250" y="92" textAnchor="middle" fill={spray} fontSize="11" fontWeight="900" fontFamily="ui-monospace, monospace">
                  01/A
                </text>
              </g>
            )}
          </g>
        )}

        {variant === 'tape' && (
          <g>
            <rect x="14" y="50" width="292" height="276" fill="var(--rw-recessed, #f4f3ee)" />
            <rect x="48" y="88" width="224" height="196" fill="var(--rw-surface, #fff)" stroke="currentColor" strokeWidth="4" />
            <rect x="64" y="106" width="192" height="44" fill={graffiti ? spray : 'currentColor'} />
            <rect x="64" y="166" width="90" height="96" fill={`url(#${patId})`} stroke="currentColor" strokeWidth="3" />
            <rect x="170" y="166" width="86" height="24" fill="currentColor" />
            <rect x="170" y="202" width="86" height="12" fill="currentColor" />
            <rect x="170" y="224" width="64" height="12" fill="currentColor" />
            <rect x="170" y="246" width="44" height="12" fill="currentColor" />
            {graffiti && (
              <g>
                <g transform="translate(26 78) rotate(-26)">
                  <rect width="78" height="24" fill={spray} stroke="currentColor" strokeWidth="2.5" />
                  <line x1="0" y1="0" x2="18" y2="24" stroke="currentColor" strokeWidth="2" opacity="0.4" />
                  <line x1="22" y1="0" x2="40" y2="24" stroke="currentColor" strokeWidth="2" opacity="0.4" />
                  <line x1="44" y1="0" x2="62" y2="24" stroke="currentColor" strokeWidth="2" opacity="0.4" />
                </g>
                <g transform="translate(228 260) rotate(-18)">
                  <rect width="74" height="22" fill={spray} stroke="currentColor" strokeWidth="2.5" />
                  <line x1="12" y1="0" x2="28" y2="22" stroke="currentColor" strokeWidth="2" opacity="0.4" />
                  <line x1="36" y1="0" x2="52" y2="22" stroke="currentColor" strokeWidth="2" opacity="0.4" />
                </g>
                <g transform="translate(178 134) rotate(7)">
                  <rect width="84" height="30" fill="#111111" stroke="currentColor" strokeWidth="1.5" />
                  <text x="42" y="20" textAnchor="middle" fill={spray} fontSize="12" fontWeight="900" fontFamily="ui-monospace, monospace">
                    PASTE!
                  </text>
                </g>
              </g>
            )}
          </g>
        )}

        {variant === 'halftone' && (
          <g>
            <rect x="14" y="50" width="292" height="276" fill={`url(#${patId})`} />
            <polygon points="14,326 14,126 264,326" fill={graffiti ? spray : 'currentColor'} stroke="currentColor" strokeWidth="3" />
            <rect x="190" y="72" width="96" height="96" fill="currentColor" />
            <circle cx="238" cy="120" r="30" fill={graffiti ? spray : 'var(--rw-surface, #fff)'} />
            <line x1="36" y1="90" x2="160" y2="90" stroke="currentColor" strokeWidth="10" />
            <line x1="36" y1="112" x2="128" y2="112" stroke="currentColor" strokeWidth="6" />
            {graffiti && (
              <g stroke="currentColor" strokeWidth="4" strokeLinecap="square">
                <line x1="238" y1="54" x2="238" y2="66" />
                <line x1="286" y1="74" x2="298" y2="62" />
                <line x1="292" y1="120" x2="304" y2="120" />
                <line x1="284" y1="166" x2="298" y2="180" />
                <circle cx="96" cy="264" r="18" fill="var(--rw-surface, #fff)" stroke="currentColor" strokeWidth="4" />
                <circle cx="96" cy="264" r="6" fill="currentColor" />
              </g>
            )}
          </g>
        )}

        {/* Bottom title band */}
        <line x1="14" y1="326" x2="306" y2="326" stroke="currentColor" strokeWidth="3" />
        <rect x="14" y="326" width="292" height="60" fill="var(--rw-surface, #ffffff)" />
        <text
          x="28"
          y="362"
          fill="currentColor"
          fontFamily="system-ui, 'PingFang SC', 'Microsoft YaHei', sans-serif"
          fontSize="18"
          fontWeight="900"
        >
          {title}
        </text>
      </svg>
    </div>
  );
}

/**
 * Wrap-safe 2D FLIP sliding indicator measurement hook.
 * Tracks `[data-flip-key="..."]` relative to `containerRef` with `useLayoutEffect` + `ResizeObserver`.
 */
export function useFlipIndicator(
  containerRef: RefObject<HTMLElement | null>,
  activeKey: string,
  reducedMotion: boolean,
): { style: CSSProperties; ready: boolean } {
  const [rect, setRect] = useState<{ x: number; y: number; width: number; height: number } | null>(null);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const measure = () => {
      const target = container.querySelector<HTMLElement>(`[data-flip-key="${escapeAttrValue(activeKey)}"]`);
      if (!target) return;
      const cRect = container.getBoundingClientRect();
      const tRect = target.getBoundingClientRect();
      const x = Math.round((tRect.left - cRect.left - container.clientLeft) * 100) / 100;
      const y = Math.round((tRect.top - cRect.top - container.clientTop) * 100) / 100;
      const width = Math.round(tRect.width * 100) / 100;
      const height = Math.round(tRect.height * 100) / 100;
      setRect((prev) =>
        prev &&
        prev.x === x &&
        prev.y === y &&
        prev.width === width &&
        prev.height === height
          ? prev
          : { x, y, width, height },
      );
    };

    measure();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }

    const observer = new ResizeObserver(measure);
    observer.observe(container);
    const activeTarget = container.querySelector<HTMLElement>(`[data-flip-key="${escapeAttrValue(activeKey)}"]`);
    if (activeTarget) observer.observe(activeTarget);

    return () => observer.disconnect();
  }, [containerRef, activeKey]);

  if (!rect) {
    return {
      style: {
        opacity: 0,
        transform: 'translate3d(0, 0, 0)',
        width: 0,
        height: 0,
        transition: 'none',
      },
      ready: false,
    };
  }

  return {
    style: {
      opacity: 1,
      transform: `translate3d(${rect.x}px, ${rect.y}px, 0)`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      transition: reducedMotion ? 'none' : undefined,
    },
    ready: true,
  };
}

/**
 * Runs a native Web Animations API FLIP transform from `fromRect` into the element's current box.
 * Safely no-ops under reduced motion or unsupported environments.
 */
export function animateFlipFromRect(
  el: HTMLElement | null,
  fromRect: DOMRect | null,
  reducedMotion: boolean,
): void {
  if (!el || !fromRect || reducedMotion) return;
  if (typeof el.animate !== 'function') return;
  if (prefersReducedMotionNow()) return;
  if (fromRect.width <= 0 || fromRect.height <= 0) return;

  const toRect = el.getBoundingClientRect();
  if (toRect.width <= 0 || toRect.height <= 0) return;

  const dx = fromRect.left + fromRect.width / 2 - (toRect.left + toRect.width / 2);
  const dy = fromRect.top + fromRect.height / 2 - (toRect.top + toRect.height / 2);
  const sx = fromRect.width / toRect.width;
  const sy = fromRect.height / toRect.height;

  el.animate(
    [
      { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
      { transform: 'none' },
    ],
    {
      duration: 280,
      easing: 'cubic-bezier(0.22, 1.18, 0.36, 1)',
    },
  );
}
