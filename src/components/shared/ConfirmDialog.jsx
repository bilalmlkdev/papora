import React from "react";
import { AlertTriangle } from "lucide-react";

const ConfirmDialog = ({
  isOpen,
  title,
  message,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm rounded-lg bg-white p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="shrink-0 rounded-full bg-red-50 p-2">
            <AlertTriangle size={16} className="text-red-500" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-medium text-neutral-900">{title}</h3>
            {message && (
              <p className="mt-1 text-xs leading-relaxed text-neutral-500">
                {message}
              </p>
            )}
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            onClick={onCancel}
            className="rounded-sm border border-neutral-300 px-3 py-1.5 text-xs text-neutral-700 hover:bg-neutral-50 cursor-pointer transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            className="rounded-sm bg-red-500 px-3 py-1.5 text-xs text-white hover:bg-red-600 cursor-pointer transition-colors"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
