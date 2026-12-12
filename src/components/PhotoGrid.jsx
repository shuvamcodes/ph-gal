import PhotoCard from "./PhotoCard.jsx";

export default function PhotoGrid({ photos, onOpen, selectMode, selectedIds, onToggleSelect }) {
  if (photos.length === 0) {
    return (
      <div className="fade-up flex flex-col items-center justify-center mt-16 text-center">
        <div className="w-16 h-16 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-2xl mb-4">
          🖼
        </div>
        <p className="text-gray-400 text-sm">Nothing here yet</p>
        <p className="text-gray-600 text-xs mt-1">Drop a photo above to get started.</p>
      </div>
    );
  }

  return (
    <div>
      <p className="text-xs text-gray-600 mb-3">
        {photos.length} {photos.length === 1 ? "item" : "items"}
      </p>

      {/* Phones: 3 tight columns like a native gallery. Larger screens: roomier grid. */}
      <div className="fade-up grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-1 sm:gap-3 md:gap-4">
        {photos.map((photo) => (
          <PhotoCard
            key={photo.id}
            photo={photo}
            onOpen={onOpen}
            selectMode={selectMode}
            isSelected={selectedIds?.has(photo.id)}
            onToggleSelect={onToggleSelect}
          />
        ))}
      </div>
    </div>
  );
}