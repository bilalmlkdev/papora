// Reusable line items (services you bill again and again), in localStorage.

const STORAGE_KEY = "papora_item_book";
const MAX_ITEMS = 30;

const createId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `item-${Date.now()}-${Math.random().toString(16).slice(2)}`;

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

export const listItems = () => read();

export const saveItem = (item) => {
  const entry = {
    id: createId(),
    name: (item.name || "").trim(),
    description: (item.description || "").trim(),
    price: Math.max(0, Number(item.price) || 0),
  };
  if (!entry.name) return read();

  const list = read();
  const duplicate = list.find(
    (i) => i.name === entry.name && i.price === entry.price
  );
  if (duplicate) return list;

  return write([entry, ...list].slice(0, MAX_ITEMS));
};

export const deleteItem = (id) =>
  write(read().filter((item) => item.id !== id));
