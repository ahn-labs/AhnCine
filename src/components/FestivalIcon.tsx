import type { FestivalId } from '../types/movie';

interface FestivalIconProps {
  festival: FestivalId;
  className?: string;
}

/**
 * Simplified trophy silhouettes closely modeled on each festival's actual award:
 * - oscars: Academy Award statuette on pedestal
 * - cannes: Chopard Palme d'Or branch resting diagonally on emerald-cut crystal base
 * - venice: Golden Lion (winged lion of St. Mark in profile) on rectangular base
 * - berlin: Renée Sintenis Golden Bear standing with left arm raised on pedestal
 * - blue_dragon: Blue Dragon Goddess holding circular dragon medallion overhead
 * - cesar: César compressed geometric bronze sculpture on pedestal
 * - bafta: BAFTA bronze theatrical mask on pedestal
 */
export function FestivalIcon({ festival, className = 'h-3.5 w-3.5' }: FestivalIconProps) {
  switch (festival) {
    case 'oscars':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <circle cx="12" cy="4.2" r="2.1" />
          <path d="M9 7.5c0-.6.5-1 1.2-1h3.6c.7 0 1.2.4 1.2 1l-.9 5.5-.6 6h-3l-.6-6L9 7.5Z" />
          <rect x="8" y="19.5" width="8" height="1.6" rx="0.5" />
          <rect x="6.5" y="21.4" width="11" height="1.6" rx="0.6" />
        </svg>
      );

    case 'cannes':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          {/* Diagonal golden palm branch resting over emerald-cut crystal cushion */}
          <path d="M5.2 15.8c3.6-2.5 7.9-6 13.4-11.2l.8.9C13.9 10.7 9.6 14.1 6 16.6l-.8-.8Z" />
          {/* Heart-shaped stem base */}
          <circle cx="4.8" cy="16.4" r="1.1" />
          {/* Upper-left leaves along diagonal stem */}
          <path d="M8.5 13.3c-.6-2.1-.3-4.1.6-5.7.6 1.8.4 3.8-.6 5.7Z" />
          <path d="M11.2 11.2c-.5-2.1-.1-4.1.9-5.6.5 1.8.2 3.8-.9 5.6Z" />
          <path d="M13.9 9c-.4-2 .1-3.9 1.1-5.3.4 1.7.1 3.6-1.1 5.3Z" />
          <path d="M16.5 6.8c-.3-1.6.1-3.1 1-4.3.3 1.4 0 2.9-1 4.3Z" />
          {/* Lower-right leaves along diagonal stem */}
          <path d="M9 13.9c2.1.4 4.1 0 5.6-1.1-1.9-.3-3.8 0-5.6 1.1Z" />
          <path d="M11.7 11.8c2.1.3 4-.2 5.4-1.3-1.8-.2-3.7.2-5.4 1.3Z" />
          <path d="M14.4 9.5c1.9.2 3.7-.3 5-1.4-1.7-.1-3.4.4-5 1.4Z" />
          <path d="M17 7.1c1.5.1 3-.4 4-1.4-1.4-.1-2.8.4-4 1.4Z" />
          {/* Emerald-cut faceted crystal base */}
          <path d="M5.5 17.5h13l2 2-1.8 2H5.3l-1.8-2 2-2Z" opacity="0.88" />
        </svg>
      );

    case 'venice':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          {/* Sweeping feathered wing on lion's back */}
          <path d="M9.8 11.4C7.2 8.2 4.6 5.6 3.2 3.8c2.6.8 5.2 2.4 7.4 4.8-.6-1.7-1.4-3.3-2.5-4.7 2.4 1 4.6 3 5.9 5.8l-4.2 1.7Z" />
          {/* Lion body, mane, snout profile, legs */}
          <path d="M13.2 9.6c.4-1.5 1.5-2.6 3-2.6 1.2 0 2.1.6 2.6 1.5l1.6.6c.4.2.4.8 0 1l-1 .4v.9c0 .8-.5 1.5-1.2 1.9l-.6 1.4 1.1 2.9h-1.8l-.9-2.2h-1.4l-.3 2.2h-1.6l.3-3H9.3l-.5 3H7.1l.6-3.7c-.8-.6-1.3-1.5-1.3-2.6 0-1.3.9-2.4 2.2-2.6l4.6-.1Z" />
          {/* S-curve tail */}
          <path d="M6.8 11.8c-1.5-.2-2.7-1.2-2.7-2.6 0-.9.5-1.7 1.2-2.1l.6 1c-.4.2-.7.6-.7 1.1 0 .7.6 1.3 1.6 1.4v1.2Z" />
          {/* Rectangular block pedestal */}
          <rect x="4.5" y="18.5" width="15" height="3.4" rx="0.6" />
        </svg>
      );

    case 'berlin':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          {/* Renée Sintenis Golden Bear: upright bear with raised left arm & snout */}
          <circle cx="9.6" cy="4.4" r="1.1" />
          <path d="M8.8 5.3c0-1.3 1-2.2 2.3-2.2.9 0 1.7.5 2.1 1.3l1.7.6c.5.2.5.9 0 1.2l-1.5.5c-.2.5-.6 1-1.1 1.3" />
          <path d="M12.9 7.5c1.1-1 2.5-2.7 3.7-4.4.4-.6 1.2-.7 1.7-.2.5.5.4 1.2 0 1.7-1.1 1.5-2.3 3.1-3.3 4.4.4 1.4.4 2.9.2 4.3l1.1 4.9h-2.4l-1-3.8-1.4 3.8H9l.6-4.7c-.3-1.1-.4-2.3-.2-3.4l-2.3 1.5c-.5.3-1.2.2-1.5-.3-.3-.5-.2-1.2.3-1.5l3.1-2.1c.9-.6 1.9-.9 2.9-.7.4.1.7.2 1 .5Z" />
          {/* 2-tier trophy pedestal */}
          <rect x="6" y="18.6" width="12" height="1.5" rx="0.4" />
          <rect x="4.5" y="20.4" width="15" height="1.9" rx="0.5" />
        </svg>
      );

    case 'blue_dragon':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          {/* Blue Dragon Goddess holding circular dragon medallion overhead */}
          {/* Medallion ring/disc */}
          <path d="M12 2a3.3 3.3 0 1 0 0 6.6A3.3 3.3 0 0 0 12 2Zm0 1.3a2 2 0 1 1 0 4 2 2 0 0 1 0-4Z" />
          {/* Raised arms cradling medallion */}
          <path d="M8.5 5.6c-.5 1.7-.1 3.5 1.3 4.6l.9-.9c-.9-.8-1.2-2.1-.8-3.4l-1.4-.3Z" />
          <path d="M15.5 5.6c.5 1.7.1 3.5-1.3 4.6l-.9-.9c.9-.8 1.2-2.1.8-3.4l1.4-.3Z" />
          {/* Goddess head & slender flowing gown */}
          <circle cx="12" cy="9.6" r="1.1" />
          <path d="M10.4 11.1h3.2l.4 3.4.8 4.4H9.2l.8-4.4.4-3.4Z" />
          {/* Circular pedestal base */}
          <rect x="7.5" y="19.3" width="9" height="1.3" rx="0.4" />
          <rect x="6" y="20.9" width="12" height="1.7" rx="0.5" />
        </svg>
      );

    case 'cesar':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          {/* César compressed geometric bronze sculpture */}
          <path d="M8.5 3.5h7v3.2h-1.2v2.1h1.7v4.5h-1.3v2.5h1.1V19H8.2v-3.2h1.1v-2.5H8V8.8h1.7V6.7H8.5V3.5Z" />
          <rect x="7" y="19.8" width="10" height="2" rx="0.6" />
        </svg>
      );

    case 'bafta':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          {/* BAFTA bronze theatrical mask on pedestal */}
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2.5C8.1 2.5 5.4 5.2 5.4 9.1c0 4.4 2.8 8 6.6 8.3 3.8-.3 6.6-3.9 6.6-8.3 0-3.9-2.7-6.6-6.6-6.6ZM8.3 8.8c0-.9.8-1.5 1.8-1.4.8.1 1.4.7 1.4 1.4 0 .7-.7 1.2-1.6 1.2-.9 0-1.6-.5-1.6-1.2Zm4.2 0c0-.7.6-1.3 1.4-1.4 1-.1 1.8.5 1.8 1.4 0 .7-.7 1.2-1.6 1.2-.9 0-1.6-.5-1.6-1.2Zm-3 4.1c.6-.7 1.5-1.1 2.5-1.1s1.9.4 2.5 1.1c.3.4-.1 1-.6 1-.5 0-1.1-.3-1.9-.3s-1.4.3-1.9.3c-.5 0-.9-.6-.6-1Z"
          />
          <rect x="10.8" y="17.1" width="2.4" height="2.4" />
          <rect x="6.5" y="19.5" width="11" height="2.2" rx="0.6" />
        </svg>
      );
  }
}
