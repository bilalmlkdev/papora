// Saved clients, kept in localStorage. Small, plain data, no server.

const STORAGE_KEY = "papora_client_book";
const MAX_CLIENTS = 20;

const createId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `client-${Date.now()}-${Math.random().toString(16).slice(2)}`;

const read = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const write = (list) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  return list;
};

export const listClients = () => read();

export const saveClient = (client) => {
  const entry = {
    id: createId(),
    name: (client.name || "").trim(),
    contact: (client.contact || "").trim(),
    address: (client.address || "").trim(),
  };
  if (!entry.name) return read();

  const list = read();
  const duplicate = list.find(
    (c) => c.name === entry.name && c.contact === entry.contact
  );
  if (duplicate) return list;

  return write([entry, ...list].slice(0, MAX_CLIENTS));
};

export const deleteClient = (id) =>
  write(read().filter((client) => client.id !== id));
