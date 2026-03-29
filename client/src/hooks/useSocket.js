import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import useChatStore from "../store/useChatStore";

const TOKEN_STORAGE_KEY = "pulsechat-token";

const getSocketUrl = () => {
  if (import.meta.env.VITE_SOCKET_URL) {
    return import.meta.env.VITE_SOCKET_URL;
  }

  if (typeof window !== "undefined") {
    return window.location.origin;
  }

  return undefined;
};

const SOCKET_URL = getSocketUrl();

export default function useSocket() {
  const isConnected = useChatStore((state) => state.isConnected);
  const [socket, setSocket] = useState(null);
  const joinedRef = useRef("");
  const {
    addMessage,
    clearJoinError,
    clearTypingUsers,
    removeTypingUser,
    setConnected,
    setJoining,
    setJoinError,
    setMessages,
    setTypingUser,
    setUsers,
  } = useChatStore();

  useEffect(() => {
    const socketInstance = io(SOCKET_URL, {
      transports: ["polling", "websocket"],
      autoConnect: true,
      reconnection: true,
    });

    setSocket(socketInstance);

    socketInstance.on("connect", () => {
      setConnected(true);

      if (joinedRef.current) {
        setJoining(true);
        socketInstance.emit("join_room", {
          username: joinedRef.current,
          token: localStorage.getItem(TOKEN_STORAGE_KEY) || "",
        });
      }
    });

    socketInstance.on("disconnect", () => {
      setConnected(false);
      clearTypingUsers();
    });

    socketInstance.on("connect_error", () => {
      setConnected(false);
      setJoining(false);
    });

    socketInstance.on("message_history", (history) => {
      setMessages(history);
    });

    socketInstance.on("receive_message", (message) => {
      addMessage(message);
    });

    socketInstance.on("user_list", (users) => {
      setUsers(users);
    });

    socketInstance.on("user_typing", ({ username, isTyping }) => {
      if (!username) {
        return;
      }

      if (isTyping) {
        setTypingUser(username);
      } else {
        removeTypingUser(username);
      }
    });

    socketInstance.on("join_success", ({ token }) => {
      if (token) {
        localStorage.setItem(TOKEN_STORAGE_KEY, token);
      }

      clearJoinError();
      setJoining(false);
    });

    socketInstance.on("join_error", ({ message }) => {
      if (!message) {
        return;
      }

      if (message.toLowerCase().includes("session")) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
      }

      setJoinError(message);
      setJoining(false);
    });

    socketInstance.on("message_error", ({ message }) => {
      if (!message) {
        return;
      }

      addMessage({
        id: `message-error-${Date.now()}`,
        sender: "system",
        text: message,
        timestamp: new Date().toISOString(),
        type: "system",
      });
    });

    return () => {
      socketInstance.disconnect();
      setConnected(false);
      setJoining(false);
      clearTypingUsers();
    };
  }, [
    addMessage,
    clearJoinError,
    clearTypingUsers,
    removeTypingUser,
    setConnected,
    setJoining,
    setJoinError,
    setMessages,
    setTypingUser,
    setUsers,
  ]);

  const joinRoom = useCallback((username) => {
    const trimmedUsername = username.trim();
    clearJoinError();

    if (!trimmedUsername || !socket) {
      joinedRef.current = trimmedUsername;
      setJoining(Boolean(trimmedUsername));
      return;
    }

    joinedRef.current = trimmedUsername;
    setJoining(true);
    socket.emit("join_room", {
      username: trimmedUsername,
      token: localStorage.getItem(TOKEN_STORAGE_KEY) || "",
    });
  }, [clearJoinError, setJoining, socket]);

  const sendMessage = useCallback((payload) => {
    if (!socket) {
      return;
    }

    socket.emit("send_message", payload);
  }, [socket]);

  const sendTyping = useCallback((payload) => {
    if (!socket) {
      return;
    }

    socket.emit("typing", payload);
  }, [socket]);

  return {
    socket,
    isConnected,
    joinRoom,
    sendMessage,
    sendTyping,
  };
}
