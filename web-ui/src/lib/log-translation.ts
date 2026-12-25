import type { Locale } from "./locale";

type LogTranslationTemplate = string | ((match: RegExpExecArray, locale: Locale) => string);

interface LogTranslation {
  pattern: RegExp;
  hans: LogTranslationTemplate;
  hant: LogTranslationTemplate;
}

function translatePoolName(locale: Locale, name: string): string {
  const names =
    locale === "zh-Hans"
      ? { "Control pool": "控制池", "Buffer pool": "缓冲池", "Multicast batch pool": "组播批次池" }
      : { "Control pool": "控制池", "Buffer pool": "緩衝池", "Multicast batch pool": "群播批次池" };
  return names[name as keyof typeof names] ?? name;
}

function poolTemplate(hans: string, hant: string): (match: RegExpExecArray, locale: Locale) => string {
  return (match, locale) => {
    const template = locale === "zh-Hans" ? hans : hant;
    return template.replace(/\$(\d)/g, (_all, index) => {
      const group = Number(index);
      return group === 1 ? translatePoolName(locale, match[1]) : (match[group] ?? "");
    });
  };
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
  {
    pattern: /^Starting rtp2httpd with (\d+) worker\(s\)$/,
    hans: "正在启动 rtp2httpd，工作进程数：$1",
    hant: "正在啟動 rtp2httpd，工作程序數：$1",
  },
  {
    pattern: /^Spawned worker (\d+) with pid (\d+)$/,
    hans: "已启动工作进程 $1，PID：$2",
    hant: "已啟動工作程序 $1，PID：$2",
  },
  {
    pattern: /^Entering monitoring loop$/,
    hans: "已进入监控循环",
    hant: "已進入監控迴圈",
  },
  {
    pattern: /^Worker (\d+) started \(pid=(\d+)\)$/,
    hans: "工作进程 $1 已启动（PID=$2）",
    hant: "工作程序 $1 已啟動（PID=$2）",
  },
  {
    pattern: /^Listening on (.*) port (.*)$/,
    hans: "正在监听 $1，端口 $2",
    hant: "正在監聽 $1，連接埠 $2",
  },
  {
    pattern: /^Server initialization complete, ready to accept connections$/,
    hans: "服务初始化完成，已准备好接受连接",
    hant: "服務初始化完成，已準備好接受連線",
  },
  {
    pattern: /^New client (.*) requested URL: (.*) \(method: (.*)\)$/,
    hans: "新客户端 $1 请求 URL：$2（方法：$3）",
    hant: "新用戶端 $1 請求 URL：$2（方法：$3）",
  },
  {
    pattern: /^Initialized embedded files hashmap with (\d+) files$/,
    hans: "已初始化嵌入式文件哈希表，共 $1 个文件",
    hant: "已初始化嵌入式檔案雜湊表，共 $1 個檔案",
  },
  {
    pattern: /^(.+): Low watermark reached \(free: (\d+), watermark: (\d+)\), expanding proactively$/,
    hans: poolTemplate(
      "$1：空闲缓冲区达到低水位（空闲：$2，水位：$3），正在主动扩容",
      "$1：空閒緩衝區達到低水位（空閒：$2，水位：$3），正在主動擴容",
    ),
    hant: poolTemplate(
      "$1：空闲缓冲区达到低水位（空闲：$2，水位：$3），正在主动扩容",
      "$1：空閒緩衝區達到低水位（空閒：$2，水位：$3），正在主動擴容",
    ),
  },
  {
    pattern: /^(.+): Expanding by (\d+) buffers \(current: (\d+), free: (\d+), max: (\d+)\)$/,
    hans: poolTemplate(
      "$1：正在扩容 $2 个缓冲区（当前：$3，空闲：$4，最大：$5）",
      "$1：正在擴容 $2 個緩衝區（目前：$3，空閒：$4，最大：$5）",
    ),
    hant: poolTemplate(
      "$1：正在扩容 $2 个缓冲区（当前：$3，空闲：$4，最大：$5）",
      "$1：正在擴容 $2 個緩衝區（目前：$3，空閒：$4，最大：$5）",
    ),
  },
  {
    pattern: /^(.+): Expansion successful \(total: (\d+) buffers, free: (\d+)\)$/,
    hans: poolTemplate(
      "$1：扩容成功（总计：$2 个缓冲区，空闲：$3）",
      "$1：擴容成功（總計：$2 個緩衝區，空閒：$3）",
    ),
    hant: poolTemplate(
      "$1：扩容成功（总计：$2 个缓冲区，空闲：$3）",
      "$1：擴容成功（總計：$2 個緩衝區，空閒：$3）",
    ),
  },
  {
    pattern: /^(.+): Cannot expand beyond maximum size \((\d+) buffers\)$/,
    hans: poolTemplate("$1：已达到最大容量，无法继续扩容（$2 个缓冲区）", "$1：已達到最大容量，無法繼續擴容（$2 個緩衝區）"),
    hant: poolTemplate("$1：已达到最大容量，无法继续扩容（$2 个缓冲区）", "$1：已達到最大容量，無法繼續擴容（$2 個緩衝區）"),
  },
  {
    pattern: /^(.+): Exhausted and cannot expand \(total: (\d+), max: (\d+)\)$/,
    hans: poolTemplate("$1：缓冲区已耗尽且无法扩容（总计：$2，最大：$3）", "$1：緩衝區已耗盡且無法擴容（總計：$2，最大：$3）"),
    hant: poolTemplate("$1：缓冲区已耗尽且无法扩容（总计：$2，最大：$3）", "$1：緩衝區已耗盡且無法擴容（總計：$2，最大：$3）"),
  },
  {
    pattern: /^(.+): Expansion succeeded but free_list is still empty$/,
    hans: poolTemplate("$1：扩容成功但空闲列表仍为空", "$1：擴容成功但空閒列表仍為空"),
    hant: poolTemplate("$1：扩容成功但空闲列表仍为空", "$1：擴容成功但空閒列表仍為空"),
  },
  {
    pattern: /^(.+): Proactive expansion failed, continuing with current buffers$/,
    hans: poolTemplate("$1：主动扩容失败，继续使用当前缓冲区", "$1：主動擴容失敗，繼續使用目前緩衝區"),
    hant: poolTemplate("$1：主动扩容失败，继续使用当前缓冲区", "$1：主動擴容失敗，繼續使用目前緩衝區"),
  },
  {
    pattern: /^(.+): Failed to allocate new segment$/,
    hans: poolTemplate("$1：分配新段失败", "$1：配置新區段失敗"),
    hant: poolTemplate("$1：分配新段失败", "$1：配置新區段失敗"),
  },
  {
    pattern: /^(.+): Shrink inconsistency - expected (\d+) free buffers, found (\d+)$/,
    hans: poolTemplate("$1：缩容状态不一致——预期 $2 个空闲缓冲区，实际找到 $3 个", "$1：縮容狀態不一致——預期 $2 個空閒緩衝區，實際找到 $3 個"),
    hant: poolTemplate("$1：缩容状态不一致——预期 $2 个空闲缓冲区，实际找到 $3 个", "$1：縮容狀態不一致——預期 $2 個空閒緩衝區，實際找到 $3 個"),
  },
  {
    pattern: /^(.+): Freeing idle segment with (\d+) buffers \(age: ([0-9.]+)s, total: (\d+) -> (\d+)\)$/,
    hans: poolTemplate(
      "$1：正在释放包含 $2 个缓冲区的空闲段（已空闲 $3 秒，总计：$4 -> $5）",
      "$1：正在釋放包含 $2 個緩衝區的空閒區段（已空閒 $3 秒，總計：$4 -> $5）",
    ),
    hant: poolTemplate(
      "$1：正在释放包含 $2 个缓冲区的空闲段（已空闲 $3 秒，总计：$4 -> $5）",
      "$1：正在釋放包含 $2 個緩衝區的空閒區段（已空閒 $3 秒，總計：$4 -> $5）",
    ),
  },
  {
    pattern: /^(.+): Shrink completed - freed (\d+) segments \(total: (\d+) buffers, free: (\d+)\)$/,
    hans: poolTemplate(
      "$1：缩容完成——释放了 $2 个段（总计：$3 个缓冲区，空闲：$4）",
      "$1：縮容完成——釋放了 $2 個區段（總計：$3 個緩衝區，空閒：$4）",
    ),
    hant: poolTemplate(
      "$1：缩容完成——释放了 $2 个段（总计：$3 个缓冲区，空闲：$4）",
      "$1：縮容完成——釋放了 $2 個區段（總計：$3 個緩衝區，空閒：$4）",
    ),
  },
];

const warningOrFatal = (pattern: RegExp, hans: string, hant = hans): LogTranslation => ({ pattern, hans, hant });

// Complete display translations for daemon WARN and FATAL messages. Unknown
// ERROR/INFO/DEBUG messages and future log additions still fall back to English.
LOG_TRANSLATIONS.push(
  warningOrFatal(/^Config file value "(.*)" ignored \(already set on command line\)$/, "配置文件中的值“$1”被忽略（已通过命令行设置）"),
  warningOrFatal(/^Config file section "\[bind\]" ignored \(already set on command line\)$/, "配置文件中的 [bind] 段被忽略（已通过命令行设置）"),
  warningOrFatal(/^Unknown option! (-?\d+) ?$/, "未知选项！$1"),
  warningOrFatal(/^No config file found$/, "未找到配置文件"),
  warningOrFatal(/^r2h-token mismatch \(source: (.*)\)$/, "r2h-token 不匹配（来源：$1）"),
  warningOrFatal(/^r2h-token invalid URL encoding \(source: cookie\)$/, "r2h-token URL 编码无效（来源：Cookie）"),
  warningOrFatal(/^Client request rejected: r2h-token not found$/, "客户端请求被拒绝：未找到 r2h-token"),
  warningOrFatal(/^connection_queue_output: Buffer pool exhausted, cannot queue (\d+) bytes$/, "输出队列：缓冲池已耗尽，无法排队 $1 字节"),
  warningOrFatal(/^connection_queue_output: Send queue full, cannot queue (\d+) bytes$/, "输出队列：发送队列已满，无法排队 $1 字节"),
  warningOrFatal(/^Client request rejected: missing Host header \(expected: (.*)\)$/, "客户端请求被拒绝：缺少 Host 请求头（预期：$1）"),
  warningOrFatal(/^Client request rejected: Host header mismatch \(got: (.*), expected: (.*)\)$/, "客户端请求被拒绝：Host 请求头不匹配（实际：$1，预期：$2）"),
  warningOrFatal(/^Failed to URL decode service path$/, "服务路径 URL 解码失败"),
  warningOrFatal(/^Failed to get current file offset for ETag calculation$/, "获取当前文件偏移量以计算 ETag 失败"),
  warningOrFatal(/^Failed to seek to beginning for ETag calculation$/, "定位到文件开头以计算 ETag 失败"),
  warningOrFatal(/^Failed to read EPG data for ETag calculation$/, "读取 EPG 数据以计算 ETag 失败"),
  warningOrFatal(/^FCC: Failed to set (.*) SO_RCVBUF to (\d+): (.*)$/, "FCC：设置 $1 的 SO_RCVBUF 为 $2 失败：$3"),
  warningOrFatal(/^FCC: Server response timeout \((\d+) ms\) from (.*):(\d+), falling back to multicast; check the FCC address and the route\/upstream interface to it$/, "FCC：等待 $2:$3 的服务器响应超时（$1 毫秒），改回组播；请检查 FCC 地址及到该地址的路由/上游接口"),
  warningOrFatal(/^FCC: Server (.*) accepted the request but no unicast arrived within (\d+) ms, falling back to multicast; a firewall\/NAT may be dropping it \(allow inbound UDP to fcc-listen-port-range\)$/, "FCC：服务器 $1 已接受请求，但在 $2 毫秒内未收到单播流，改回组播；防火墙/NAT 可能正在丢弃数据（请允许入站 UDP 到 fcc-listen-port-range）"),
  warningOrFatal(/^FCC: Unicast stream interrupted \(([0-9.]+) seconds\), falling back to multicast$/, "FCC：单播流中断 $1 秒，改回组播"),
  warningOrFatal(/^FCC: Redirect request failed, falling back to multicast$/, "FCC：重定向请求失败，改回组播"),
  warningOrFatal(/^FCC \(Huawei\): response too short for header \((\d+) bytes\)$/, "FCC（华为）：响应过短，无法读取头部（$1 字节）"),
  warningOrFatal(/^FCC \(Huawei\): response too short for result\/type fields \((\d+) bytes\)$/, "FCC（华为）：响应过短，无法读取结果/类型字段（$1 字节）"),
  warningOrFatal(/^FCC \(Huawei\): Server response error \(result=(\d+)\), falling back to multicast$/, "FCC（华为）：服务器响应错误（result=$1），改回组播"),
  warningOrFatal(/^FCC \(Huawei\): response too short for unicast fields \((\d+) bytes\)$/, "FCC（华为）：响应过短，无法读取单播字段（$1 字节）"),
  warningOrFatal(/^FCC \(Huawei\): response too short for redirect fields \((\d+) bytes\)$/, "FCC（华为）：响应过短，无法读取重定向字段（$1 字节）"),
  warningOrFatal(/^FCC \(Huawei\): Too many redirects \((\d+)\), falling back to multicast$/, "FCC（华为）：重定向次数过多（$1），改回组播"),
  warningOrFatal(/^FCC \(Huawei\): Unsupported type=(\d+), falling back to multicast$/, "FCC（华为）：不支持的类型 $1，改回组播"),
  warningOrFatal(/^FCC Telecom: response too short \((\d+) bytes\)$/, "FCC 电信：响应过短（$1 字节）"),
  warningOrFatal(/^FCC Telecom: FMT 3 response too short \((\d+) bytes, need 36\)$/, "FCC 电信：FMT 3 响应过短（$1 字节，需要 36 字节）"),
  warningOrFatal(/^FCC \(Telecom\): Server response error code: (\d+), falling back to multicast$/, "FCC（电信）：服务器响应错误码：$1，改回组播"),
  warningOrFatal(/^FCC \(Telecom\): Server returned our local port (\d+) as media port and did not announce its unicast source port; if unicast never arrives, a firewall\/NAT is likely dropping it\. Allow inbound UDP to the FCC listen port \(see fcc-listen-port-range\)$/, "FCC（电信）：服务器将本地端口 $1 作为媒体端口返回，且未公布其单播源端口；若始终收不到单播流，可能是防火墙/NAT 丢弃了数据。请允许入站 UDP 到 FCC 监听端口（参见 fcc-listen-port-range）"),
  warningOrFatal(/^FCC \(Telecom\): Too many redirects \((\d+)\), falling back to multicast$/, "FCC（电信）：重定向次数过多（$1），改回组播"),
  warningOrFatal(/^FCC \(Telecom\): Unsupported type=(\d+), falling back to multicast$/, "FCC（电信）：不支持的类型 $1，改回组播"),
  warningOrFatal(/^Dropping Cookie header after r2h-token filtering failed$/, "r2h-token 过滤失败，已丢弃 Cookie 请求头"),
  warningOrFatal(/^HTTP Proxy: M3U content too large for rewriting \((-?\d+) bytes\)$/, "HTTP 代理：M3U 内容过大，无法重写（$1 字节）"),
  warningOrFatal(/^Managed instance (\d+) \(pid (\d+)\) exited with status (\d+)$/, "托管实例 $1（PID $2）已退出，退出状态：$3"),
  warningOrFatal(/^Managed instance (\d+) \(pid (\d+)\) killed by signal (\d+)$/, "托管实例 $1（PID $2）被信号 $3 终止"),
  warningOrFatal(/^Failed to get network interfaces, using localhost$/, "获取网络接口失败，使用 localhost"),
  warningOrFatal(/^Dynamic params exceed buffer size, truncating$/, "动态参数超出缓冲区大小，已截断"),
  warningOrFatal(/^Catchup template query exceeds buffer size$/, "回看模板查询超出缓冲区大小"),
  warningOrFatal(/^Appended catchup URL exceeds buffer size$/, "追加回看 URL 后超出缓冲区大小"),
  warningOrFatal(/^Unsupported URL format in M3U: (.*)$/, "M3U 中不支持的 URL 格式：$1"),
  warningOrFatal(/^Failed to extract service name from EXTINF line$/, "从 EXTINF 行提取服务名称失败"),
  warningOrFatal(/^Group title truncated for service: (.*)$/, "服务 $1 的分组标题已截断"),
  warningOrFatal(/^Failed to set IP_HDRINCL: (.*)$/, "设置 IP_HDRINCL 失败：$1"),
  warningOrFatal(/^Failed to set IP_MULTICAST_IF: (.*)$/, "设置 IP_MULTICAST_IF 失败：$1"),
  warningOrFatal(/^(.*): Failed to set SO_RCVBUF to (\d+): (.*)$/, "$1：设置 SO_RCVBUF 为 $2 失败：$3"),
  warningOrFatal(/^Multicast: mcast-rejoin-interval is not supported for IPv6 groups \(no MLD raw-socket rejoin\), skipping periodic rejoin$/, "组播：IPv6 组不支持 mcast-rejoin-interval（没有 MLD 原始套接字重加入），跳过周期性重加入"),
  warningOrFatal(/^Failed to remove PID file (.*): (.*)$/, "删除 PID 文件 $1 失败：$2"),
  warningOrFatal(/^PID file path must not be a symbolic link: (.*)$/, "PID 文件路径不能是符号链接：$1"),
  warningOrFatal(/^Failed to open PID file (.*): (.*)$/, "打开 PID 文件 $1 失败：$2"),
  warningOrFatal(/^Failed to inspect PID file (.*): (.*)$/, "检查 PID 文件 $1 失败：$2"),
  warningOrFatal(/^PID file path is not a regular file: (.*)$/, "PID 文件路径不是普通文件：$1"),
  warningOrFatal(/^PID file is already locked by another process: (.*)$/, "PID 文件已被其他进程锁定：$1"),
  warningOrFatal(/^Failed to lock PID file (.*): (.*)$/, "锁定 PID 文件 $1 失败：$2"),
  warningOrFatal(/^Failed to allocate PID file path$/, "分配 PID 文件路径失败"),
  warningOrFatal(/^Failed to truncate PID file (.*): (.*)$/, "截断 PID 文件 $1 失败：$2"),
  warningOrFatal(/^Failed to format PID file contents for (.*)$/, "格式化 PID 文件内容失败：$1"),
  warningOrFatal(/^Failed to write PID file (.*): (.*)$/, "写入 PID 文件 $1 失败：$2"),
  warningOrFatal(/^Failed to initialize status tracking, exiting$/, "初始化状态跟踪失败，正在退出"),
  warningOrFatal(/^RTSP: Failed to queue OPTIONS keepalive$/, "RTSP：排队发送 OPTIONS 保活请求失败"),
  warningOrFatal(/^RTSP: Failed to set RTP SO_RCVBUF to (\d+): (.*)$/, "RTSP：设置 RTP SO_RCVBUF 为 $1 失败：$2"),
  warningOrFatal(/^RTSP: Failed to set RTCP SO_RCVBUF to (\d+): (.*)$/, "RTSP：设置 RTCP SO_RCVBUF 为 $1 失败：$2"),
  warningOrFatal(/^Send queue: Failed to initialize buffer pool$/, "发送队列：初始化缓冲池失败"),
  warningOrFatal(/^Send queue: Failed to initialize control buffer pool$/, "发送队列：初始化控制缓冲池失败"),
  warningOrFatal(/^Unrecognized r2h-seek-mode value '(.*)', falling back to passthrough$/, "无法识别 r2h-seek-mode 值“$1”，改回透传模式"),
  warningOrFatal(/^Invalid r2h-seek-mode value '(.*)' \(expected 'range\(\.\.\.\)' or 'range'\), falling back to passthrough$/, "r2h-seek-mode 值“$1”无效（应为“range(...)”或“range”），改回透传模式"),
  warningOrFatal(/^Invalid r2h-seek-mode value '(.*)' \(missing '\)'\), falling back to passthrough$/, "r2h-seek-mode 值“$1”无效（缺少“)”），改回透传模式"),
  warningOrFatal(/^Invalid r2h-seek-mode value '(.*)' \(trailing characters after '\)'\), falling back to passthrough$/, "r2h-seek-mode 值“$1”无效（“)”后有多余字符），改回透传模式"),
  warningOrFatal(/^r2h-seek-mode '(.*)' too long, falling back to passthrough$/, "r2h-seek-mode“$1”过长，改回透传模式"),
  warningOrFatal(/^Invalid TZ '(.*)' in r2h-seek-mode, falling back to passthrough$/, "r2h-seek-mode 中的时区“$1”无效，改回透传模式"),
  warningOrFatal(/^Invalid window seconds '(.*)' in r2h-seek-mode \(must be 1-(\d+)\), falling back to passthrough$/, "r2h-seek-mode 中的窗口秒数“$1”无效（必须为 1-$2），改回透传模式"),
  warningOrFatal(/^Value for query param '(.*)' too long \(max (\d+) bytes\), ignoring$/, "查询参数“$1”的值过长（最多 $2 字节），已忽略"),
  warningOrFatal(/^Duplicate query param '(.*)' stripped to avoid upstream leak$/, "已移除重复的查询参数“$1”以避免泄露到上游"),
  warningOrFatal(/^Invalid r2h-seek-offset value: (.*)$/, "r2h-seek-offset 值无效：$1"),
  warningOrFatal(/^Invalid r2h-seek-tz value '(.*)' \(expected UTC, UTC\+N or UTC-N\), ignoring$/, "r2h-seek-tz 值“$1”无效（应为 UTC、UTC+N 或 UTC-N），已忽略"),
  warningOrFatal(/^Multicast address is ambiguous \(multiple results\)$/, "组播地址不明确（匹配到多个结果）"),
  warningOrFatal(/^Source address is ambiguous \(multiple results\)$/, "源地址不明确（匹配到多个结果）"),
  warningOrFatal(/^FCC address is ambiguous \(multiple results\)$/, "FCC 地址不明确（匹配到多个结果）"),
  warningOrFatal(/^FCC is IPv4-only \(protocol limitation\), ignoring fcc=(.*):(.*) and falling back to plain multicast$/, "FCC 仅支持 IPv4（协议限制），忽略 fcc=$1:$2 并改回普通组播"),
  warningOrFatal(/^Service hashmap already initialized$/, "服务哈希表已经初始化"),
  warningOrFatal(/^Service URL already exists in hashmap \(replaced\): (.*)$/, "服务 URL 已存在于哈希表中（已替换）：$1"),
  warningOrFatal(/^Snapshot: Missing TS headers \(PAT: (\d+), PMT: (\d+)\) - ffmpeg may fail$/, "截图：缺少 TS 头部（PAT：$1，PMT：$2）——ffmpeg 可能失败"),
  warningOrFatal(/^Snapshot: Failed to truncate mmap file: (.*)$/, "截图：截断 mmap 文件失败：$1"),
  warningOrFatal(/^Snapshot: IDR frame too large, buffer full$/, "截图：IDR 帧过大，缓冲区已满"),
  warningOrFatal(/^Stale shared memory file (.*) found, removing and retrying$/, "发现残留的共享内存文件 $1，正在删除并重试"),
  warningOrFatal(/^Maximum client limit reached$/, "已达到最大客户端数量限制"),
  warningOrFatal(/^FCC: Initialization failed, falling back to multicast$/, "FCC：初始化失败，改回组播"),
  warningOrFatal(/^Snapshot: Timeout waiting for I-frame \((-?\d+) ms\)$/, "截图：等待 I 帧超时（$1 毫秒）"),
  warningOrFatal(/^STUN: Failed to parse server address: (.*)$/, "STUN：解析服务器地址失败：$1"),
  warningOrFatal(/^STUN: Failed to resolve server: (.*)$/, "STUN：解析服务器失败：$1"),
  warningOrFatal(/^STUN: No (.*) address for server (.*)$/, "STUN：服务器 $2 没有 $1 地址"),
  warningOrFatal(/^STUN: Failed to send request: (.*)$/, "STUN：发送请求失败：$1"),
  warningOrFatal(/^STUN: Timeout after (\d+) attempts, using local port$/, "STUN：尝试 $1 次后超时，使用本地端口"),
  warningOrFatal(/^Worker (\d+) \(pid (\d+)\) exited with status (\d+)$/, "工作进程 $1（PID $2）已退出，退出状态：$3"),
  warningOrFatal(/^Worker (\d+) \(pid (\d+)\) killed by signal (\d+)$/, "工作进程 $1（PID $2）被信号 $3 终止"),
  warningOrFatal(/^(\d+) workers didn't exit gracefully, sending SIGKILL$/, "$1 个工作进程未能正常退出，正在发送 SIGKILL"),
  warningOrFatal(/^GAI: (.*)$/, "地址解析失败：$1"),
  warningOrFatal(/^Too many listening sockets \(max (\d+)\)$/, "监听套接字过多（最大 $1）"),
  warningOrFatal(/^No socket to listen!$/, "没有可用的监听套接字！"),
  warningOrFatal(/^Failed to initialize buffered output infrastructure$/, "初始化缓冲输出基础设施失败"),
  warningOrFatal(/^Cannot create probe socket for Unix socket (.*): (.*)$/, "无法为 Unix 套接字 $1 创建探测套接字：$2"),
  warningOrFatal(/^Cannot verify Unix socket path is stale: (.*): (.*)$/, "无法确认 Unix 套接字路径 $1 是否为残留文件：$2"),
  warningOrFatal(/^Invalid Unix socket path: (.*)$/, "Unix 套接字路径无效：$1"),
  warningOrFatal(/^Unix socket path is too long: (.*)$/, "Unix 套接字路径过长：$1"),
  warningOrFatal(/^Too many Unix socket listeners \(max (\d+)\)$/, "Unix 套接字监听数量过多（最大 $1）"),
  warningOrFatal(/^Duplicate Unix socket listener path: (.*)$/, "Unix 套接字监听路径重复：$1"),
  warningOrFatal(/^Failed to allocate Unix socket path$/, "分配 Unix 套接字路径失败"),
  warningOrFatal(/^Unix socket path exists and is not a socket: (.*)$/, "Unix 套接字路径已存在但不是套接字：$1"),
  warningOrFatal(/^Unix socket path is already in use: (.*)$/, "Unix 套接字路径正在使用中：$1"),
  warningOrFatal(/^Failed to remove stale Unix socket (.*): (.*)$/, "删除残留的 Unix 套接字 $1 失败：$2"),
  warningOrFatal(/^Failed to inspect Unix socket path (.*): (.*)$/, "检查 Unix 套接字路径 $1 失败：$2"),
  warningOrFatal(/^Cannot create Unix socket (.*): (.*)$/, "创建 Unix 套接字 $1 失败：$2"),
  warningOrFatal(/^Cannot bind Unix socket (.*): (.*)$/, "绑定 Unix 套接字 $1 失败：$2"),
  warningOrFatal(/^Cannot listen on Unix socket (.*): (.*)$/, "监听 Unix 套接字 $1 失败：$2"),
  warningOrFatal(/^Failed to unlink Unix socket (.*): (.*)$/, "删除 Unix 套接字 $1 失败：$2"),
  warningOrFatal(/^Template fragments exceed buffer size$/, "模板片段超出缓冲区大小"),
  warningOrFatal(/^FCC: Could not determine local IP address$/, "FCC：无法确定本地 IP 地址"),
  warningOrFatal(/^Failed to create fd map hashmap$/, "创建文件描述符映射哈希表失败"),
  warningOrFatal(/^poller_create failed: (.*)$/, "创建轮询器失败：$1"),
  warningOrFatal(/^poller_add failed: (.*)$/, "向轮询器添加描述符失败：$1"),
  warningOrFatal(/^poller_wait failed: (.*)$/, "等待轮询事件失败：$1"),
);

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
  const supervisorPrefix = /^\[Supervisor\] ([\s\S]*)$/.exec(message);
  let prefix = "";
  let body = message;
  if (workerPrefix) {
    prefix = locale === "zh-Hans" ? `[工作进程 ${workerPrefix[1]}] ` : `[工作程序 ${workerPrefix[1]}] `;
    body = workerPrefix[2];
  } else if (supervisorPrefix) {
    prefix = locale === "zh-Hans" ? "[主进程] " : "[主程序] ";
    body = supervisorPrefix[1];
  }

  for (const translation of LOG_TRANSLATIONS) {
    const match = translation.pattern.exec(body);
    if (!match) continue;
    const template = locale === "zh-Hans" ? translation.hans : translation.hant;
    const translated = typeof template === "function" ? template(match, locale) : body.replace(translation.pattern, template);
    return prefix + translated;
  }
  return message;
}
