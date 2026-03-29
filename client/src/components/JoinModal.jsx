import { useEffect, useState } from "react";

export default function JoinModal({ onJoin, loading, error: serverError }) {
  const [value, setValue] = useState("");
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    const nextValue = value.trim();
    if (!nextValue) {
      setValidationError("");
      return;
    }

    if (nextValue.length < 2 || nextValue.length > 20) {
      setValidationError("Username must be 2-20 characters.");
      return;
    }

    setValidationError("");
  }, [value]);

  const handleSubmit = () => {
    const username = value.trim();

    if (username.length < 2 || username.length > 20) {
      setValidationError("Username must be 2-20 characters.");
      return;
    }

    onJoin(username);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 backdrop-blur-md">
      <div className="modal-enter w-full max-w-md rounded-3xl border border-white/10 bg-[var(--bg-secondary)] p-8 shadow-2xl shadow-black/40">
        <div className="mb-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.32em] text-[var(--accent)]">
            Welcome to PulseChat
          </p>
          <h1 className="mt-3 text-3xl font-semibold text-[var(--text-primary)]">Pick your chat name</h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Jump into <span className="font-medium text-[var(--text-primary)]"># general</span> with a
            username that everyone can recognize.
          </p>
        </div>

        <label className="mb-3 block text-sm font-medium text-[var(--text-primary)]" htmlFor="username">
          Enter your username
        </label>
        <input
          id="username"
          autoFocus
          maxLength={20}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              handleSubmit();
            }
          }}
          placeholder="Enter your username"
          className="w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-[var(--text-primary)] outline-none transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/30"
        />
        <div className="mt-2 flex min-h-5 items-center justify-between text-xs">
          <span className="text-rose-400">{validationError || serverError}</span>
          <span className="text-[var(--text-muted)]">{value.trim().length}/20</span>
        </div>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading || !value.trim() || Boolean(validationError)}
          className="mt-6 w-full rounded-2xl bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Connecting..." : "Join chat"}
        </button>
      </div>
    </div>
  );
}
