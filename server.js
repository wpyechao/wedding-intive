// 电子婚礼请柬后端：Node 标准库，零依赖。
// 接口：GET /api/state（排行榜+弹幕）、POST /api/score、POST /api/danmaku、DELETE /api/danmaku/:id（管理员）
// 数据文件 data.json 与本文件同目录，部署时注意持久化/备份。
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = process.env.PORT || 8080;
const HOST = process.env.HOST || "0.0.0.0";
const ROOT = path.join(__dirname, "public");
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, "data.json");
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "wedding2027"; // 上线前务必改掉！
const WX_APP_ID = process.env.WX_APP_ID || "";
const WX_APP_SECRET = process.env.WX_APP_SECRET || "";

const BANNED = ["http", "www.", "赌博", "博彩", "代开发票", "加微信", "vx:", "qq:"];
// 常见脏话词库：中文/中英混合词按去符号后的紧凑串匹配；纯拉丁词按独立词边界匹配，避免误伤 husband 之类。
const PROFANITY_CN = [
  "傻逼", "傻b", "傻比", "傻批", "傻屌", "傻吊", "傻叉", "傻x", "傻缺", "傻蛋", "煞笔", "沙比", "撒比", "沙雕",
  "操你妈", "操你娘", "操你", "操死", "操他妈的", "我操(?![心劳作场练控持盘演刀纵守行课办])", "卧槽", "我艹", "艹你",
  "草泥马", "草你妈", "草你", "干你妈", "干你娘", "日你妈", "日你娘", "日你祖宗", "肏",
  "你妈逼", "你妈的", "你麻痹", "妈了个逼", "妈逼", "妈卖批", "妈卖逼", "尼玛", "泥马",
  "他妈的", "她妈的", "它妈的", "该死的", "去死", "死全家", "死妈", "不得好死", "断子绝孙",
  "狗日的", "狗娘养", "狗杂种", "狗东西", "狗屎", "狗屁", "王八蛋", "混蛋", "杂种", "畜生", "禽兽", "猪狗不如",
  "贱人", "贱货", "贱逼", "犯贱", "下贱", "臭婊", "婊子", "骚货", "骚逼", "骚b", "发骚",
  "鸡巴", "鸡吧", "滚蛋", "滚开", "滚远", "滚犊子",
  "智障", "弱智", "脑残", "神经病", "白痴", "变态", "色狼", "流氓", "蠢货", "蠢猪", "废物"
];
const PROFANITY_CN_RE = new RegExp(PROFANITY_CN.join("|"));
const PROFANITY_LATIN = [
  "fuck", "fucking", "fucked", "fucker", "motherfucker", "motherfucking",
  "shit", "shitty", "bullshit", "bitch", "bitches", "asshole", "assholes", "bastard", "cunt",
  "dick", "dickhead", "pussy", "whore", "slut", "nigger", "nigga", "faggot", "fag", "retard", "retarded",
  "wank", "twat", "prick",
  "sb", "tmd", "nmd", "tnnd", "nmsl", "cnm", "wcnm", "mmp", "shabi", "caonima", "nmb"
];
const PROFANITY_LATIN_RE = new RegExp("(?:^|[^a-z0-9])(?:" + PROFANITY_LATIN.join("|") + ")(?=$|[^a-z0-9])");
const TRAD_SIMP = { 媽: "妈", 幹: "干", 雞: "鸡", 賤: "贱", 雜: "杂", 種: "种", 屍: "尸", 滾: "滚", 腦: "脑", 殘: "残", 癡: "痴", 豬: "猪", 貨: "货", 騷: "骚", 獸: "兽", 頭: "头", 妳: "你", 牠: "它", 屄: "逼" };
const TRAD_RE = new RegExp("[" + Object.keys(TRAD_SIMP).join("") + "]", "g");
const lastDanmakuAt = new Map();
const BUILTIN_DANMAKU = [
  { name: "二姨", text: "吃好喝好，不见不散！" },
  { name: "小满", text: "天长地久，永远热恋！" },
  { name: "大鹏", text: "早生贵子，幸福美满！" },
  { name: "圆圆", text: "郎才女貌，天生一对！" },
  { name: "阿明", text: "终于等到喝喜酒啦！" },
  { name: "小桐", text: "新婚快乐！百年好合！" }
].map((d, i, arr) => ({ id: "builtin-" + (i + 1), name: d.name, text: d.text, createdAt: Date.now() - (arr.length - i) * 60000, builtin: true }));
function withBuiltins(list) {
  return BUILTIN_DANMAKU.concat(list.slice(-120));
}

function loadData() {
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.scores) && Array.isArray(parsed.danmaku)) return parsed;
  } catch {}
  return { scores: [], danmaku: [] };
}
let db = loadData();

let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), "utf8"); } catch (e) { console.error("save failed", e); }
  }, 100);
}

function cleanText(s, max) {
  return String(s ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}
function foldForFilter(s) {
  let t = String(s ?? "");
  try { t = t.normalize("NFKC"); } catch {}
  return t.toLowerCase().replace(TRAD_RE, (c) => TRAD_SIMP[c] || c);
}
function hasAdOrPhone(t) {
  const low = String(t ?? "").toLowerCase();
  if (BANNED.some((w) => low.includes(w))) return true;
  if (/1[3-9]\d{9}/.test(low.replace(/[\s-]/g, ""))) return true; // 手机号（容忍空格/短横线）
  return false;
}
function hasProfanity(t) {
  const folded = foldForFilter(t);
  const compact = folded.replace(/[^a-z0-9\u4e00-\u9fff]/g, "");
  if (!compact) return false;
  if (PROFANITY_CN_RE.test(compact)) return true;
  return PROFANITY_LATIN_RE.test(folded.replace(/[^a-z0-9\u4e00-\u9fff]+/g, " ").trim());
}
function hasBadWord(t) {
  return hasAdOrPhone(t) || hasProfanity(t);
}
function sendJson(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on("data", (c) => { size += c.length; if (size > 16384) reject(new Error("too large")); else chunks.push(c); });
    req.on("end", () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}")); } catch { resolve({}); } });
    req.on("error", reject);
  });
}
function publicScore(s) {
  const { deviceId, ...rest } = s;
  return rest;
}
function sortedScores() {
  return [...db.scores].sort((a, b) => b.score - a.score || b.remaining - a.remaining || a.createdAt - b.createdAt).slice(0, 50).map(publicScore);
}

// 微信 JS-SDK 签名：access_token / jsapi_ticket 内存缓存（官方 7200s，提前 300s 刷新）。未配置 WX_APP_ID/SECRET 时接口返回 503，前端静默跳过。
let wxTokenCache = { token: "", expiresAt: 0 };
let wxTokenPromise = null;
async function getWxToken() {
  if (wxTokenCache.token && Date.now() < wxTokenCache.expiresAt) return wxTokenCache.token;
  if (!wxTokenPromise) {
    wxTokenPromise = (async () => {
      const u = `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${encodeURIComponent(WX_APP_ID)}&secret=${encodeURIComponent(WX_APP_SECRET)}`;
      const j = await (await fetch(u)).json();
      if (!j.access_token) throw new Error(`wx token failed ${j.errcode} ${j.errmsg || ""}`);
      wxTokenCache = { token: j.access_token, expiresAt: Date.now() + ((Number(j.expires_in) || 7200) - 300) * 1000 };
      return j.access_token;
    })().finally(() => { wxTokenPromise = null; });
  }
  return wxTokenPromise;
}
let wxTicketCache = { ticket: "", expiresAt: 0 };
let wxTicketPromise = null;
async function getWxTicket() {
  if (wxTicketCache.ticket && Date.now() < wxTicketCache.expiresAt) return wxTicketCache.ticket;
  if (!wxTicketPromise) {
    wxTicketPromise = (async () => {
      const token = await getWxToken();
      const u = `https://api.weixin.qq.com/cgi-bin/ticket/getticket?type=jsapi&access_token=${encodeURIComponent(token)}`;
      const j = await (await fetch(u)).json();
      if (!j.ticket) throw new Error(`wx ticket failed ${j.errcode} ${j.errmsg || ""}`);
      wxTicketCache = { ticket: j.ticket, expiresAt: Date.now() + ((Number(j.expires_in) || 7200) - 300) * 1000 };
      return j.ticket;
    })().finally(() => { wxTicketPromise = null; });
  }
  return wxTicketPromise;
}
function wxSign(ticket, nonceStr, timestamp, url) {
  const s = `jsapi_ticket=${ticket}&noncestr=${nonceStr}&timestamp=${timestamp}&url=${url}`;
  return crypto.createHash("sha1").update(s, "utf8").digest("hex");
}
async function getWxOAuthUser(code) {
  const tokenUrl = `https://api.weixin.qq.com/sns/oauth2/access_token?appid=${encodeURIComponent(WX_APP_ID)}&secret=${encodeURIComponent(WX_APP_SECRET)}&code=${encodeURIComponent(code)}&grant_type=authorization_code`;
  const tokenRes = await fetch(tokenUrl, { signal: AbortSignal.timeout(10000) });
  const token = await tokenRes.json();
  if (!token.access_token || !token.openid) throw new Error(`wx oauth token ${token.errcode || ""} ${token.errmsg || ""}`);
  const infoUrl = `https://api.weixin.qq.com/sns/userinfo?access_token=${encodeURIComponent(token.access_token)}&openid=${encodeURIComponent(token.openid)}&lang=zh_CN`;
  const infoRes = await fetch(infoUrl, { signal: AbortSignal.timeout(10000) });
  const info = await infoRes.json();
  if (!info.nickname) throw new Error(`wx oauth userinfo ${info.errcode || ""} ${info.errmsg || ""}`);
  return info;
}

const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2" };
function serveStatic(req, res, pathname) {
  const rel = pathname === "/" ? "index.html" : pathname.replace(/^\//, "");
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end("Forbidden"); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }); return res.end("Not Found"); }
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const p = url.pathname;
  try {
    if (req.method === "GET" && p === "/api/state") {
      return sendJson(res, 200, { scores: sortedScores(), danmaku: withBuiltins(db.danmaku) });
    }
    if (req.method === "GET" && p === "/api/wx-signature") {
      if (!WX_APP_ID || !WX_APP_SECRET) return sendJson(res, 503, { error: "wx not configured" });
      let target;
      try { target = new URL(url.searchParams.get("url") || ""); } catch { return sendJson(res, 400, { error: "bad url" }); }
      if (!/^https?:$/.test(target.protocol) || !["wedding.impyc.cn", "localhost", "127.0.0.1"].includes(target.hostname)) {
        return sendJson(res, 403, { error: "url not allowed" });
      }
      target.hash = "";
      const pageUrl = target.href;
      const ticket = await getWxTicket();
      const nonceStr = crypto.randomBytes(8).toString("hex");
      const timestamp = Math.floor(Date.now() / 1000);
      return sendJson(res, 200, { appId: WX_APP_ID, timestamp, nonceStr, signature: wxSign(ticket, nonceStr, timestamp, pageUrl) });
    }
    if (req.method === "GET" && p === "/api/wx-oauth/config") {
      if (!WX_APP_ID || !WX_APP_SECRET) return sendJson(res, 503, { error: "wx not configured" });
      return sendJson(res, 200, { appId: WX_APP_ID });
    }
    if (req.method === "GET" && p === "/api/wx-oauth/userinfo") {
      if (!WX_APP_ID || !WX_APP_SECRET) return sendJson(res, 503, { error: "wx not configured" });
      const code = (url.searchParams.get("code") || "").trim();
      if (!/^[A-Za-z0-9_-]{8,256}$/.test(code)) return sendJson(res, 400, { error: "bad code" });
      try {
        const info = await getWxOAuthUser(code);
        return sendJson(res, 200, { nickname: cleanText(info.nickname, 40) });
      } catch (e) {
        console.error("wx oauth userinfo failed:", e.message);
        return sendJson(res, 502, { error: "获取微信昵称失败，请重试" });
      }
    }
    if (req.method === "POST" && p === "/api/admin/verify") {
      if ((req.headers["x-admin-token"] || "") !== ADMIN_TOKEN) return sendJson(res, 403, { error: "管理员口令不对" });
      return sendJson(res, 200, { ok: true });
    }
    if (req.method === "POST" && p === "/api/score") {
      const b = await readBody(req);
      const name = cleanText(b.name, 16) || "匿名亲友";
      if (hasBadWord(name)) return sendJson(res, 400, { error: hasAdOrPhone(name) ? "名字不能带链接、广告或手机号" : "名字包含不文明用语，换一个吧" });
      const coins = Math.max(0, Math.min(999, Number(b.coins) || 0));
      const mushrooms = Math.max(0, Math.min(99, Number(b.mushrooms) || 0));
      const falls = Math.max(0, Math.min(999, Number(b.falls) || 0));
      const remaining = Math.max(0, Math.min(999, Number(b.remaining) || 0));
      const perfect = b.perfect ? 1 : 0;
      const flagScore = Math.max(0, Math.min(300, Math.round(Number(b.flagScore) || 0)));
      let score = Number(b.score);
      if (!Number.isFinite(score)) score = coins * 10 + mushrooms * 50 + remaining * 10 + perfect * 100 - falls * 50 + flagScore;
      score = Math.max(0, Math.min(999999, Math.round(score)));
      const entry = { id: crypto.randomUUID(), name, score, coins, mushrooms, falls, remaining, perfect, flagScore, createdAt: Date.now() };
      const rawDevice = typeof b.deviceId === "string" ? b.deviceId.trim() : "";
      const deviceId = /^[A-Za-z0-9_-]{8,64}$/.test(rawDevice) ? rawDevice : "";
      let updated = false;
      if (deviceId) {
        entry.deviceId = deviceId;
        const idx = db.scores.findIndex((s) => s.deviceId === deviceId);
        if (idx >= 0) {
          const old = db.scores[idx];
          if (score >= old.score) {
            entry.id = old.id;
            if (score === old.score) entry.createdAt = old.createdAt;
            db.scores[idx] = entry; updated = true;
          } else {
            return sendJson(res, 200, { entry: publicScore(old), scores: sortedScores(), keptBest: true });
          }
        } else db.scores.push(entry);
      } else db.scores.push(entry);
      save();
      return sendJson(res, updated ? 200 : 201, { entry: publicScore(entry), scores: sortedScores(), updated });
    }
    if (req.method === "POST" && p === "/api/danmaku") {
      const ip = req.headers["x-forwarded-for"]?.toString().split(",")[0] || req.socket.remoteAddress || "unknown";
      const now = Date.now();
      if (lastDanmakuAt.get(ip) && now - lastDanmakuAt.get(ip) < 5000) return sendJson(res, 429, { error: "发太快啦，5 秒后再试" });
      const b = await readBody(req);
      const name = cleanText(b.name, 16) || "匿名亲友";
      const text = cleanText(b.text, 30);
      if (!text) return sendJson(res, 400, { error: "祝福内容不能为空" });
      if (hasBadWord(name) || hasBadWord(text)) {
        const bad = hasBadWord(name) ? name : text;
        return sendJson(res, 400, { error: hasAdOrPhone(bad) ? "内容不能包含链接、广告或手机号" : "内容包含不文明用语，请修改后再发" });
      }
      lastDanmakuAt.set(ip, now);
      const entry = { id: crypto.randomUUID(), name, text, createdAt: now };
      db.danmaku.push(entry); if (db.danmaku.length > 500) db.danmaku = db.danmaku.slice(-500);
      save();
      return sendJson(res, 201, { entry, danmaku: withBuiltins(db.danmaku) });
    }
    if (req.method === "DELETE" && p.startsWith("/api/danmaku/")) {
      if ((req.headers["x-admin-token"] || "") !== ADMIN_TOKEN) return sendJson(res, 403, { error: "管理员口令不对" });
      const id = decodeURIComponent(p.slice("/api/danmaku/".length));
      if (BUILTIN_DANMAKU.some((d) => d.id === id)) return sendJson(res, 400, { error: "内置弹幕不可删除" });
      db.danmaku = db.danmaku.filter((d) => d.id !== id); save();
      return sendJson(res, 200, { ok: true, danmaku: withBuiltins(db.danmaku) });
    }
    if (req.method === "GET" && (p === "/admin" || p === "/admin/")) return serveStatic(req, res, "/admin.html");
    if (req.method === "GET") return serveStatic(req, res, p);
    res.writeHead(405); res.end("Method Not Allowed");
  } catch (e) {
    console.error(e);
    sendJson(res, 500, { error: "服务器开小差啦" });
  }
});

server.listen(PORT, HOST, () => console.log(`Wedding invite running at http://${HOST}:${PORT}`));
