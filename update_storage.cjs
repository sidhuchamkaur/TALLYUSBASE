const fs = require('fs');
let code = fs.readFileSync('src/store/useStore.ts', 'utf8');
code = code.replace(
  `const idbStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    return (await get(name)) || null;
  },
  setItem: async (name: string, value: string): Promise<void> => {
    await set(name, value);
  },
  removeItem: async (name: string): Promise<void> => {
    await del(name);
  },
};`,
  `const idbStorage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    try {
      return (await get(name)) || localStorage.getItem(name) || null;
    } catch (e) {
      return localStorage.getItem(name) || null;
    }
  },
  setItem: async (name: string, value: string): Promise<void> => {
    try {
      await set(name, value);
    } catch (e) {
      localStorage.setItem(name, value);
    }
  },
  removeItem: async (name: string): Promise<void> => {
    try {
      await del(name);
    } catch (e) {
      localStorage.removeItem(name);
    }
  },
};`
);
fs.writeFileSync('src/store/useStore.ts', code);
