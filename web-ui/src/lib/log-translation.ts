import type { Locale } from "./locale";

interface LogTranslation {
  pattern: RegExp;
  hans: string;
  hant: string;
}

const LOG_TRANSLATIONS: LogTranslation[] = [
  {
    pattern: /^Async HTTP fetch failed \(exit code (-?\d+)\): (.*)$/,
    hans: "异步 HTTP 获取失败（退出码 $1）：$2",
    hant: "非同步 HTTP 取得失敗（結束碼 $1）：$2",
  },
  {
    pattern:
      /^EPG fetch failed \(error count: (\d+)\), will retry in (\d+) seconds \(retry (\d+)\/(\d+)\)$/,
    hans: "EPG 获取失败（错误次数：$1），将在 $2 秒后重试（第 $3/$4 次重试）",
    hant: "EPG 取得失敗（錯誤次數：$1），將在 $2 秒後重試（第 $3/$4 次重試）",
  },
  {
    pattern:
      /^EPG fetch failed \(error count: (\d+)\), max retries \((\d+)\) exceeded, will wait for next update interval$/,
    hans: "EPG 获取失败（错误次数：$1），已超过最大重试次数（$2），将等待下一个更新周期",
    hant: "EPG 取得失敗（錯誤次數：$1），已超過最大重試次數（$2），將等待下一個更新週期",
  },
  {
    pattern: /^Async external M3U fetch failed: (.*), will retry in (\d+) seconds \(retry (\d+)\/(\d+)\)$/,
    hans: "异步获取外部 M3U 失败：$1，将在 $2 秒后重试（第 $3/$4 次重试）",
    hant: "非同步取得外部 M3U 失敗：$1，將在 $2 秒後重試（第 $3/$4 次重試）",
  },
  {
    pattern: /^Async external M3U fetch failed: (.*), max retries \((\d+)\) exceeded, will wait for next update interval$/,
    hans: "异步获取外部 M3U 失败：$1，已超过最大重试次数（$2），将等待下一个更新周期",
    hant: "非同步取得外部 M3U 失敗：$1，已超過最大重試次數（$2），將等待下一個更新週期",
  },
  {
    pattern: /^Multicast: No data received for (\d+) seconds, closing subscribers$/,
    hans: "组播：$1 秒内未收到数据，正在关闭订阅者",
    hant: "群播：$1 秒內未收到資料，正在關閉訂閱者",
  },
  {
    pattern: /^Multicast: Failed to rejoin group, will retry next interval$/,
    hans: "组播：重新加入组播组失败，将在下个周期重试",
    hant: "群播：重新加入群播群組失敗，將在下個週期重試",
  },
  {
    pattern: /^Multicast: Failed to join group$/,
    hans: "组播：加入组播组失败",
    hant: "群播：加入群播群組失敗",
  },
  {
    pattern: /^FCC: Failed to join multicast \((.*)\), closing stream$/,
    hans: "FCC：加入组播失败（$1），正在关闭流",
    hant: "FCC：加入群播失敗（$1），正在關閉串流",
  },
  {
    pattern: /^HTTP Proxy: M3U rewrite failed$/,
    hans: "HTTP 代理：M3U 重写失败",
    hant: "HTTP 代理：M3U 重寫失敗",
  },
  {
    pattern: /^No HTTP fetch tool found\. Please install curl, uclient-fetch or wget\.$/,
    hans: "未找到 HTTP 获取工具，请安装 curl、uclient-fetch 或 wget。",
    hant: "找不到 HTTP 取得工具，請安裝 curl、uclient-fetch 或 wget。",
  },
  {
    pattern: /^Fetch command too long for URL: (.*)$/,
    hans: "获取命令过长，URL：$1",
    hant: "取得命令過長，URL：$1",
  },
  {
    pattern: /^Failed to start fetch process: (.*)$/,
    hans: "启动获取进程失败：$1",
    hant: "啟動取得程序失敗：$1",
  },
  {
    pattern: /^Async HTTP fetch output too large$/,
    hans: "异步 HTTP 获取的输出过大",
    hant: "非同步 HTTP 取得的輸出過大",
  },
  {
    pattern: /^Invalid or too large downloaded file \(size: (\d+)\)$/,
    hans: "下载的文件无效或过大（大小：$1）",
    hant: "下載的檔案無效或過大（大小：$1）",
  },
  {
    pattern: /^Starting async EPG fetch from: (.*)$/,
    hans: "开始异步获取 EPG：$1",
    hant: "開始非同步取得 EPG：$1",
  },
  {
    pattern: /^EPG URL set to: (.*)$/,
    hans: "EPG 地址已设置为：$1",
    hant: "EPG 位址已設定為：$1",
  },
  {
    pattern: /^External M3U reloaded successfully \(async\)$/,
    hans: "外部 M3U 已重新加载（异步）",
    hant: "外部 M3U 已重新載入（非同步）",
  },
  {
    pattern: /^Multicast: interface (.*) does not exist$/,
    hans: "组播：网络接口 $1 不存在",
    hant: "群播：網路介面 $1 不存在",
  },
  {
    pattern: /^Multicast: invalid service address$/,
    hans: "组播：服务地址无效",
    hant: "群播：服務位址無效",
  },
  {
    pattern: /^Multicast: address family is not supported$/,
    hans: "组播：不支持该地址族",
    hant: "群播：不支援該位址族",
  },
];

const LOG_LEVEL_NAMES: Record<string, { hans: string; hant: string }> = {
  FATAL: { hans: "致命", hant: "致命" },
  ERROR: { hans: "错误", hant: "錯誤" },
  WARN: { hans: "警告", hant: "警告" },
  WARNING: { hans: "警告", hant: "警告" },
  INFO: { hans: "信息", hant: "資訊" },
  DEBUG: { hans: "调试", hant: "偵錯" },
};

export function translateLogLevel(locale: Locale, levelName: string): string {
  if (locale === "en") {
    return levelName;
  }
  const translated = LOG_LEVEL_NAMES[levelName.toUpperCase()];
  if (!translated) {
    return levelName;
  }
  return locale === "zh-Hans" ? translated.hans : translated.hant;
}

/**
 * Translate built-in daemon log messages for display only.
 *
 * The daemon keeps logging its original English text (and the raw message is
 * still available through the API), which keeps support searches useful.
 * Unknown messages fall back to the original text without partial translation.
 */
export function translateLogMessage(locale: Locale, message: string): string {
  if (locale === "en" || !message) {
    return message;
  }

  const workerPrefix = /^\[Worker (\d+)\] ([\s\S]*)$/.exec(message);
  const prefix = workerPrefix
    ? locale === "zh-Hans"
      ? `[工作进程 ${workerPrefix[1]}] `
      : `[工作程序 ${workerPrefix[1]}] `
    : "";
  const body = workerPrefix ? workerPrefix[2] : message;

  for (const translation of LOG_TRANSLATIONS) {
    if (translation.pattern.test(body)) {
      return prefix + body.replace(translation.pattern, locale === "zh-Hans" ? translation.hans : translation.hant);
    }
  }
  return message;
}
