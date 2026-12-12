import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  listenToVaults,
  createVault,
  deleteVault,
  setVaultDuressPassword,
  setVaultPassword,
  setVaultAvatar
} from "../vaults.js";
import { ADMIN_WORD } from "../config.js";
import VaultAvatar from "../components/VaultAvatar.jsx";
import AvatarCropModal from "../components/AvatarCropModal.jsx";

function SecretRow({ title, value, onEdit }) {
  const [show, setShow] = useState(false);

  return (
    <div className="w-full flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/10">
      <div className="min-w-0 text-left">
        <p className="text-[10px] uppercase tracking-wide text-gray-500">{title}</p>
        <p className="text-sm text-gray-200 truncate">
          {show ? value : "•".repeat(Math.min(value.length, 10))}
        </p>
      </div>
      <div className="shrink-0 flex items-center">
        {onEdit && (
          <button
            type="button"
            onClick={onEdit}
            className="w-7 h-7 flex items-center justify-center rounded-full text-gray-500 hover:text-indigo-300 hover:bg-white/[0.08] text-sm transition"
            title="Edit password"
          >
            ✎
          </button>
        )}
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="w-7 h-7 flex items-center justify-center rounded-full text-gray-500 hover:text-white hover:bg-white/[0.08] text-sm transition"
          title={show ? "Hide" : "Show"}
        >
          {show ? "🙈" : "👁"}
        </button>
      </div>
    </div>
  );
}

function DuressField({ vault, allUsedWords }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(vault.duressPassword || "");
  const [error, setError] = useState("");

  async function handleSave(e) {
    e.preventDefault();
    setError("");
    const trimmed = value.trim();

    if (trimmed) {
      if (trimmed === vault.password) {
        setError("Duress word can't match this gallery's real password.");
        return;
      }
      if (trimmed === ADMIN_WORD) {
        setError("That word is reserved for Settings.");
        return;
      }
      if (allUsedWords.includes(trimmed)) {
        setError("That word is already used elsewhere.");
        return;
      }
    }

    await setVaultDuressPassword(vault.id, trimmed || null);
    setEditing(false);
  }

  if (!editing) {
    return (
      <button
        onClick={() => {
          setValue(vault.duressPassword || "");
          setEditing(true);
        }}
        className="text-xs text-gray-500 hover:text-indigo-300 transition"
      >
        {vault.duressPassword ? "Edit duress word" : "+ Add duress word"}
      </button>
    );
  }

  return (
    <form onSubmit={handleSave} className="w-full flex flex-col gap-2">
      <input
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Duress word (blank to remove)"
        className="w-full text-xs bg-white/[0.06] border border-white/15 rounded-lg px-2 py-1.5 text-white outline-none focus:ring-2 focus:ring-indigo-400"
      />
      <div className="flex items-center justify-center gap-4">
        <button type="submit" className="text-xs text-indigo-300 hover:text-indigo-200">
          Save
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="text-xs text-gray-500 hover:text-white"
        >
          Cancel
        </button>
      </div>
      {error && <span className="text-xs text-red-400">{error}</span>}
    </form>
  );
}

// Appears when you tap a profile: type that gallery's password to open it directly
function UnlockModal({ vault, onSubmit, onCancel }) {
  const [value, setValue] = useState("");
  const [wrong, setWrong] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === "Escape") onCancel();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCancel]);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;

    const success = await onSubmit(trimmed);
    if (!success) {
      // wrong word: clear it, flash the field red, stay silent otherwise
      setValue("");
      setWrong(true);
      setTimeout(() => setWrong(false), 700);
      inputRef.current?.focus();
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-center justify-center px-4"
      onClick={onCancel}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="scale-in flex flex-col items-center"
      >
        <VaultAvatar
          id={vault.id}
          label={vault.label}
          avatar={vault.avatar}
          sizeClass="w-24 h-24"
          textClass="text-4xl"
        />
        <p className="text-white text-base font-medium mt-4 mb-5">{vault.label}</p>
        <input
          ref={inputRef}
          type="password"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck="false"
          placeholder="Password"
          className={`w-72 text-center px-5 py-3 rounded-xl bg-white/[0.06] border text-white text-lg tracking-wide outline-none focus:ring-2 backdrop-blur-xl transition ${
            wrong
              ? "border-red-400/70 ring-2 ring-red-400/60"
              : "border-white/15 focus:ring-indigo-400"
          }`}
        />
      </form>
    </div>,
    document.body
  );
}

function ProfileCard({ vault, vaults, onDelete, onOpenVault }) {
  const [editingPw, setEditingPw] = useState(false);
  const [pwValue, setPwValue] = useState("");
  const [pwError, setPwError] = useState("");
  const [showUnlock, setShowUnlock] = useState(false);
  const [pendingFile, setPendingFile] = useState(null);
  const fileInputRef = useRef(null);

  const allUsedWords = vaults.flatMap((v) =>
    [v.password, v.duressPassword].filter(Boolean)
  );
  const othersUsedWords = vaults
    .filter((v) => v.id !== vault.id)
    .flatMap((v) => [v.password, v.duressPassword].filter(Boolean));

  function startEditPassword() {
    setPwValue(vault.password || "");
    setPwError("");
    setEditingPw(true);
  }

  async function handleSavePassword(e) {
    e.preventDefault();
    setPwError("");
    const trimmed = pwValue.trim();

    if (!trimmed) {
      setPwError("Password can't be empty.");
      return;
    }
    if (trimmed === vault.password) {
      setEditingPw(false);
      return;
    }
    if (trimmed === ADMIN_WORD) {
      setPwError("That word is reserved for Settings.");
      return;
    }
    if (trimmed === vault.duressPassword) {
      setPwError("Password can't match this gallery's duress word.");
      return;
    }
    if (othersUsedWords.includes(trimmed)) {
      setPwError("That word is already used by another gallery.");
      return;
    }

    await setVaultPassword(vault.id, trimmed);
    setEditingPw(false);
  }

  function handleFileChosen(e) {
    const file = e.target.files?.[0];
    if (file) setPendingFile(file);
    e.target.value = ""; // allows choosing the same file again later
  }

  async function handleAvatarSaved(dataUrl) {
    await setVaultAvatar(vault.id, dataUrl);
    setPendingFile(null);
  }

  return (
    <div className="backdrop-blur-xl bg-white/[0.03] border border-white/10 rounded-2xl p-4 flex flex-col items-center text-center gap-3 transition-all duration-200 sm:hover:bg-white/[0.06] sm:hover:border-indigo-400/40 sm:hover:-translate-y-0.5">
      {/* Profile picture: tap to open the gallery, camera badge to change the picture */}
      <div className="relative">
        <button
          onClick={() => setShowUnlock(true)}
          className="rounded-full active:scale-95 transition focus:outline-none"
          title="Open this gallery"
        >
          <VaultAvatar
            id={vault.id}
            label={vault.label}
            avatar={vault.avatar}
            sizeClass="w-20 h-20 sm:w-24 sm:h-24"
            textClass="text-3xl sm:text-4xl"
          />
        </button>
        <button
          onClick={() => fileInputRef.current?.click()}
          className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-indigo-500 hover:bg-indigo-400 text-white text-sm flex items-center justify-center ring-2 ring-[#0b0c1a] shadow transition"
          title="Change profile picture"
        >
          📷
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFileChosen}
        />
      </div>

      <button
        onClick={() => setShowUnlock(true)}
        className="w-full min-w-0 focus:outline-none"
        title="Open this gallery"
      >
        <p className="text-white text-sm font-medium truncate">{vault.label}</p>
        <p className="text-[10px] text-gray-600 mt-0.5">Tap to open</p>
      </button>

      {editingPw ? (
        <form onSubmit={handleSavePassword} className="w-full flex flex-col gap-2">
          <input
            autoFocus
            value={pwValue}
            onChange={(e) => setPwValue(e.target.value)}
            placeholder="New password"
            className="w-full text-sm bg-white/[0.06] border border-white/15 rounded-lg px-3 py-1.5 text-white outline-none focus:ring-2 focus:ring-indigo-400"
          />
          <div className="flex items-center justify-center gap-4">
            <button type="submit" className="text-xs text-indigo-300 hover:text-indigo-200">
              Save
            </button>
            <button
              type="button"
              onClick={() => setEditingPw(false)}
              className="text-xs text-gray-500 hover:text-white"
            >
              Cancel
            </button>
          </div>
          {pwError && <span className="text-xs text-red-400">{pwError}</span>}
        </form>
      ) : (
        <SecretRow
          title="Password"
          value={vault.password || ""}
          onEdit={startEditPassword}
        />
      )}

      {vault.duressPassword && (
        <SecretRow title="Duress word" value={vault.duressPassword} />
      )}

      <DuressField vault={vault} allUsedWords={allUsedWords} />

      <div className="flex items-center gap-4">
        {vault.avatar && (
          <button
            onClick={() => setVaultAvatar(vault.id, null)}
            className="text-xs text-gray-600 hover:text-gray-300 transition"
          >
            Remove photo
          </button>
        )}
        <button
          onClick={() => onDelete(vault)}
          className="text-xs text-gray-600 hover:text-red-400 transition"
        >
          Delete
        </button>
      </div>

      {showUnlock && (
        <UnlockModal
          vault={vault}
          onSubmit={(typed) => onOpenVault(vault, typed)}
          onCancel={() => setShowUnlock(false)}
        />
      )}

      {pendingFile && (
        <AvatarCropModal
          file={pendingFile}
          onSave={handleAvatarSaved}
          onCancel={() => setPendingFile(null)}
        />
      )}
    </div>
  );
}

export default function Settings({ onBack, onOpenVault }) {
  const [vaults, setVaults] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [label, setLabel] = useState("");
  const [password, setPassword] = useState("");
  const [duressPassword, setDuressPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const unsub = listenToVaults(setVaults);
    return unsub;
  }, []);

  const allUsedWords = vaults.flatMap((v) =>
    [v.password, v.duressPassword].filter(Boolean)
  );

  async function handleCreate(e) {
    e.preventDefault();
    setError("");

    const trimmedLabel = label.trim();
    const trimmedPassword = password.trim();
    const trimmedDuress = duressPassword.trim();

    if (!trimmedLabel || !trimmedPassword) return;

    if (trimmedPassword === ADMIN_WORD) {
      setError("That word is reserved for Settings — pick a different one.");
      return;
    }
    if (allUsedWords.includes(trimmedPassword)) {
      setError("That password is already used by another gallery.");
      return;
    }
    if (trimmedDuress) {
      if (trimmedDuress === trimmedPassword) {
        setError("Duress word can't match this gallery's own password.");
        return;
      }
      if (trimmedDuress === ADMIN_WORD) {
        setError("That word is reserved for Settings.");
        return;
      }
      if (allUsedWords.includes(trimmedDuress)) {
        setError("That duress word is already used elsewhere.");
        return;
      }
    }

    await createVault(trimmedLabel, trimmedPassword, trimmedDuress || null);
    setLabel("");
    setPassword("");
    setDuressPassword("");
    setShowForm(false);
  }

  async function handleDelete(vault) {
    if (
      !confirm(
        `Delete gallery "${vault.label}"? Its photos will stay in the database but become unreachable.`
      )
    )
      return;
    await deleteVault(vault.id);
  }

  return (
    <div className="min-h-full max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <header className="flex items-center justify-between mb-8">
        <h1 className="text-xl font-semibold tracking-tight text-white">Settings</h1>
        <button
          onClick={onBack}
          className="text-sm text-gray-400 hover:text-white transition"
        >
          Back
        </button>
      </header>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="max-w-2xl backdrop-blur-xl bg-white/[0.03] border border-white/10 rounded-2xl p-6 mb-8"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-white text-sm font-medium">Add a new gallery</h2>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setError("");
              }}
              className="text-xs text-gray-500 hover:text-white"
            >
              Close
            </button>
          </div>

          {error && <p className="text-red-400 text-sm mb-3">{error}</p>}

          <input
            autoFocus
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Label (e.g. Family Photos)"
            className="w-full mb-3 px-4 py-2.5 rounded-xl bg-white/[0.05] border border-white/10 text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-indigo-400 transition"
          />
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Secret word for this gallery"
            className="w-full mb-3 px-4 py-2.5 rounded-xl bg-white/[0.05] border border-white/10 text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-indigo-400 transition"
          />
          <input
            value={duressPassword}
            onChange={(e) => setDuressPassword(e.target.value)}
            placeholder="Duress word (optional) — opens an empty decoy instead"
            className="w-full mb-4 px-4 py-2.5 rounded-xl bg-white/[0.05] border border-white/10 text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-indigo-400 transition"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-medium transition"
          >
            Create Gallery
          </button>
        </form>
      )}

      <h2 className="text-white text-sm font-medium mb-4">Galleries</h2>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
        {vaults.map((vault) => (
          <ProfileCard
            key={vault.id}
            vault={vault}
            vaults={vaults}
            onDelete={handleDelete}
            onOpenVault={onOpenVault}
          />
        ))}

        {/* Add tile, like "Add account" in Google's account chooser */}
        <button
          onClick={() => setShowForm(true)}
          className="rounded-2xl border-2 border-dashed border-white/15 hover:border-indigo-400/50 hover:bg-white/[0.03] p-4 flex flex-col items-center justify-center gap-3 min-h-[200px] transition"
        >
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white/[0.04] border border-white/10 flex items-center justify-center text-4xl text-gray-400">
            +
          </div>
          <span className="text-sm text-gray-400">Add gallery</span>
        </button>
      </div>

      {vaults.length === 0 && (
        <p className="text-gray-600 text-sm mt-6">No galleries yet — tap + to create one.</p>
      )}
    </div>
  );
}