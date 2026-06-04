import { useCallback, useMemo, useState } from "react";
import type { ToastState } from "../types/models";

const INITIAL_TOAST: ToastState = {
  title: "Systemmeldung",
  text: "Aktion erfolgreich ausgefuehrt.",
  isError: false,
  visible: false
};

export const useToast = () => {
  const [toast, setToast] = useState<ToastState>(INITIAL_TOAST);

  const showToast = useCallback((title: string, text: string, isError = false): void => {
    setToast({ title, text, isError, visible: true });
    window.setTimeout(() => {
      setToast((current) => ({ ...current, visible: false }));
    }, 3500);
  }, []);

  return useMemo(
    () => ({
      toast,
      showToast
    }),
    [toast, showToast]
  );
};
