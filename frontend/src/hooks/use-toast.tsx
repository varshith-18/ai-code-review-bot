import * as React from "react";

export type ToastProps = {
  id?: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  variant?: "default" | "destructive";
  duration?: number;
};

type ToastState = {
  toasts: Required<ToastProps>[];
};

const ToastContext = React.createContext<{
  state: ToastState;
  add: (t: ToastProps) => string;
  remove: (id: string) => void;
} | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<ToastState>({ toasts: [] });

  const remove = React.useCallback((id: string) => {
    setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
  }, []);

  const add = React.useCallback(
    (t: ToastProps) => {
      const id = t.id ?? Math.random().toString(36).slice(2);
      const toast: Required<ToastProps> = {
        id,
        title: t.title ?? null,
        description: t.description ?? null,
        action: t.action ?? null,
        variant: t.variant ?? "default",
        duration: t.duration ?? 3500,
      } as Required<ToastProps>;
      setState((s) => ({ toasts: [toast, ...s.toasts] }));
      if (toast.duration > 0) {
        setTimeout(() => remove(id), toast.duration);
      }
      return id;
    },
    [remove]
  );

  const value = React.useMemo(() => ({ state, add, remove }), [state, add, remove]);
  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToast() {
  const ctx = React.useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return {
    toasts: ctx.state.toasts,
    toast: ctx.add,
    dismiss: ctx.remove,
  };
}

export const toast = (t: ToastProps) => {
  console.warn("toast() used outside provider; no-op.");
  return "";
};
