import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import VaultAvatar from "./VaultAvatar.jsx";

// Popup opened by tapping the avatar inside a gallery.
// "Switch user" asks for a password; whichever gallery that password belongs to opens.
export default function AccountPopup({
  vaultId,
  label,
  avatar,
  onSwitchUser,
  onLock,
  onClose
}) {
  const [mode, setMode] = useState("account"); // "account" | "switch"
  const [value, setValue] = useState("");
  const [wrong, setWrong] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (mode === "switch") inputRef.current?.focus();
  }, [mode]);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;

    const success = await onSwitchUser(trimmed);
    if (success) {
      onClose();
    } else {
      // wrong word: clear it and flash the field red, nothing else
      setValue("");
      setWrong(true);
      setTimeout(() => setWrong(false), 700);
      inputRef.current?.focus();
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center px-4"
      onClick={onClose}
    >
      <div
        className="scale-in relative w-full max-w-xs backdrop-blur-xl bg-[#101124]/95 border border-white/10 rounded-2xl p-6 flex flex-col items-center text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-white text-sm transition"
          title="Close"
        >
          ✕
        </button>

        {mode === "account" ? (
          <>
            <VaultAvatar
              id={vaultId}
              label={label}
              avatar={avatar}
              sizeClass="w-24 h-24"
              textClass="text-4xl"
            />
            <p className="text-white text-base font-medium mt-4 truncate max-w-full">
              {label || "My Gallery"}
            </p>
            <p className="text-gray-500 text-xs mt-0.5">This gallery is open</p>

            <button
              onClick={() => setMode("switch")}
              className="mt-6 w-full px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-medium transition"
            >
              Switch user
            </button>
            <button
              onClick={onLock}
              className="mt-2 w-full px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-white text-sm transition"
            >
              Lock gallery
            </button>
          </>
        ) : (
          <form onSubmit={handleSubmit} className="w-full flex flex-col items-center">
            <h2 className="text-white text-base font-medium mt-1 mb-5">Switch user</h2>
            <input
              ref={inputRef}
              type="password"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck="false"
              placeholder="Password"
              className={`w-full text-center px-5 py-3 rounded-xl bg-white/[0.06] border text-white text-lg tracking-wide outline-none focus:ring-2 transition ${
                wrong
                  ? "border-red-400/70 ring-2 ring-red-400/60"
                  : "border-white/15 focus:ring-indigo-400"
              }`}
            />
            <button
              type="button"
              onClick={() => {
                setMode("account");
                setValue("");
              }}
              className="mt-5 text-xs text-gray-500 hover:text-white transition"
            >
              Back
            </button>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}