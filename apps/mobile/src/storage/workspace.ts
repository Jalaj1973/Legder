type Storage = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
};
export function workspace(storage: Storage, task: string, owner: string) {
  const key = "workspace.v1." + owner;
  let closed = false;
  return {
    read<T>(part: string, durable = false): T | undefined {
      const raw = storage.getItem(key + "." + part);
      if (!raw) return;
      try {
        const data = JSON.parse(raw);
        if (durable || data.task === task) return data.value;
      } catch {
        return;
      }
    },
    write(part: string, value: unknown) {
      if (!closed)
        storage.setItem(key + "." + part, JSON.stringify({ task, value }));
    },
    clear() {
      closed = true;
      for (const part of ["setup", "screen", "drafts", "displayName"])
        storage.removeItem(key + "." + part);
    },
  };
}
