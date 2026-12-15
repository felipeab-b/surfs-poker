import { describe, expect, it } from "vitest";

import { formatCents, formatClock, formatNumber, formatSignedCents } from "./format";

describe("format", () => {
  it("formatCents", () => {
    expect(formatCents(2000)).toBe("R$ 20,00");
    expect(formatCents(760_050)).toBe("R$ 7.600,50");
    expect(formatCents(0)).toBe("R$ 0,00");
  });

  it("formatSignedCents", () => {
    expect(formatSignedCents(5600)).toBe("+R$ 56,00");
    expect(formatSignedCents(-4000)).toBe("−R$ 40,00");
    expect(formatSignedCents(0)).toBe("R$ 0,00");
  });

  it("formatNumber", () => {
    expect(formatNumber(1820)).toBe("1.820");
    expect(formatNumber(15.14)).toBe("15,14");
  });

  it("formatClock arredonda para cima (não mostra 00:00 antes da hora)", () => {
    expect(formatClock(20 * 60_000)).toBe("20:00");
    expect(formatClock(65_000)).toBe("01:05");
    expect(formatClock(500)).toBe("00:01");
    expect(formatClock(0)).toBe("00:00");
    expect(formatClock(-10)).toBe("00:00");
    expect(formatClock(3_900_000)).toBe("1:05:00");
  });
});
