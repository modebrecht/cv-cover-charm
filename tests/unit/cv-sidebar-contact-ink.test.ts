import { expect,test } from "bun:test";
import { cvSidebarContactScale } from "../../src/lib/docx-next/cv-sidebar-contact-ink";

test("short first-page contact fields match the authored width only when both faces run wide",()=>{
  expect(cvSidebarContactScale("Rosenweg 18",11.5,54.7)).toBe(90);
  expect(cvSidebarContactScale("079 555 18 23",11.5,61.5)).toBe(94);
  expect(cvSidebarContactScale("kontakt@beispiel.ch",11.5,87)).toBe(90);
  expect(cvSidebarContactScale("Rosenweg 18",11.5,64)).toBeUndefined();
});

test("an unsafe advance, font size or short identifier keeps its existing editable style",()=>{
  expect(cvSidebarContactScale("kontakt@beispiel.ch",11.5,60)).toBeUndefined();
  expect(cvSidebarContactScale("kontakt@beispiel.ch",13,87)).toBeUndefined();
  expect(cvSidebarContactScale("1800",11.5,51)).toBeUndefined();
});
