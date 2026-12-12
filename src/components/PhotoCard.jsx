import { useState } from "react";

function getVideoThumbnail(url) {
  return url.replace(/\.[^./]+$/, ".jpg");
}

export default function PhotoCard({ photo, onOpen, selectMode, isSelected, onToggleSelect }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  function handleClick() {
    if (selectMode) {
      onToggleSelect(photo.id);
    } else {
      onOpen(photo);
    }
  }

  const isVideo = photo.type === "video";

  return (
    <div
      onClick={handleClick}
      className={`aspect-square rounded-lg sm:rounded-2xl overflow-hidden bg-white/[0.03] border cursor-pointer group relative transition-all duration-200 active:scale-[0.96] sm:hover:-translate-y-1 ${
        isSelected
          ? "border-indigo-400 shadow-[0_8px_30px_rgba(99,102,241,0.35)]"
          : "border-white/10 sm:hover:border-indigo-400/40 sm:hover:shadow-[0_8px_30px_rgba(99,102,241,0.25)]"
      }`}
    >
      {/* Loading shimmer */}
      {!loaded && !failed && (
        <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-white/[0.04] to-white/[0.08]" />
      )}

      {/* Fallback when a thumbnail cannot load (e.g. a video without a generated thumbnail) */}
      {failed && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/[0.04] text-gray-600 text-2xl">
          {isVideo ? "🎬" : "🖼"}
        </div>
      )}

      {!failed && (
        <img
          src={isVideo ? getVideoThumbnail(photo.url) : photo.url}
          alt={photo.name}
          loading="lazy"
          draggable={false}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover select-none transition duration-300 sm:group-hover:scale-105 ${
            loaded ? "opacity-100" : "opacity-0"
          } ${isSelected ? "scale-90 rounded-xl" : ""}`}
        />
      )}

      {/* Bottom gradient with file name (desktop hover only, keeps phones clean) */}
      <div className="hidden sm:block absolute inset-x-0 bottom-0 px-3 pt-8 pb-2 bg-gradient-to-t from-black/70 to-transparent opacity-0 group-hover:opacity-100 transition pointer-events-none">
        <p className="text-xs text-white/90 truncate">{photo.name}</p>
      </div>

      {isVideo && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/55 backdrop-blur-sm border border-white/20 flex items-center justify-center">
            <span className="text-white text-xs sm:text-sm ml-0.5">▶</span>
          </div>
        </div>
      )}

      {isVideo && (
        <span className="absolute bottom-1.5 left-1.5 text-[10px] px-1.5 py-0.5 rounded-md bg-black/60 text-white/90 pointer-events-none">
          VIDEO
        </span>
      )}

      {/* Selection indicator */}
      {selectMode && (
        <div
          className={`absolute top-1.5 right-1.5 sm:top-2 sm:right-2 w-6 h-6 rounded-full border-2 flex items-center justify-center transition ${
            isSelected
              ? "bg-indigo-500 border-indigo-300 scale-100"
              : "bg-black/40 border-white/60 scale-95"
          }`}
        >
          {isSelected && <span className="text-white text-xs">✓</span>}
        </div>
      )}
    </div>
  );
}