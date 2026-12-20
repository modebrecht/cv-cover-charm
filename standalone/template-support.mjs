// Allowlist per document. Never present a fallback design as a supported one.
const templates = {cover:["modern","citrus","brief"],cv:["modern","citrus","brief"],letter:["modern","citrus","brief"]};

export function templateSupported(part, id) {
  return Object.hasOwn(templates,part) && templates[part].includes(id);
}
