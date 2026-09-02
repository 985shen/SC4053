const DEFAULT_BLOCK_RANGE = 10_000n;

interface ScanEventLogsOptions<T> {
  latestBlock: bigint;
  totalEvents: bigint;
  getLogs: (range: { fromBlock: bigint; toBlock: bigint }) => Promise<T[]>;
  blockRange?: bigint;
}

/**
 * Reads event logs backwards in provider-friendly ranges and stops as soon as
 * the contract's event counter says the complete history has been found.
 */
export async function scanEventLogsInChunks<T>({
  latestBlock,
  totalEvents,
  getLogs,
  blockRange = DEFAULT_BLOCK_RANGE,
}: ScanEventLogsOptions<T>): Promise<T[]> {
  if (totalEvents === 0n) return [];
  if (blockRange <= 0n) throw new Error("Block range must be positive");

  const logs: T[] = [];
  let toBlock = latestBlock;

  while (true) {
    const fromBlock =
      toBlock >= blockRange - 1n ? toBlock - blockRange + 1n : 0n;
    const chunk = await getLogs({ fromBlock, toBlock });
    logs.unshift(...chunk);

    if (BigInt(logs.length) >= totalEvents || fromBlock === 0n) return logs;
    toBlock = fromBlock - 1n;
  }
}
