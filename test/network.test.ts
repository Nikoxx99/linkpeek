import http from "node:http";
import type { AddressInfo } from "node:net";
import zlib from "node:zlib";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type FetchOptions, parseTarget, safeFetch } from "@/lib/net/fetch";
import { clientKey, RateLimiter, Slots } from "@/lib/net/limit";
import { isPublicAddress } from "@/lib/net/policy";

const options: FetchOptions = { accept: "*/*", maxBytes: 1000, onLimit: "cut", timeoutMs: 1000 };
const local = { address: (ip: string) => ip === "127.0.0.1" || ip === "::1", port: () => true };

describe("addresses", () => {
  it.each([
    "127.0.0.1",
    "10.0.0.1",
    "172.17.0.1",
    "192.168.1.1",
    "169.254.169.254",
    "100.71.212.46",
    "0.0.0.0",
    "224.0.0.1",
    "255.255.255.255",
    "192.0.2.1",
    "198.18.0.1",
    "::1",
    "::",
    "fe80::1",
    "fd00::1",
    "::ffff:127.0.0.1",
    "::ffff:10.0.0.1",
    "64:ff9b::7f00:1",
    "2002:7f00:1::",
    "2001:db8::1",
    "nope",
  ])("refuses %s", (ip) => expect(isPublicAddress(ip)).toBe(false));
  it.each(["1.1.1.1", "157.180.127.205", "2606:4700:4700::1111"])("accepts %s", (ip) =>
    expect(isPublicAddress(ip)).toBe(true),
  );
});

describe("targets", () => {
  it("adds https and keeps ports", () => {
    expect(parseTarget("example.com/a").href).toBe("https://example.com/a");
    expect(parseTarget("example.com:8080").port).toBe("8080");
    expect(() => parseTarget("")).toThrow("invalid_url");
  });
  it.each([
    ["http://127.0.0.1/", "blocked"],
    ["http://2130706433/", "blocked"],
    ["http://0x7f.1/", "blocked"],
    ["http://017700000001/", "blocked"],
    ["http://[::1]/", "blocked"],
    ["http://[::ffff:127.0.0.1]/", "blocked"],
    ["http://169.254.169.254/latest/meta-data/", "blocked"],
    ["http://localhost/", "blocked"],
    ["https://example.com:22/", "blocked"],
    ["file:///etc/passwd", "invalid_url"],
    ["gopher://example.com/", "invalid_url"],
    ["https://user:pass@example.com/", "invalid_url"],
  ])("%s is %s", async (url, reason) => {
    await expect(safeFetch(parseTarget(url), options)).rejects.toMatchObject({ reason });
  });
});

describe("requests", () => {
  let base = "";
  const server = http.createServer((request, response) => {
    const path = request.url ?? "/";
    if (path === "/loop") return response.writeHead(302, { location: "/loop" }).end();
    if (path === "/once") return response.writeHead(301, { location: "/ok" }).end();
    if (path === "/inside") return response.writeHead(302, { location: "http://10.0.0.1/" }).end();
    if (path === "/slow") return void response.write("a");
    if (path === "/big") return response.writeHead(200, { "content-length": "5000" }).end("b".repeat(5000));
    if (path === "/bomb") {
      return response
        .writeHead(200, { "content-encoding": "gzip" })
        .end(zlib.gzipSync("c".repeat(5_000_000)));
    }
    response.end("hello");
  });
  beforeAll(async () => {
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(() => {
    server.closeAllConnections();
    server.close();
  });
  const get = (path: string, extra: Partial<FetchOptions> = {}) =>
    safeFetch(new URL(path, base), { ...options, policy: local, ...extra });

  it("follows redirects and counts them", async () => {
    const result = await get("/once");
    expect(result).toMatchObject({ redirects: 1, status: 200, url: `${base}/ok` });
    expect(result.body.toString()).toBe("hello");
  });
  it("checks the address of every redirect", () =>
    expect(get("/inside")).rejects.toMatchObject({ reason: "blocked" }));
  it("stops redirect loops", () => expect(get("/loop")).rejects.toMatchObject({ reason: "redirects" }));
  it("stops a body that never ends", () =>
    expect(get("/slow", { timeoutMs: 200 })).rejects.toMatchObject({ reason: "timeout" }));
  it("cuts or refuses large bodies", async () => {
    expect((await get("/big")).body).toHaveLength(1000);
    expect(await get("/big", { onLimit: "fail" })).toMatchObject({ tooLarge: true, size: 5000 });
  });
  it("counts bytes after decompression", async () => {
    const result = await get("/bomb");
    expect(result.tooLarge).toBe(true);
    expect(result.body).toHaveLength(1000);
  });
});

describe("limits", () => {
  it("frees a slot when the window passes", () => {
    const limiter = new RateLimiter(2, 1000);
    expect([limiter.take("a", 0), limiter.take("a", 100), limiter.take("a", 200)]).toEqual([0, 0, 1]);
    expect(limiter.take("b", 200)).toBe(0);
    expect(limiter.take("a", 1001)).toBe(0);
  });
  it("trusts only the address added by the proxy", () => {
    expect(clientKey(new Headers({ "x-forwarded-for": "1.2.3.4, 8.8.8.8" }))).toBe("8.8.8.8");
    const key = (ip: string) => clientKey(new Headers({ "x-forwarded-for": ip }));
    expect(key("2606:4700::1")).toBe(key("2606:4700::2"));
  });
  it("refuses work above the cap", async () => {
    const slots = new Slots(1);
    let release = () => {};
    const first = slots.run(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        }),
    );
    expect(await slots.run(async () => 1)).toBeNull();
    release();
    await first;
    expect(await slots.run(async () => 1)).toBe(1);
  });
});
