import React from "react";
import { Plus, Trash2 } from "lucide-react";

const ItemLibrary = ({ items, symbol, onAdd, onDelete }) => {
  if (items.length === 0) {
    return (
      <p className="text-[11px] text-neutral-400">
        Save an item from the add dialog and it will show up here.
      </p>
    );
  }

  return (
    <div className="space-y-1 max-h-32 overflow-y-auto">
      {items.map((entry) => (
        <div
          key={entry.id}
          className="flex items-center justify-between gap-2 px-2 py-1 rounded-sm bg-neutral-50/50"
        >
          <button
            onClick={() => onAdd(entry)}
            className="flex-1 min-w-0 text-left text-xs text-neutral-700 truncate cursor-pointer"
            title={`Add ${entry.name}`}
          >
            {entry.name}
            <span className="text-neutral-400">
              {" "}
              - {symbol}
              {entry.price}
            </span>
          </button>
          <button
            onClick={() => onDelete(entry.id)}
            title="Remove from library"
            className="p-1 rounded hover:bg-red-50 cursor-pointer"
          >
            <Trash2 size={11} className="text-red-500" />
          </button>
          <button
            onClick={() => onAdd(entry)}
            title="Add to invoice"
            className="p-1 rounded hover:bg-neutral-200 cursor-pointer"
          >
            <Plus size={11} className="text-neutral-600" />
          </button>
        </div>
      ))}
    </div>
  );
};

export default ItemLibrary;
