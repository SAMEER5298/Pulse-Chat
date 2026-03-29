import { Menu, Wifi, WifiOff, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import ChatWindow from "./components/ChatWindow";
import JoinModal from "./components/JoinModal";
import MessageInput from "./components/MessageInput";
import UserList from "./components/UserList";
import useSocket from "./hooks/useSocket";
import useChatStore from "./store/useChatStore";

const STORAGE_KEY = "pulsechat-username";
const TOKEN_STORAGE_KEY = "pulsechat-token";
const DEFAULT_TITLE = "PulseChat";

export default function App() {
  const {
    username,
    messages,
    users,
    typingUsers,
    isConnected,
    joinError,
    isJoining,
    setUsername,
    removeTypingUser,
    clearJoinError,
  } = useChatStore();
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const hiddenRef = useRef(false);
  const autoJoinRef = useRef(false);
  const previousLengthRef = useRef(0);
  const { joinRoom, sendMessage, sendTyping } = useSocket();

  useEffect(() => {
    if (autoJoinRef.current) {
      return;
    }

    autoJoinRef.current = true;
    const savedUsername = localStorage.getItem(STORAGE_KEY);

    if (savedUsername?.trim()) {
      const trimmed = savedUsername.trim();
      setUsername(trimmed);
      joinRoom(trimmed);
      setShowJoinModal(true);
      return;
    }

    setShowJoinModal(true);
  }, [joinRoom, setUsername]);

  useEffect(() => {
    if (username && isConnected && !joinError && !isJoining) {
      localStorage.setItem(STORAGE_KEY, username);
      setShowJoinModal(false);
    }
  }, [isConnected, isJoining, joinError, username]);

  useEffect(() => {
    if (joinError && joinError.toLowerCase().includes("session")) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  }, [joinError]);

  useEffect(() => {
    const handleVisibility = () => {
      hiddenRef.current = document.hidden;

      if (!document.hidden) {
        setUnreadCount(0);
        document.title = DEFAULT_TITLE;
      }
    };

    const handleFocus = () => {
      hiddenRef.current = false;
      setUnreadCount(0);
      document.title = DEFAULT_TITLE;
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", handleFocus);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  useEffect(() => {
    if (!messages.length) {
      previousLengthRef.current = 0;
      return;
    }

    const hasNewMessage = messages.length > previousLengthRef.current;
    const latestMessage = messages.at(-1);

    if (hasNewMessage && hiddenRef.current && latestMessage?.sender !== username) {
      setUnreadCount((count) => count + 1);
    }

    previousLengthRef.current = messages.length;
  }, [messages, username]);

  useEffect(() => {
    document.title = unreadCount ? `(${unreadCount}) ${DEFAULT_TITLE}` : DEFAULT_TITLE;
  }, [unreadCount]);

  const handleJoin = (nextUsername) => {
    clearJoinError();
    setUsername(nextUsername);
    joinRoom(nextUsername);
  };

  const handleSend = (text) => {
    sendMessage({ text });
  };

  const handleTyping = (isTyping) => {
    if (!username) {
      return;
    }

    if (!isTyping) {
      removeTypingUser(username);
    }

    sendTyping({ isTyping });
  };

  return (
      <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {showJoinModal ? <JoinModal error={joinError} loading={!isConnected || isJoining} onJoin={handleJoin} /> : null}

      <div className="flex h-screen overflow-hidden">
        <UserList
          currentUsername={username}
          isConnected={isConnected}
          onClose={() => setSidebarOpen(false)}
          open={sidebarOpen}
          users={users}
        />

        <main className="relative flex min-w-0 flex-1 flex-col">
          <header className="fixed inset-x-0 left-0 right-0 top-0 z-20 flex h-14 items-center justify-between border-b border-white/10 bg-[var(--bg-primary)]/85 px-4 backdrop-blur-xl md:left-[240px] md:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] text-[var(--text-primary)] transition hover:bg-white/[0.06] md:hidden"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open online users"
              >
                <Menu size={18} />
              </button>
              <div>
                <p className="text-base font-semibold text-[var(--text-primary)]"># general</p>
                <p className="text-xs text-[var(--text-muted)]">Single room group chat</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-[var(--text-muted)] sm:flex">
                {isConnected ? <Wifi size={14} className="text-[var(--online-dot)]" /> : <WifiOff size={14} className="text-amber-400" />}
                <span>{isConnected ? "Connected" : "Reconnecting..."}</span>
              </div>
              {sidebarOpen ? (
                <button
                  type="button"
                  className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] text-[var(--text-primary)] transition hover:bg-white/[0.06] md:hidden"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close online users"
                >
                  <X size={18} />
                </button>
              ) : null}
            </div>
          </header>

          {!isConnected && username ? (
            <div className="absolute left-1/2 top-16 z-10 -translate-x-1/2 rounded-full border border-amber-400/20 bg-amber-400/10 px-4 py-2 text-xs text-amber-200">
              Trying to reconnect to the room...
            </div>
          ) : null}

          <ChatWindow currentUsername={username} messages={messages} typingUsers={typingUsers.filter((name) => name !== username)} />
          <MessageInput disabled={!isConnected || !username} onSend={handleSend} onTyping={handleTyping} />
        </main>
      </div>
    </div>
  );
}
