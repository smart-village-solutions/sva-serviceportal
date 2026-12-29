import { expect, test } from "vitest";
import { mailRecipient } from "./mail-recipient";

test("Mailadresse behält das Trennzeichen und kodiert Sonderzeichen im lokalen Teil", () => {
  expect(mailRecipient("hilfe+ort%40#team@example.org")).toBe(
    "hilfe%2Bort%2540%23team@example.org",
  );
  expect(mailRecipient("feedback@example.org")).toBe("feedback@example.org");
});
