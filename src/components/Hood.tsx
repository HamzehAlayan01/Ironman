// "The runner": an original hooded night runner — hood up, face in shadow, two eyes.
// Pure SVG + CSS (no images). Poses: rope (jump rope), stand, peek (head + shoulders).
// Mood: "low" dims the eyes and slumps the head, "high" brightens them and lifts the chin.

export type HoodMood = "low" | "ok" | "high";
export type HoodPose = "rope" | "stand" | "peek";

const HOODIE = "#252c36";
const HOODIE_EDGE = "#3a4350";
const LEGS = "#11151b";
const SHOE = "#c6f135";

export function Hood({
  pose = "stand",
  mood = "ok",
  size = 48,
  className = "",
  title,
}: {
  pose?: HoodPose;
  mood?: HoodMood;
  size?: number;
  className?: string;
  title?: string;
}) {
  const eye = mood === "low" ? 0.45 : mood === "high" ? 1 : 0.8;
  const glow = mood === "high" ? "drop-shadow(0 0 2px #e8ecf0)" : undefined;
  const tilt = mood === "low" ? 8 : mood === "high" ? -4 : 0;
  const viewBox = pose === "peek" ? "8 1 32 30" : "0 0 48 72";
  const h = pose === "peek" ? size * (30 / 32) : size * 1.5;

  return (
    <svg
      viewBox={viewBox}
      width={size}
      height={h}
      className={`hood hood-${pose} ${className}`}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      overflow="visible"
    >
      {pose === "rope" && <ellipse className="hood-shadow" cx="24" cy="69.5" rx="9" ry="1.6" fill="#000" opacity="0.45" />}

      <g className="hood-body">
        {/* rope behind the body when it's over the head */}
        {pose === "rope" && (
          <g className="hood-rope">
            <path d="M9 40 Q24 79 39 40" fill="none" stroke="#e8ecf0" strokeWidth="1.5" strokeLinecap="round" />
          </g>
        )}

        {pose !== "peek" && (
          <>
            {/* legs + shoes */}
            <path d="M19.5 45 L19 63" stroke={LEGS} strokeWidth="4" strokeLinecap="round" />
            <path d="M28.5 45 L29 63" stroke={LEGS} strokeWidth="4" strokeLinecap="round" />
            <rect x="15.5" y="62" width="7" height="3.4" rx="1.6" fill={SHOE} />
            <rect x="26.5" y="62" width="7" height="3.4" rx="1.6" fill={SHOE} />
          </>
        )}

        {/* hoodie */}
        <path d="M13.5 27 Q24 22.5 34.5 27 L36.5 47 Q24 50.5 11.5 47 Z" fill={HOODIE} stroke={HOODIE_EDGE} strokeWidth="0.6" />
        <path d="M20 37 Q24 39 28 37" stroke={HOODIE_EDGE} strokeWidth="0.6" fill="none" />
        <path d="M22.5 27.5 L22 33 M25.5 27.5 L26 33" stroke="#9aa3ad" strokeWidth="0.5" strokeLinecap="round" />

        {/* arms */}
        {pose === "rope" && (
          <>
            <path d="M15 29 Q11 34 9.5 39.5" stroke={HOODIE} strokeWidth="3.6" strokeLinecap="round" fill="none" />
            <path d="M33 29 Q37 34 38.5 39.5" stroke={HOODIE} strokeWidth="3.6" strokeLinecap="round" fill="none" />
            <circle cx="9.2" cy="40.3" r="1.6" fill={HOODIE_EDGE} />
            <circle cx="38.8" cy="40.3" r="1.6" fill={HOODIE_EDGE} />
          </>
        )}
        {pose === "stand" && (
          <>
            <path d="M14.5 29 Q12.5 37 13.5 44" stroke={HOODIE} strokeWidth="3.6" strokeLinecap="round" fill="none" />
            <path d="M33.5 29 Q35.5 37 34.5 44" stroke={HOODIE} strokeWidth="3.6" strokeLinecap="round" fill="none" />
          </>
        )}

        {/* head: hood with the face in shadow */}
        <g className="hood-head" style={{ transform: `rotate(${tilt}deg)`, transformOrigin: "24px 25px", transformBox: "view-box" }}>
          <path d="M14.5 17.5 Q14.5 4.5 24 4 Q33.5 4.5 33.5 17.5 Q33.5 26 24 26.5 Q14.5 26 14.5 17.5 Z" fill={HOODIE} stroke={HOODIE_EDGE} strokeWidth="0.6" />
          <path d="M24 4.2 Q22.5 9 23 12" stroke={HOODIE_EDGE} strokeWidth="0.5" fill="none" />
          <ellipse cx="24" cy="17.5" rx="6" ry="6.6" fill="#030405" />
          <g className="hood-eyes" style={{ filter: glow }}>
            <ellipse cx="21.6" cy="17" rx="0.95" ry="1.05" fill="#e8ecf0" opacity={eye} />
            <ellipse cx="26.4" cy="17" rx="0.95" ry="1.05" fill="#e8ecf0" opacity={eye} />
          </g>
        </g>
      </g>
    </svg>
  );
}
