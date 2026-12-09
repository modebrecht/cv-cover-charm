import { expect, test } from "bun:test";
import { edelInsetStripeGradient } from "@/lib/pdf-edel-chrome";

const paper = "rgb(255, 253, 250)";
const ink = "rgb(141, 107, 45)";
const chrome = (sign: "" | "-") =>
  `${paper} 0px ${sign}4.72441px 0px 0px inset, ${ink} 0px ${sign}5.74488px 0px 0px inset`;

test("paints Edel's existing stripe at mirrored inner edges", () => {
  expect(edelInsetStripeGradient(chrome("-"), "bottom")).toBe(
    `linear-gradient(to top, transparent 0px, transparent 4.72441px, ${ink} 4.72441px, ${ink} 5.74488px, transparent 5.74488px)`,
  );
  expect(edelInsetStripeGradient(chrome(""), "top")).toBe(
    `linear-gradient(to bottom, transparent 0px, transparent 4.72441px, ${ink} 4.72441px, ${ink} 5.74488px, transparent 5.74488px)`,
  );
});

test("does not replace other or blurred shadows", () => {
  for (const value of ["none", chrome(""), chrome("-").replace("5.74488", "5.2"),
    chrome("-").replace("0px 0px inset", "1px 0px inset")]) {
    expect(edelInsetStripeGradient(value, "bottom")).toBeUndefined();
  }
});
