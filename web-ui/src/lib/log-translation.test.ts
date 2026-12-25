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
    expect(translateLogLevel("zh-Hans", "FATAL")).toBe("致命");
    expect(translateLogLevel("zh-Hans", "ERROR")).toBe("错误");
    expect(translateLogLevel("zh-Hans", "WARN")).toBe("警告");
    expect(translateLogLevel("zh-Hans", "INFO")).toBe("信息");
    expect(translateLogLevel("zh-Hans", "DEBUG")).toBe("调试");
    expect(translateLogLevel("zh-Hant", "WARN")).toBe("警告");
    expect(translateLogLevel("en", "INFO")).toBe("INFO");
  });

  it("translates supervisor and worker lifecycle messages", () => {
    expect(translateLogMessage("zh-Hans", "[Supervisor] Starting rtp2httpd with 1 worker(s)")).toBe(
      "[主进程] 正在启动 rtp2httpd，工作进程数：1",
    );
    expect(translateLogMessage("zh-Hans", "[Supervisor] Spawned worker 0 with pid 4087")).toBe(
      "[主进程] 已启动工作进程 0，PID：4087",
    );
    expect(translateLogMessage("zh-Hans", "[Worker 0] Worker 0 started (pid=4087)")).toBe(
      "[工作进程 0] 工作进程 0 已启动（PID=4087）",
    );
    expect(translateLogMessage("zh-Hans", "[Worker 0] Listening on 0.0.0.0 port 5140")).toBe(
      "[工作进程 0] 正在监听 0.0.0.0，端口 5140",
    );
    expect(translateLogMessage("zh-Hans", "[Worker 0] Server initialization complete, ready to accept connections")).toBe(
      "[工作进程 0] 服务初始化完成，已准备好接受连接",
    );
  });

  it("translates client requests and embedded file initialization", () => {
    expect(
      translateLogMessage(
        "zh-Hans",
        "[Worker 0] New client 192.168.2.15:12116 requested URL: /status/api/instances (method: GET)",
      ),
    ).toBe("[工作进程 0] 新客户端 192.168.2.15:12116 请求 URL：/status/api/instances（方法：GET）");
    expect(translateLogMessage("zh-Hans", "[Worker 0] Initialized embedded files hashmap with 9 files")).toBe(
      "[工作进程 0] 已初始化嵌入式文件哈希表，共 9 个文件",
    );
  });

  it("translates control and data pool debug messages", () => {
    expect(
      translateLogMessage(
        "zh-Hans",
        "[Worker 0] Control pool: Low watermark reached (free: 4, watermark: 4), expanding proactively",
      ),
    ).toBe("[工作进程 0] 控制池：空闲缓冲区达到低水位（空闲：4，水位：4），正在主动扩容");
    expect(
      translateLogMessage(
        "zh-Hans",
        "[Worker 0] Control pool: Expanding by 16 buffers (current: 16, free: 4, max: 4096)",
      ),
    ).toBe("[工作进程 0] 控制池：正在扩容 16 个缓冲区（当前：16，空闲：4，最大：4096）");
    expect(
      translateLogMessage("zh-Hans", "[Worker 0] Control pool: Expansion successful (total: 32 buffers, free: 20)"),
    ).toBe("[工作进程 0] 控制池：扩容成功（总计：32 个缓冲区，空闲：20）");
    expect(
      translateLogMessage(
        "zh-Hans",
        "[Worker 0] Control pool: Freeing idle segment with 16 buffers (age: 0.0s, total: 80 -> 64)",
      ),
    ).toBe("[工作进程 0] 控制池：正在释放包含 16 个缓冲区的空闲段（已空闲 0.0 秒，总计：80 -> 64）");
    expect(
      translateLogMessage(
        "zh-Hans",
        "[Worker 0] Control pool: Shrink completed - freed 3 segments (total: 32 buffers, free: 32)",
      ),
    ).toBe("[工作进程 0] 控制池：缩容完成——释放了 3 个段（总计：32 个缓冲区，空闲：32）");
  });

  it("translates warning and fatal log content", () => {
    expect(translateLogMessage("zh-Hans", "No config file found")).toBe("未找到配置文件");
    expect(translateLogMessage("zh-Hans", "[Worker 0] r2h-token mismatch (source: cookie)")).toBe(
      "[工作进程 0] r2h-token 不匹配（来源：cookie）",
    );
    expect(translateLogMessage("zh-Hans", "[Supervisor] Worker 0 (pid 4087) exited with status 1")).toBe(
      "[主进程] 工作进程 0（PID 4087）已退出，退出状态：1",
    );
    expect(translateLogMessage("zh-Hans", "[Worker 0] poller_create failed: Out of memory")).toBe(
      "[工作进程 0] 创建轮询器失败：Out of memory",
    );
  });
});
