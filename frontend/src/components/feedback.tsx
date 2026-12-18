"use client";

import { useEffect } from "react";
import toast, { ToastBar, Toaster } from "react-hot-toast";

export function Feedback({
  error,
  notice,
  busy,
  clearError,
  clearNotice,
}: {
  error: string;
  notice: string;
  busy: boolean;
  clearError: (value: string) => void;
  clearNotice: (value: string) => void;
}) {
  useEffect(() => {
    if (!error) return;
    toast.error(error, { id: "platform-error", duration: 8000 });
    clearError("");
  }, [error, clearError]);
  useEffect(() => {
    if (!notice) return;
    toast.success(notice, { id: "platform-notice", duration: 5000 });
    clearNotice("");
  }, [notice, clearNotice]);
  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(
      () => toast.loading("Procesando…", { id: "platform-busy" }),
      400,
    );
    return () => {
      clearTimeout(timer);
      toast.dismiss("platform-busy");
    };
  }, [busy]);
  return (
    <Toaster
      position="bottom-right"
      gutter={12}
      toastOptions={{
        className: "app-toast",
        ariaProps: { role: "status", "aria-live": "polite" },
        error: { ariaProps: { role: "alert", "aria-live": "assertive" } },
      }}
    >
      {(notification) => (
        <ToastBar toast={notification}>
          {({ icon, message }) => (
            <>
              {icon}
              <div className="toast-message">{message}</div>
              {notification.type !== "loading" && (
                <button
                  type="button"
                  className="toast-close"
                  aria-label="Cerrar notificación"
                  onClick={() => toast.dismiss(notification.id)}
                >
                  ×
                </button>
              )}
            </>
          )}
        </ToastBar>
      )}
    </Toaster>
  );
}
