// @vitest-environment jsdom
import { expect, test } from "vitest";
import { formText } from "./place-selector";

test("Suchformular übernimmt nur Textfelder und keine Dateinamen", () => {
  const form = document.createElement("form");
  form.innerHTML = '<input name="q" value="Wohngeld"><input type="file" name="upload">';
  expect(formText(form, "q")).toBe("Wohngeld");
  expect(formText(form, "upload")).toBe("");
  expect(formText(form, "missing")).toBe("");
});
