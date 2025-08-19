
import { describe, it, expect, beforeEach } from "vitest";

interface Metadata {
  location: string;
  boundaries: string;
  description: string;
}

interface MockContract {
  admin: string;
  paused: boolean;
  lastTokenId: bigint;
  tokenOwners: Map<bigint, string>;
  tokenMetadata: Map<bigint, Metadata>;
  propertyHashes: Map<string, bigint>; // Using string for buff hash simulation
  ownershipHistory: Map<bigint, string[]>;
  MAX_HISTORY_LENGTH: number;

  isAdmin(caller: string): boolean;
  setPaused(caller: string, pause: boolean): { value: boolean } | { error: number };
  mint(caller: string, recipient: string, metadata: Metadata): { value: bigint } | { error: number };
  updateMetadata(caller: string, tokenId: bigint, newMetadata: Metadata): { value: boolean } | { error: number };
  transfer(caller: string, tokenId: bigint, sender: string, recipient: string): { value: boolean } | { error: number };
  burn(caller: string, tokenId: bigint): { value: boolean } | { error: number };
  getLastTokenId(): { value: bigint };
  getOwner(tokenId: bigint): { value: string | undefined };
  getMetadata(tokenId: bigint): { value: Metadata | undefined };
  getHistory(tokenId: bigint): { value: string[] | undefined };
}

const mockContract: MockContract = {
  admin: "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM",
  paused: false,
  lastTokenId: 0n,
  tokenOwners: new Map<bigint, string>(),
  tokenMetadata: new Map<bigint, Metadata>(),
  propertyHashes: new Map<string, bigint>(),
  ownershipHistory: new Map<bigint, string[]>(),
  MAX_HISTORY_LENGTH: 10,

  isAdmin(caller: string) {
    return caller === this.admin;
  },

  setPaused(caller: string, pause: boolean) {
    if (!this.isAdmin(caller)) return { error: 100 };
    this.paused = pause;
    return { value: pause };
  },

  mint(caller: string, recipient: string, metadata: Metadata) {
    if (!this.isAdmin(caller)) return { error: 100 };
    if (this.paused) return { error: 104 };
    // Simulate hash
    const propertyHash = `${metadata.location}-${metadata.boundaries}`;
    if (this.propertyHashes.has(propertyHash)) return { error: 103 };
    const newTokenId = this.lastTokenId + 1n;
    this.tokenOwners.set(newTokenId, recipient);
    this.tokenMetadata.set(newTokenId, metadata);
    this.propertyHashes.set(propertyHash, newTokenId);
    this.ownershipHistory.set(newTokenId, [recipient]);
    this.lastTokenId = newTokenId;
    return { value: newTokenId };
  },

  updateMetadata(caller: string, tokenId: bigint, newMetadata: Metadata) {
    if (this.paused) return { error: 104 };
    const owner = this.tokenOwners.get(tokenId);
    if (!owner) return { error: 107 };
    if (caller !== owner && !this.isAdmin(caller)) return { error: 102 };
    // Simulate hash
    const oldMetadata = this.tokenMetadata.get(tokenId)!;
    const oldHash = `${oldMetadata.location}-${oldMetadata.boundaries}`;
    const newHash = `${newMetadata.location}-${newMetadata.boundaries}`;
    if (oldHash !== newHash) {
      if (this.propertyHashes.has(newHash)) return { error: 103 };
      this.propertyHashes.delete(oldHash);
      this.propertyHashes.set(newHash, tokenId);
    }
    this.tokenMetadata.set(tokenId, newMetadata);
    return { value: true };
  },

  transfer(caller: string, tokenId: bigint, sender: string, recipient: string) {
    if (this.paused) return { error: 104 };
    if (caller !== sender) return { error: 100 };
    const owner = this.tokenOwners.get(tokenId);
    if (!owner || owner !== sender) return { error: 102 };
    this.tokenOwners.set(tokenId, recipient);
    const history = this.ownershipHistory.get(tokenId) || [];
    if (history.length >= this.MAX_HISTORY_LENGTH) return { error: 109 };
    history.push(recipient);
    this.ownershipHistory.set(tokenId, history);
    return { value: true };
  },

  burn(caller: string, tokenId: bigint) {
    if (this.paused) return { error: 104 };
    const owner = this.tokenOwners.get(tokenId);
    if (!owner) return { error: 107 };
    if (caller !== owner && !this.isAdmin(caller)) return { error: 102 };
    const metadata = this.tokenMetadata.get(tokenId)!;
    const propertyHash = `${metadata.location}-${metadata.boundaries}`;
    this.tokenOwners.delete(tokenId);
    this.tokenMetadata.delete(tokenId);
    this.propertyHashes.delete(propertyHash);
    this.ownershipHistory.delete(tokenId);
    return { value: true };
  },

  getLastTokenId() {
    return { value: this.lastTokenId };
  },

  getOwner(tokenId: bigint) {
    return { value: this.tokenOwners.get(tokenId) };
  },

  getMetadata(tokenId: bigint) {
    return { value: this.tokenMetadata.get(tokenId) };
  },

  getHistory(tokenId: bigint) {
    return { value: this.ownershipHistory.get(tokenId) };
  },
};

describe("LandTrust Land Title NFT Contract", () => {
  beforeEach(() => {
    mockContract.admin = "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM";
    mockContract.paused = false;
    mockContract.lastTokenId = 0n;
    mockContract.tokenOwners = new Map();
    mockContract.tokenMetadata = new Map();
    mockContract.propertyHashes = new Map();
    mockContract.ownershipHistory = new Map();
  });

  it("should mint a new NFT when called by admin", () => {
    const metadata: Metadata = { location: "123 Main St", boundaries: "North: River, South: Road", description: "Residential plot" };
    const result = mockContract.mint(mockContract.admin, "ST2CY5V39NHDP5P0RZFD68NW2DFRXFQRE9D5DTFPR", metadata);
    expect(result).toEqual({ value: 1n });
    expect(mockContract.getOwner(1n).value).toBe("ST2CY5V39NHDP5P0RZFD68NW2DFRXFQRE9D5DTFPR");
    expect(mockContract.getMetadata(1n).value).toEqual(metadata);
    expect(mockContract.getHistory(1n).value).toEqual(["ST2CY5V39NHDP5P0RZFD68NW2DFRXFQRE9D5DTFPR"]);
  });

  it("should prevent duplicate property minting", () => {
    const metadata: Metadata = { location: "123 Main St", boundaries: "North: River, South: Road", description: "Residential plot" };
    mockContract.mint(mockContract.admin, "ST2CY5V39NHDP5P0RZFD68NW2DFRXFQRE9D5DTFPR", metadata);
    const result = mockContract.mint(mockContract.admin, "ST3NBRSFKX28FQ2ZJ1MAKX58HKHSDGNV5N7R21XCP", metadata);
    expect(result).toEqual({ error: 103 });
  });

  it("should update metadata by owner", () => {
    const metadata: Metadata = { location: "123 Main St", boundaries: "North: River, South: Road", description: "Residential plot" };
    mockContract.mint(mockContract.admin, "ST2CY5V39NHDP5P0RZFD68NW2DFRXFQRE9D5DTFPR", metadata);
    const newMetadata: Metadata = { location: "123 Main St", boundaries: "North: River, South: Road, East: Park", description: "Updated residential plot" };
    const result = mockContract.updateMetadata("ST2CY5V39NHDP5P0RZFD68NW2DFRXFQRE9D5DTFPR", 1n, newMetadata);
    expect(result).toEqual({ value: true });
    expect(mockContract.getMetadata(1n).value).toEqual(newMetadata);
  });

  it("should transfer NFT and update history", () => {
    const metadata: Metadata = { location: "123 Main St", boundaries: "North: River, South: Road", description: "Residential plot" };
    mockContract.mint(mockContract.admin, "ST2CY5V39NHDP5P0RZFD68NW2DFRXFQRE9D5DTFPR", metadata);
    const result = mockContract.transfer("ST2CY5V39NHDP5P0RZFD68NW2DFRXFQRE9D5DTFPR", 1n, "ST2CY5V39NHDP5P0RZFD68NW2DFRXFQRE9D5DTFPR", "ST3NBRSFKX28FQ2ZJ1MAKX58HKHSDGNV5N7R21XCP");
    expect(result).toEqual({ value: true });
    expect(mockContract.getOwner(1n).value).toBe("ST3NBRSFKX28FQ2ZJ1MAKX58HKHSDGNV5N7R21XCP");
    expect(mockContract.getHistory(1n).value).toEqual(["ST2CY5V39NHDP5P0RZFD68NW2DFRXFQRE9D5DTFPR", "ST3NBRSFKX28FQ2ZJ1MAKX58HKHSDGNV5N7R21XCP"]);
  });

  it("should burn NFT by owner", () => {
    const metadata: Metadata = { location: "123 Main St", boundaries: "North: River, South: Road", description: "Residential plot" };
    mockContract.mint(mockContract.admin, "ST2CY5V39NHDP5P0RZFD68NW2DFRXFQRE9D5DTFPR", metadata);
    const result = mockContract.burn("ST2CY5V39NHDP5P0RZFD68NW2DFRXFQRE9D5DTFPR", 1n);
    expect(result).toEqual({ value: true });
    expect(mockContract.getOwner(1n).value).toBeUndefined();
    expect(mockContract.getMetadata(1n).value).toBeUndefined();
    expect(mockContract.getHistory(1n).value).toBeUndefined();
  });

  it("should not allow actions when paused", () => {
    mockContract.setPaused(mockContract.admin, true);
    const metadata: Metadata = { location: "123 Main St", boundaries: "North: River, South: Road", description: "Residential plot" };
    const result = mockContract.mint(mockContract.admin, "ST2CY5V39NHDP5P0RZFD68NW2DFRXFQRE9D5DTFPR", metadata);
    expect(result).toEqual({ error: 104 });
  });
});
