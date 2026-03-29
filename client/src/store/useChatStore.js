import { create } from "zustand";

const dedupeMessages = (messages) => {
  const seen = new Set();

  return messages.filter((message) => {
    if (!message?.id || seen.has(message.id)) {
      return false;
    }

    seen.add(message.id);
    return true;
  });
};

const useChatStore = create((set) => ({
  username: "",
  messages: [],
  users: [],
  typingUsers: [],
  isConnected: false,
  joinError: "",
  isJoining: false,

  setUsername: (username) => set({ username }),
  setJoinError: (joinError) => set({ joinError }),
  clearJoinError: () => set({ joinError: "" }),
  setJoining: (isJoining) => set({ isJoining }),
  addMessage: (message) =>
    set((state) => ({
      messages: dedupeMessages([...state.messages, message]).slice(-50),
    })),
  setMessages: (messages) => set({ messages: dedupeMessages(messages).slice(-50) }),
  setUsers: (users) => set({ users }),
  setTypingUser: (username) =>
    set((state) => ({
      typingUsers: state.typingUsers.includes(username)
        ? state.typingUsers
        : [...state.typingUsers, username],
    })),
  removeTypingUser: (username) =>
    set((state) => ({
      typingUsers: state.typingUsers.filter((name) => name !== username),
    })),
  clearTypingUsers: () => set({ typingUsers: [] }),
  setConnected: (isConnected) => set({ isConnected }),
}));

export default useChatStore;
