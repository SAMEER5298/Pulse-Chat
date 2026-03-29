const palette = [
  "from-cyan-400 to-sky-500",
  "from-emerald-400 to-teal-500",
  "from-pink-400 to-rose-500",
  "from-amber-400 to-orange-500",
  "from-violet-400 to-fuchsia-500",
  "from-indigo-400 to-blue-500",
];

const getAvatarStyle = (username = "") => {
  const total = username.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return palette[total % palette.length];
};

export default function UserList({ users, currentUsername, isConnected, open, onClose }) {
  const sortedUsers = [...users].sort((a, b) => {
    if (a.username === currentUsername) {
      return -1;
    }

    if (b.username === currentUsername) {
      return 1;
    }

    return a.username.localeCompare(b.username);
  });

  return (
    <>
      <div
        className={`fixed inset-0 z-30 bg-black/50 transition md:hidden ${
          open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
      />
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[240px] flex-col border-r border-white/10 bg-[var(--bg-secondary)]/95 p-4 backdrop-blur-xl transition duration-300 md:static md:z-0 md:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--accent)]">Live Room</p>
            <h2 className="mt-2 text-base font-semibold text-[var(--text-primary)]">{users.length} online</h2>
          </div>
          <span className={`h-3 w-3 rounded-full ${isConnected ? "bg-[var(--online-dot)]" : "bg-amber-400"}`} />
        </div>

        <div className="mt-4 flex-1 space-y-2 overflow-y-auto pr-1">
          {sortedUsers.length ? (
            sortedUsers.map((user) => (
              <div
                key={user.id}
                className="user-enter flex items-center gap-3 rounded-2xl border border-white/5 bg-white/[0.03] px-3 py-3 transition hover:bg-white/[0.05]"
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br ${getAvatarStyle(
                    user.username
                  )} text-sm font-semibold text-white`}
                >
                  {user.username.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                    {user.username}
                    {user.username === currentUsername ? (
                      <span className="ml-1 text-xs font-medium text-[var(--accent)]">(you)</span>
                    ) : null}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">Available now</p>
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-white/10 px-3 py-4 text-sm text-[var(--text-muted)]">
              Waiting for people to join the room.
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
