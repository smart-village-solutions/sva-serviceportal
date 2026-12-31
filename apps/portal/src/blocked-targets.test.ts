import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { officeView } from "@sva/bus/detail";
import { expect, test, vi } from "vitest";
import { blockedTargets } from "./blocked-targets.server";
import { withOfficeMap } from "./registry.server";

test("Notfallsperre wird erneut aus der Betriebsdatei geladen und trennt Portal und URL", ({
  onTestFinished,
}) => {
  const dir = mkdtempSync(join(tmpdir(), "portal-ops-"));
  onTestFinished(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "sperre.json");
  const url = "https://portal.example/dienst?form=1";
  writeFileSync(file, JSON.stringify({ a: [url] }));
  expect(blockedTargets("a", file)(`${url}#start`)).toBe(true);
  expect(blockedTargets("a", file)(url)).toBe(true);
  expect(blockedTargets("b", file)(url)).toBe(false);
  expect(blockedTargets("a", file)(`${url}2`)).toBe(false);
  writeFileSync(file, JSON.stringify({ a: [] }));
  expect(blockedTargets("a", file)(url)).toBe(false);
  const report = vi.spyOn(console, "error").mockImplementation(() => {});
  onTestFinished(() => report.mockRestore());
  writeFileSync(file, "{");
  expect(blockedTargets("a", file)(url)).toBe(true);
  expect(blockedTargets("a", join(dir, "missing"))(url)).toBe(true);
  writeFileSync(file, JSON.stringify({ a: ["javascript:alert()"] }));
  expect(blockedTargets("a", file)(url)).toBe(true);
  expect(report).toHaveBeenCalledTimes(3);
});

test("Termin sperren und Website der Stelle beibehalten", () => {
  const url = "https://office.example/";
  const appointment = "https://appointment.example/";
  const office = withOfficeMap(
    officeView({
      id: "1",
      name: "Büro",
      communications: [{ type: { name: "WWW" }, value: url }],
      onlineAppointment: { link: appointment },
    }),
    "localhost",
    undefined,
    true,
    (target) => target === appointment,
  );
  expect(office.linkBlocked).toBe(true);
  expect(office.appointment).toBe("");
  expect(office.contacts[0]?.url).toBe(url);
});
