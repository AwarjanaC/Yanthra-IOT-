type Badge = {
  key: string;
  name: string;
  description: string;
  threshold: number;
};

const BADGE_STYLES: Record<string, { ring: string; icon: string; label: string }> = {
  FIRST_TUTORIAL:         { ring: "ring-amber-600",   icon: "bg-amber-600",   label: "Bronze" },
  THREE_TUTORIALS:        { ring: "ring-slate-400",   icon: "bg-slate-400",   label: "Silver" },
  FIVE_TUTORIALS:         { ring: "ring-brand-500",   icon: "bg-brand-500",   label: "Teal"   },
  TEN_TUTORIALS:          { ring: "ring-yellow-400",  icon: "bg-yellow-400",  label: "Gold"   },
  TWENTY_FIVE_TUTORIALS:  { ring: "ring-purple-400",  icon: "bg-purple-400",  label: "Platinum" },
};

function BadgeIcon({ badgeKey }: { badgeKey: string }) {
  const style = BADGE_STYLES[badgeKey] ?? { ring: "ring-brand-500", icon: "bg-brand-500", label: "" };
  return (
    <div className={`flex h-16 w-16 items-center justify-center rounded-full ring-4 ${style.ring} ${style.icon}`}>
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-8 w-8 text-slate-900">
        <path d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
      </svg>
    </div>
  );
}

export default function BadgeEarnedModal({
  badges,
  onClose,
}: {
  badges: Badge[];
  onClose: () => void;
}) {
  if (badges.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />

      {/* Card */}
      <div className="relative w-full max-w-sm rounded-3xl border border-white/10 bg-brand-900 p-8 shadow-2xl">
        <div className="flex flex-col items-center gap-6 text-center">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-500">
              Achievement Unlocked
            </p>
            <h2 className="text-2xl font-semibold text-slate-100">
              {badges.length === 1 ? "New Badge Earned!" : `${badges.length} Badges Earned!`}
            </h2>
          </div>

          <div className="flex flex-wrap justify-center gap-6">
            {badges.map((badge) => (
              <div key={badge.key} className="flex flex-col items-center gap-2">
                <BadgeIcon badgeKey={badge.key} />
                <p className="font-semibold text-slate-100">{badge.name}</p>
                <p className="text-xs text-slate-400">{badge.description}</p>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-2xl bg-brand-500 px-6 py-2.5 text-sm font-semibold text-slate-900 transition hover:brightness-110"
          >
            Awesome!
          </button>
        </div>
      </div>
    </div>
  );
}
