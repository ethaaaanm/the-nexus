// Static replacement for the database: each file is fetched once and shared.
const cache = {};

export const loadData = (name) => {
  if (!cache[name]) {
    cache[name] = fetch(`${process.env.PUBLIC_URL}/data/${name}.json`).then((res) => {
      if (!res.ok) throw new Error(`Could not load ${name}.json (${res.status})`);
      return res.json();
    });
  }
  return cache[name];
};
