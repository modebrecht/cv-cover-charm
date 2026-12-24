// Allowlist per document. Never present a fallback design as a supported one.
const templates = {cover:["edelDark","modern","citrus","brief","serioes","human","warm2","warm3","horizon","orbit","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf","verlauf2","verlauf3","klassisch","freundlich","edel","blockig","welle","pastell","sonne","studio"],cv:["edelDark","modern","citrus","brief","serioes","human","warm2","horizon","orbit","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf","verlauf2","verlauf3","klassisch","freundlich","edel","blockig","welle","pastell","sonne","studio"],letter:["edelDark","modern","citrus","brief","serioes","human","warm2","horizon","orbit","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf","verlauf2","verlauf3","klassisch","freundlich","edel","blockig","welle","pastell","sonne","studio"]};

export function templateSupported(part, id) {
  return Object.hasOwn(templates,part) && templates[part].includes(id);
}

export const standaloneClassicCv = (id,layout) => !(["brief","aurora","citrus","human","serioes","edge","glow","violetPulse","sonne","freundlich","edelDark","edel","welle","pastell","klassisch","monoLuxe","terracotta","colorful","studio3","cove","prism","ledger","horizon","orbit","diagonal","sunrise","gallery","forestFlow","warm2","verlauf2","verlauf3","ribbon","studio2","neon","verlauf","blockig","studio"].includes(id)&&["modern","executive","sidebar"].includes(layout)) && ( (id==="modern" && ["classic","minimal","timeline","editorial"].includes(layout)) || ["edelDark","citrus","brief","serioes","human","warm2","horizon","orbit","diagonal","violetPulse","ribbon","cove","sunrise","ledger","prism","gallery","edge","colorful","studio3","studio2","forestFlow","aurora","monoLuxe","glow","terracotta","neon","verlauf","verlauf2","verlauf3","klassisch","freundlich","edel","blockig","welle","pastell","sonne","studio"].includes(id));

export const standaloneSidebarMasonry = template => templateSupported("cv",template);

export const standaloneSidebarFree = (template,key) => templateSupported("cv",template) &&
  (["person","schule","erfahrung","sprachen","hobbys","staerken","referenzen"].includes(key)||String(key).startsWith("custom:"));
