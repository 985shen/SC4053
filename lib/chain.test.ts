import { afterEach, describe, expect, it, vi } from "vitest";

describe("application chain configuration", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("uses Sepolia by default", async () => {
    vi.stubEnv("NEXT_PUBLIC_LOCAL_RPC_URL", "");
    const chain = await import("./chain");

    expect(chain.isLocalChain).toBe(false);
    expect(chain.appChain.id).toBe(11_155_111);
    expect(chain.appChainLabel).toBe("Sepolia");
    expect(chain.transactionExplorerUrl("0x1234")).toBe(
      "https://sepolia.etherscan.io/tx/0x1234",
    );
  });

  it("uses chain 31337 and suppresses Sepolia links for localhost", async () => {
    vi.stubEnv("NEXT_PUBLIC_LOCAL_RPC_URL", "http://127.0.0.1:8545");
    const chain = await import("./chain");

    expect(chain.isLocalChain).toBe(true);
    expect(chain.appChain.id).toBe(31_337);
    expect(chain.appChainLabel).toBe("Local Anvil");
    expect(chain.appChain.rpcUrls.default.http).toEqual([
      "http://127.0.0.1:8545",
    ]);
    expect(chain.transactionExplorerUrl("0x1234")).toBeUndefined();
  });
});
