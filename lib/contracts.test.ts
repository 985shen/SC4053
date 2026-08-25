import { describe, expect, it } from "vitest";
import { parseFactoryAddress } from "./contracts";

describe("parseFactoryAddress", () => {
  it("normalizes a valid configured address", () => {
    expect(
      parseFactoryAddress(" 0x0000000000000000000000000000000000000001 "),
    ).toBe("0x0000000000000000000000000000000000000001");
  });

  it("rejects invalid configured addresses", () => {
    expect(parseFactoryAddress("not-an-address")).toBeUndefined();
    expect(parseFactoryAddress("  ")).toBeUndefined();
    expect(parseFactoryAddress(undefined)).toBeUndefined();
  });
});
