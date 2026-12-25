import { describe, expect, it } from "vitest";
import { translateLogLevel, translateLogMessage } from "./log-translation";

describe("log translation", () => {
  it("translates worker HTTP and EPG fetch errors while keeping values intact", () => {
    expect(
      translateLogMessage(
        "zh-Hans",
        "[Worker 0] Async HTTP fetch failed (exit code 7): http://192.168.6.1:3000/output/epg.xml.gz",
      ),
    ).toBe("[工作进程 0] 异步 HTTP 获取失败（退出码 7）：http://192.168.6.1:3000/output/epg.xml.gz");
    expect(
      translateLogMessage(
        "zh-Hans",
        "[Worker 0] EPG fetch failed (error count: 1), will retry in 2 seconds (retry 1/8)",
      ),
    ).toBe("[工作进程 0] EPG 获取失败（错误次数：1），将在 2 秒后重试（第 1/8 次重试）");
  });

  it("translates multicast timeout errors", () => {
    expect(
      translateLogMessage("zh-Hans", "[Worker 0] Multicast: No data received for 1 seconds, closing subscribers"),
    ).toBe("[工作进程 0] 组播：1 秒内未收到数据，正在关闭订阅者");
  });

  it("keeps unknown messages and English locale unchanged", () => {
    const message = "[Worker 1] Some future diagnostic message";
    expect(translateLogMessage("zh-Hans", message)).toBe(message);
    expect(
      translateLogMessage("en", "[Worker 0] Multicast: No data received for 1 seconds, closing subscribers"),
    ).toBe("[Worker 0] Multicast: No data received for 1 seconds, closing subscribers");
  });

  it("translates log level labels", () => {
    expect(translateLogLevel("zh-Hans", "ERROR")).toBe("错误");
    expect(translateLogLevel("zh-Hant", "WARN")).toBe("警告");
    expect(translateLogLevel("en", "INFO")).toBe("INFO");
  });
});
