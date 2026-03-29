const timeFormatter = new Intl.DateTimeFormat([], {
  hour: "numeric",
  minute: "2-digit",
});

export default function MessageBubble({ message, isOwn, showSender, showTime }) {
  if (message.type === "system") {
    return (
      <div className="message-enter my-4 flex justify-center px-2">
        <p className="rounded-full bg-[var(--system-msg)]/15 px-4 py-1.5 text-center text-xs italic text-[var(--system-msg)]">
          {message.text}
        </p>
      </div>
    );
  }

  return (
    <div className={`message-enter flex ${isOwn ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[78%] ${isOwn ? "items-end" : "items-start"} flex flex-col`}>
        {!isOwn && showSender ? (
          <span className="mb-1 px-1 text-[13px] font-bold text-[var(--text-primary)]">{message.sender}</span>
        ) : null}
        <div
          className={`rounded-3xl px-4 py-3 text-sm leading-6 shadow-lg shadow-black/10 ${
            isOwn
              ? "rounded-br-md bg-[var(--accent)] text-white"
              : "rounded-bl-md bg-[var(--bg-surface)] text-[var(--text-primary)]"
          }`}
        >
          {message.text}
        </div>
        {showTime ? (
          <span className="mt-1 px-1 text-[11px] text-[var(--text-muted)]">
            {timeFormatter.format(new Date(message.timestamp))}
          </span>
        ) : null}
      </div>
    </div>
  );
}
