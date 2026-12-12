import { vaultSignatureColors } from "../utils/vaultSignature.js";

// Round avatar for a gallery: its profile picture if it has one,
// otherwise the first letter of its name on the gallery's own colors.
export default function VaultAvatar({
  id,
  label,
  avatar,
  sizeClass = "w-10 h-10",
  textClass = "text-base"
}) {
  const { colorA, colorB } = vaultSignatureColors(id);
  const initial = (label || "?").trim().charAt(0).toUpperCase();

  if (avatar) {
    return (
      <img
        src={avatar}
        alt={label}
        draggable={false}
        className={`${sizeClass} rounded-full object-cover ring-2 ring-white/10 shadow-lg select-none`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} ${textClass} rounded-full flex items-center justify-center font-semibold text-white ring-2 ring-white/10 shadow-lg select-none`}
      style={{ background: `linear-gradient(135deg, ${colorA}, ${colorB})` }}
    >
      {initial}
    </div>
  );
}