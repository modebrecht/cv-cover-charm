/* CVCC static: lossless transport of existing dossier-v1 data. */
export const KIND = "cv-cover-charm-dossier";
export const PARTS = Object.freeze(["cover", "cv", "letter"]);
const record = value => value !== null && typeof value === "object" &&
  !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;
const own = (obj, key) => Object.hasOwn(obj, key);

export function parseProject(text) {
  let value;
  try { value = JSON.parse(text); }
  catch { throw new Error("Die Datei enthält kein gültiges JSON."); }
  if (!record(value) || value.kind !== KIND || value.version !== 1) {
    throw new Error("Die Datei ist kein CVCC-Dossier im Format 1.");
  }
  if (!PARTS.some(key => own(value, key))) {
    throw new Error("Die Datei enthält keine Dossierteile.");
  }
  for (const key of PARTS) {
    if (own(value, key) && (!record(value[key]) || !record(value[key].data))) {
      throw new Error("Mindestens ein Dokument ist beschädigt.");
    }
  }
  return value;
}

export function setText(project, part, path, text) {
  if (!PARTS.includes(part) || !Array.isArray(path) || path.length < 1 ||
      path.some(key => typeof key !== "string" || !key ||
        ["__proto__", "constructor", "prototype"].includes(key)) ||
      typeof text !== "string" || !own(project, part)) {
    throw new Error("Dieses Feld kann nicht geändert werden.");
  }
  const next = structuredClone(project);
  let target = next[part].data;
  for (const key of path.slice(0, -1)) {
    if (!own(target, key) || !record(target[key])) {
      throw new Error("Dieses Feld fehlt im Dokument.");
    }
    target = target[key];
  }
  const field = path.at(-1);
  if (own(target, field) && typeof target[field] !== "string") {
    throw new Error("Dieses Feld ist kein Textfeld.");
  }
  target[field] = text;
  return next;
}

export function serializeProject(project, stamp = new Date()) {
  const next = {...project, savedAt: stamp.toISOString()};
  return JSON.stringify(next, null, 2) + "\n";
}
