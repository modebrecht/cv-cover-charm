import test from "node:test";
import assert from "node:assert/strict";
import {exportFailureMessage} from "../../standalone/export-messages.mjs";
test("browser errors are actionable and not leaked",()=>{
 const message=exportFailureMessage(new Error("Cannot read properties of undefined (reading 'x')"),"docx",{otherReady:true});
 assert.match(message,/Word-Datei konnte nicht erstellt werden/);
 assert.match(message,/Schliesse das Download-Fenster/);
 assert.match(message,/PDF ist weiterhin verfügbar/);
 assert.match(message,/Eingaben bleiben/);
 assert.doesNotMatch(message,/undefined|Cannot read|Drucken/);
});
test("known preflight guidance is preserved and physical overflow does not offer an alternative",()=>{
 const err=Object.assign(Error("Lebenslauf: Sichtbarer Text liegt ausserhalb der A4-Seite. Verschiebe oder verkleinere das betroffene Element."),{code:"physical-overflow"});
 const message=exportFailureMessage(err,"pdf");
 assert.ok(message.startsWith(err.message));
 assert.doesNotMatch(message,/Drucken|Word ist weiterhin verfügbar/);
});
test("Word-only failure retains the workaround",()=>{
 const message=exportFailureMessage(Error("Word unterstützt die Bilddeckkraft dieses Elements noch nicht. Wähle 100 % oder PDF."),"docx",{otherReady:true});
 assert.match(message,/Bilddeckkraft/);assert.match(message,/Wähle 100 % oder PDF/);
});

test("when both formats are blocked, never promise an unavailable PDF",()=>{
 const msg=exportFailureMessage(Error("Word unterstützt die Bilddeckkraft dieses Elements noch nicht. Wähle 100 % oder PDF."),"docx",{otherBlocked:true});
 assert.match(msg,/Wähle 100 %\./);assert.doesNotMatch(msg,/oder PDF/);
 const second=exportFailureMessage(Error("Die Fotoposition auf dieser Folgeseite konnte für Word nicht sicher übernommen werden. PDF bleibt verfügbar."),"docx",{otherBlocked:true});
 assert.doesNotMatch(second,/PDF bleibt verfügbar/);
});
