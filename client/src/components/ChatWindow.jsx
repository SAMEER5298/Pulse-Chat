import { useEffect, useMemo, useRef } from "react";
import MessageBubble from "./MessageBubble";

export default function ChatWindow({ messages, typingUsers, currentUsername }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, typingUsers]);

  const typingLabel = useMemo(() => {
    if (!typingUsers.length) {
      return "";
    }

    if (typingUsers.length === 1) {
      return `${typingUsers[0]} is typing`;
    }

    if (typingUsers.length === 2) {
      return `${typingUsers[0]} and ${typingUsers[1]} are typing`;
    }

    return `${typingUsers[0]} and ${typingUsers.length - 1} others are typing`;
  }, [typingUsers]);

  return (
    <div className="flex-1 overflow-y-auto px-4 pb-28 pt-20 sm:px-6">
      {messages.length ? (
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-1">
          {messages.map((message, index) => {
            const previousMessage = messages[index - 1];
            const nextMessage = messages[index + 1];
            const isOwn = message.sender === currentUsername;
            const showSender =
              message.type === "message" &&
              !isOwn &&
              (!previousMessage ||
                previousMessage.type !== "message" ||
                previousMessage.sender !== message.sender);
            const showTime =
              message.type === "message" &&
              (!nextMessage || nextMessage.type !== "message" || nextMessage.sender !== message.sender);

            return (
              <MessageBubble
                key={message.id}
                isOwn={isOwn}
                message={message}
                showSender={showSender}
                showTime={showTime}
              />
            );
          })}
        </div>
      ) : (
        <div className="flex h-full items-center justify-center">
          <div className="rounded-3xl border border-dashed border-white/10 bg-white/[0.03] px-8 py-10 text-center">
            <p className="text-lg font-semibold text-[var(--text-primary)]">No messages yet. Say hello! 👋</p>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              The room is ready whenever you want to break the silence.
            </p>
          </div>
        </div>
      )}

      {typingLabel ? (
        <div className="pointer-events-none mx-auto mt-4 flex w-full max-w-4xl items-center gap-3 px-2 text-sm text-[var(--text-muted)]">
          <div className="flex items-center gap-1">
            <span className="typing-dot" />
            <span className="typing-dot [animation-delay:120ms]" />
            <span className="typing-dot [animation-delay:240ms]" />
          </div>
          <span>{typingLabel}...</span>
        </div>
      ) : null}
      <div ref={bottomRef} />
    </div>
  );
}
