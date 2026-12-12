import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const VIEW = 260; // size of the crop area on screen (px)
const OUT = 256; // size of the saved picture (px)
const MAX_ZOOM = 3;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export default function AvatarCropModal({ file, onSave, onCancel }) {
  const [img, setImg] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [saving, setSaving] = useState(false);

  const pointersRef = useRef(new Map());
  const lastPointRef = useRef({ x: 0, y: 0 });
  const pinchStartRef = useRef(null);

  // Load the chosen file as an image
  useEffect(() => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => setImg(image);
    image.onerror = () => onCancel();
    image.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === "Escape") onCancel();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCancel]);

  // The image always fills the whole circle at zoom 1
  const base = img ? VIEW / Math.min(img.width, img.height) : 1;
  const scale = base * zoom;
  const dw = img ? img.width * scale : VIEW;
  const dh = img ? img.height * scale : VIEW;

  function clampOffset(off, zoomValue) {
    if (!img) return off;
    const s = base * zoomValue;
    const maxX = Math.max(0, (img.width * s - VIEW) / 2);
    const maxY = Math.max(0, (img.height * s - VIEW) / 2);
    return { x: clamp(off.x, -maxX, maxX), y: clamp(off.y, -maxY, maxY) };
  }

  function changeZoom(next) {
    const z = clamp(next, 1, MAX_ZOOM);
    setZoom(z);
    setOffset((o) => clampOffset(o, z));
  }

  function handlePointerDown(e) {
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture(e.pointerId);
    lastPointRef.current = { x: e.clientX, y: e.clientY };

    if (pointersRef.current.size === 2) {
      const [a, b] = Array.from(pointersRef.current.values());
      pinchStartRef.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom };
    }
  }

  function handlePointerMove(e) {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const [a, b] = Array.from(pointersRef.current.values());
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      changeZoom(pinchStartRef.current.zoom * (dist / pinchStartRef.current.dist));
    } else if (pointersRef.current.size === 1) {
      const dx = e.clientX - lastPointRef.current.x;
      const dy = e.clientY - lastPointRef.current.y;
      lastPointRef.current = { x: e.clientX, y: e.clientY };
      setOffset((o) => clampOffset({ x: o.x + dx, y: o.y + dy }, zoom));
    }
  }

  function handlePointerUp(e) {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchStartRef.current = null;
    // after a pinch, continue dragging smoothly from the remaining finger
    const remaining = Array.from(pointersRef.current.values())[0];
    if (remaining) lastPointRef.current = remaining;
  }

  function handleSave() {
    if (!img) return;
    setSaving(true);

    // Which part of the original image sits inside the crop area
    const sx = (dw / 2 - VIEW / 2 - offset.x) / scale;
    const sy = (dh / 2 - VIEW / 2 - offset.y) / scale;
    const sSize = VIEW / scale;

    const canvas = document.createElement("canvas");
    canvas.width = OUT;
    canvas.height = OUT;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#111";
    ctx.fillRect(0, 0, OUT, OUT);
    ctx.drawImage(img, sx, sy, sSize, sSize, 0, 0, OUT, OUT);

    onSave(canvas.toDataURL("image/jpeg", 0.85));
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-center justify-center px-4"
      onClick={onCancel}
    >
      <div
        className="scale-in w-full max-w-sm backdrop-blur-xl bg-[#0f1020]/90 border border-white/10 rounded-2xl p-5 flex flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-white text-sm font-medium mb-1">Profile picture</h2>
        <p className="text-gray-500 text-xs mb-4">Drag to move, pinch or use the slider to zoom</p>

        <div
          className="relative overflow-hidden rounded-xl bg-black"
          style={{ width: VIEW, height: VIEW, touchAction: "none" }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          {img ? (
            <img
              src={img.src}
              alt=""
              draggable={false}
              className="absolute select-none pointer-events-none"
              style={{
                left: VIEW / 2 + offset.x - dw / 2,
                top: VIEW / 2 + offset.y - dh / 2,
                width: dw,
                height: dh,
                maxWidth: "none"
              }}
            />
          ) : (
            <div className="absolute inset-0 animate-pulse bg-white/[0.06]" />
          )}

          {/* Circle guide: everything outside the circle is dimmed */}
          <div
            className="absolute inset-0 rounded-full pointer-events-none border-2 border-white/70"
            style={{ boxShadow: "0 0 0 999px rgba(0,0,0,0.6)" }}
          />
        </div>

        <input
          type="range"
          min="1"
          max={MAX_ZOOM}
          step="0.01"
          value={zoom}
          onChange={(e) => changeZoom(parseFloat(e.target.value))}
          className="w-full mt-5 accent-indigo-400"
        />

        <div className="flex items-center gap-3 mt-5 w-full">
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-white text-sm transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!img || saving}
            className="flex-1 px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-medium transition disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}