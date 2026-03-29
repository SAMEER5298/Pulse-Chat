import { SendHorizontal } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export default function MessageInput({ disabled, onSend, onTyping }) {
  const [value, setValue] = useState("");
  const typingTimeoutRef = useRef(null);
  const textareaRef = useRef(null);

  const resizeTextarea = () => {
    const textarea = textareaRef.current;
    if (!textarea) {
      return;
    }

    textarea.style.height = "0px";
    const nextHeight = Math.min(textarea.scrollHeight, 96);
    textarea.style.height = `${nextHeight}px`;
  };

  useEffect(() => {
    resizeTextarea();
  }, [value]);

  useEffect(
    () => () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    },
    []
  );

  const emitTyping = () => {
    onTyping(true);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      onTyping(false);
    }, 2000);
  };

  const handleChange = (event) => {
    const nextValue = event.target.value.slice(0, 500);
    setValue(nextValue);

    if (nextValue.trim()) {
      emitTyping();
    } else {
      onTyping(false);
    }
  };

  const handleSend = () => {
    const text = value.trim();

    if (!text || disabled) {
      return;
    }

    onSend(text);
    setValue("");
    onTyping(false);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
  };

  return (
    <div className="sticky bottom-0 z-20 border-t border-white/10 bg-[var(--bg-primary)]/90 px-4 py-4 backdrop-blur-xl sm:px-6">
      <div className="mx-auto flex max-w-4xl items-end gap-3 rounded-3xl border border-white/10 bg-[var(--bg-secondary)]/80 p-3 shadow-2xl shadow-black/20">
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          disabled={disabled}
          maxLength={500}
          onChange={handleChange}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              handleSend();
            }
          }}
          placeholder={disabled ? "Connecting to chat..." : "Type a message"}
          className="max-h-24 min-h-[48px] flex-1 resize-none bg-transparent px-3 py-3 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)] disabled:cursor-not-allowed"
        />
        <button
          type="button"
          onClick={handleSend}
          disabled={disabled || !value.trim()}
          className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent)] text-white transition hover:bg-[var(--accent-hover)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label="Send message"
        >
          <SendHorizontal size={18} />
        </button>
      </div>
      <div className="mx-auto mt-2 flex max-w-4xl justify-end px-1 text-xs text-[var(--text-muted)]">
        {value.length > 400 ? <span>{value.length}/500</span> : null}
      </div>
    </div>
  );
}
