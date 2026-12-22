import React, { useState } from "react";
import { Copy, Plus, Trash2 } from "lucide-react";
import { useDocuments } from "./documentsContext.js";
import ConfirmDialog from "./ConfirmDialog.jsx";

const documentTitle = (doc) => {
  const data = doc.data || {};
  const number =
    doc.kind === "receipt"
      ? data.receiptNumber || "Receipt"
      : data.invoiceNumber || "Invoice";
  return `${number} - ${data.billedTo?.name || "Untitled"}`;
};

const DocumentsPanel = () => {
  const docs = useDocuments();
  const [pendingDelete, setPendingDelete] = useState(null);
  if (!docs) return null;

  const {
    documents,
    currentId,
    openDocument,
    newDocument,
    duplicateDocument,
    deleteDocument,
  } = docs;

  return (
    <div>
      <div className="mt-6 flex justify-between items-center gap-2 bg-neutral-50/50 rounded-sm px-4 py-1">
        <h1 className="text-neutral-900 text-xs">Documents</h1>
        <button
          onClick={newDocument}
          title="New document"
          className="text-neutral-500 hover:text-neutral-900 cursor-pointer"
        >
          <Plus size={13} />
        </button>
      </div>
      <div className="mt-2 space-y-1 max-h-56 overflow-y-auto">
        {documents.length === 0 && (
          <p className="ml-4 text-xs text-neutral-400">No documents yet</p>
        )}
        {documents.map((doc) => (
          <div
            key={doc.id}
            className={`group flex items-center justify-between gap-1 px-2 py-1 rounded-sm ${
              doc.id === currentId ? "bg-neutral-100" : "hover:bg-neutral-50"
            }`}
          >
            <button
              onClick={() => openDocument(doc.id)}
              className="flex-1 min-w-0 text-left cursor-pointer"
              title={documentTitle(doc)}
            >
              <span className="block truncate text-xs text-neutral-700">
                {documentTitle(doc)}
              </span>
            </button>
            <button
              onClick={() => duplicateDocument(doc.id)}
              title="Duplicate"
              className="p-1 rounded hover:bg-neutral-200/60 opacity-0 group-hover:opacity-100 focus:opacity-100 cursor-pointer transition-opacity"
            >
              <Copy size={11} className="text-neutral-500" />
            </button>
            {documents.length > 1 ? (
              <button
                onClick={() => setPendingDelete(doc)}
                title="Delete"
                className="p-1 rounded hover:bg-red-50 opacity-0 group-hover:opacity-100 focus:opacity-100 cursor-pointer transition-opacity"
              >
                <Trash2 size={11} className="text-red-500" />
              </button>
            ) : (
              <span
                title="The last document cannot be deleted"
                className="rounded-sm border border-neutral-200 px-1 py-0.5 text-[9px] uppercase tracking-wide text-neutral-400"
              >
                Default
              </span>
            )}
          </div>
        ))}
      </div>

      <ConfirmDialog
        isOpen={pendingDelete !== null}
        title="Delete document?"
        message={
          pendingDelete
            ? `${documentTitle(pendingDelete)} will be removed from this browser. This cannot be undone.`
            : ""
        }
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          deleteDocument(pendingDelete.id);
          setPendingDelete(null);
        }}
      />
    </div>
  );
};

export default DocumentsPanel;
