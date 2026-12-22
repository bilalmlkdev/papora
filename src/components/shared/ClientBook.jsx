import React, { useState } from "react";
import { Bookmark, Trash2 } from "lucide-react";
import { deleteClient, listClients, saveClient } from "./clientBook.js";

const ClientBook = ({ client, onPick }) => {
  const [clients, setClients] = useState(() => listClients());

  const handleSave = () => setClients(saveClient(client));
  const handleDelete = (id) => setClients(deleteClient(id));

  return (
    <div className="border-t border-dashed border-neutral-100 pt-4">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-sm font-medium text-neutral-700">Client book</h4>
        <button
          onClick={handleSave}
          title="Save this client for reuse"
          className="flex items-center gap-1 text-xs text-neutral-500 hover:text-neutral-900 cursor-pointer"
        >
          <Bookmark size={13} /> Save current
        </button>
      </div>

      {clients.length === 0 ? (
        <p className="text-[11px] text-neutral-400">
          Saved clients appear here for one-click reuse.
        </p>
      ) : (
        <div className="space-y-1 max-h-40 overflow-y-auto">
          {clients.map((saved) => (
            <div
              key={saved.id}
              className="flex items-center justify-between gap-2 px-2 py-1 rounded-sm bg-neutral-50/50"
            >
              <button
                onClick={() => onPick(saved)}
                className="flex-1 min-w-0 text-left cursor-pointer"
                title={`Use ${saved.name}`}
              >
                <span className="block truncate text-xs text-neutral-700">
                  {saved.name}
                </span>
                <span className="block truncate text-[10px] text-neutral-400">
                  {[saved.contact, saved.address].filter(Boolean).join(" - ")}
                </span>
              </button>
              <button
                onClick={() => handleDelete(saved.id)}
                title="Remove from client book"
                className="p-1 rounded hover:bg-red-50 cursor-pointer"
              >
                <Trash2 size={12} className="text-red-500" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ClientBook;
