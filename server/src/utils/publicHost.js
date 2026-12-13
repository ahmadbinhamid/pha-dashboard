// utils/publicHost.js
// Keeps tenant-supplied hostnames away from our own internal network.

const dns = require("dns").promises;
const net = require("net");
const { httpError } = require("./http/httpError");

const PRIVATE_V4 = [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
];
const PRIVATE_V6 = [
  ["::", 128],
  ["::1", 128],
  ["64:ff9b::", 96],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
];

const blocked = new net.BlockList();
for (const [address, prefix] of PRIVATE_V4) blocked.addSubnet(address, prefix, "ipv4");
for (const [address, prefix] of PRIVATE_V6) blocked.addSubnet(address, prefix, "ipv6");

/** True for loopback, private, link-local and other non-public addresses. */
function isPrivateAddress(address) {
  const family = net.isIP(address);
  if (!family) return true;
  // BlockList also matches IPv4-mapped IPv6 against the IPv4 ranges.
  return blocked.check(address, family === 6 ? "ipv6" : "ipv4");
}

/** Throws 400 unless every address the host resolves to is public. */
async function assertPublicHost(hostname) {
  let addresses;
  try {
    addresses = await dns.lookup(hostname, { all: true });
  } catch {
    throw httpError(`We couldn't find the server "${hostname}"`, 400);
  }
  if (addresses.some(({ address }) => isPrivateAddress(address))) {
    throw httpError("That server address isn't allowed", 400);
  }
}

module.exports = { assertPublicHost, isPrivateAddress };
