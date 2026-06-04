import type { ToastState } from "../types/models";

interface ToastProps {
  state: ToastState;
}

export const Toast = ({ state }: ToastProps) => {
  return (
    <div
      className={`fixed bottom-6 right-6 z-50 flex max-w-sm items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900 px-5 py-3.5 text-slate-100 shadow-2xl transition duration-300 ${
        state.visible ? "translate-y-0 opacity-100" : "translate-y-24 opacity-0"
      }`}
    >
      <span
        className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-lg ${
          state.isError ? "bg-rose-500/10 text-rose-400" : "bg-emerald-500/10 text-emerald-400"
        }`}
      >
        <i className={`fa-solid ${state.isError ? "fa-triangle-exclamation" : "fa-check"} text-xs`} />
      </span>
      <div>
        <h5 className="text-xs font-semibold text-white">{state.title}</h5>
        <p className="mt-0.5 text-[11px] text-slate-400">{state.text}</p>
      </div>
    </div>
  );
};
