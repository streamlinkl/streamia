// Verified badge — the StreamLink hummingbird inside a small rounded rectangle,
// in the blue people recognise from other platforms (#3BA9FF → #1877F2; the
// mobile app's premium-badge.tsx uses the same colours). Shown next to the name
// on every profile card (profile page, public profile, feed, sidebar, leaderboard,
// lists…) when `isVerified`. Plain presentational component — safe to use in
// both server and client components.

export default function PremiumBadge({ size = 16, className = '', title = 'Verified' }) {
  const boxH = Math.round(size * 1.3)
  return (
    <span
      title={title}
      aria-label="Verified"
      className={`inline-flex items-center justify-center flex-shrink-0 align-middle ${className}`}
      style={{
        width: boxH + 4,
        height: boxH,
        borderRadius: Math.max(4, Math.round(boxH * 0.26)),
        background: 'linear-gradient(135deg, #3BA9FF 0%, #1877F2 100%)',
        boxShadow: '0 1px 2px rgba(24, 119, 242, 0.4)',
      }}
    >
      <span
        aria-hidden="true"
        style={{
          display: 'inline-block',
          width: size,
          height: size,
          backgroundColor: '#fff',
          WebkitMaskImage: 'url(/brand/icon.svg)',
          maskImage: 'url(/brand/icon.svg)',
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskPosition: 'center',
          maskPosition: 'center',
          WebkitMaskSize: 'contain',
          maskSize: 'contain',
        }}
      />
    </span>
  )
}
