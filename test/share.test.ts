import { describe, expect, it } from "vitest";
import { sharedAddress, shareHash } from "@/lib/share";

describe("shared address", () => {
  it("survives the round trip behind the #", () => {
    const address = "example.com/a?b=1&c=á#d+e";
    expect(sharedAddress({ search: "", hash: shareHash(address) })).toBe(address);
  });
  it("still reads links written with ?url=", () => {
    expect(sharedAddress({ search: "?url=example.com", hash: "" })).toBe("example.com");
  });
  it("ignores anything else", () => {
    expect(sharedAddress({ search: "?utm_source=x", hash: "#diagnosis" })).toBeNull();
  });
});
