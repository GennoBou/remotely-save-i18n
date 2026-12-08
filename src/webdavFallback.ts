// 読み取り専用プローブのみタイムアウトを許容し、同期本体の操作を別 URL で再試行しない
export async function chooseWebdavAddress(
  primary: string,
  fallback: string | undefined,
  probe: (address: string) => Promise<boolean>,
  timeoutMs = 7500
): Promise<string> {
  if (!fallback?.trim()) return primary;
  const alternative = new URL(fallback.trim());
  if (
    !["http:", "https:"].includes(alternative.protocol) ||
    alternative.username ||
    alternative.password ||
    alternative.search ||
    alternative.hash
  ) {
    throw Error("Invalid WebDAV fallback server address");
  }
  if (primary.replace(/\/+$/, "") === alternative.href.replace(/\/+$/, ""))
    return primary;

  for (const address of [primary, alternative.href]) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const available = await Promise.race([
        probe(address),
        new Promise<boolean>((resolve) => {
          timer = setTimeout(() => resolve(false), timeoutMs);
        }),
      ]);
      if (available) return address;
    } catch {
      // 通信経路・認証・ディレクトリ参照の失敗は接続先固有の事象である可能性がある
    } finally {
      clearTimeout(timer);
    }
  }
  throw Error(
    "Neither WebDAV address could access the existing remote vault folder"
  );
}
