import ipaddr from "ipaddr.js";

/** Decides which addresses and ports the server is allowed to reach. */
export interface NetworkPolicy {
  address(ip: string): boolean;
  port(port: number): boolean;
}

/**
 * True only for globally routable unicast addresses. Everything else (loopback, private, link-local,
 * carrier-grade NAT, multicast, documentation, and IPv6 ranges that embed an IPv4 address) is refused.
 */
export function isPublicAddress(ip: string): boolean {
  if (!ipaddr.isValid(ip)) return false;
  return ipaddr.parse(ip).range() === "unicast";
}

export const publicWeb: NetworkPolicy = {
  address: isPublicAddress,
  port: (port) => port === 80 || port === 443,
};
