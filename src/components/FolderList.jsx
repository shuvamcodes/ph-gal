import { useEffect, useState } from "react";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";

function FolderCard({ folder, onOpen, onDelete, onRename }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(folder.name);
  const [count, setCount] = useState(null);

  // Live photo count for this folder (folder docs already store their vaultId)
  useEffect(() => {
    const q = query(
      collection(db, "photos"),
      where("vaultId", "==", folder.vaultId),
      where("folderId", "==", folder.id)
    );
    const unsub = onSnapshot(q, (snap) => setCount(snap.size));
    return unsub;
  }, [folder.id, folder.vaultId]);

  function startRename(e) {
    e.stopPropagation();
    setName(folder.name);
    setEditing(true);
  }

  function submitRename(e) {
    e.preventDefault();
    e.stopPropagation();
    const trimmed = name.trim();
    if (trimmed && trimmed !== folder.name) {
      onRename(folder, trimmed);
    }
    setEditing(false);
  }

  return (
    <div
      className="group relative backdrop-blur-xl bg-white/[0.03] border border-white/10 rounded-2xl p-4 cursor-pointer transition-all duration-200 active:scale-[0.97] sm:hover:bg-white/[0.06] sm:hover:border-indigo-400/40 sm:hover:-translate-y-0.5 sm:hover:shadow-[0_8px_30px_rgba(99,102,241,0.2)]"
      onClick={() => !editing && onOpen(folder)}
    >
      <div className="w-11 h-11 rounded-xl bg-indigo-500/10 border border-indigo-400/20 flex items-center justify-center text-2xl mb-3">
        📁
      </div>

      {editing ? (
        <form onSubmit={submitRename} onClick={(e) => e.stopPropagation()}>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={submitRename}
            className="w-full text-sm bg-white/[0.08] border border-indigo-400/50 rounded-lg px-2 py-1 text-white outline-none"
          />
        </form>
      ) : (
        <>
          <p className="text-sm font-medium text-gray-100 truncate">{folder.name}</p>
          <p className="text-xs text-gray-500 mt-0.5">
            {count === null ? "\u00A0" : `${count} ${count === 1 ? "item" : "items"}`}
          </p>
        </>
      )}

      {!editing && (
        <div className="absolute top-2 right-2 flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition">
          <button
            onClick={startRename}
            className="w-8 h-8 sm:w-7 sm:h-7 flex items-center justify-center rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-gray-400 hover:text-indigo-300 text-xs transition"
            title="Rename folder"
          >
            ✎
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(folder);
            }}
            className="w-8 h-8 sm:w-7 sm:h-7 flex items-center justify-center rounded-full bg-white/[0.06] hover:bg-red-500/20 text-gray-400 hover:text-red-400 text-xs transition"
            title="Delete folder"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}

export default function FolderList({ folders, onOpen, onDelete, onRename }) {
  if (folders.length === 0) return null;

  return (
    <div className="fade-up grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4 mb-8">
      {folders.map((folder) => (
        <FolderCard
          key={folder.id}
          folder={folder}
          onOpen={onOpen}
          onDelete={onDelete}
          onRename={onRename}
        />
      ))}
    </div>
  );
}