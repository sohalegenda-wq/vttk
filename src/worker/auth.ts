export interface Env {
  DB: D1Database;
  ROOM: DurableObjectNamespace;
  ASSETS: Fetcher;
  ADMINS: string;
  BOT_TOKEN: string;
  ALLOW_DEV?: string;
}

async function hmac(key: ArrayBuffer | Uint8Array, msg: string) {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(msg)));
}
const hex = (b: Uint8Array) => [...b].map(x => x.toString(16).padStart(2, "0")).join("");

/** Возвращает { username, tgId } или null, если подпись неверна */
export async function verifyInitData(initData: string, botToken: string) {
  const p = new URLSearchParams(initData);
  const hash = p.get("hash");
  if (!hash) return null;
  p.delete("hash");
  const check = [...p.entries()].sort((a, b) => a[0].localeCompare(b[0]))
    .map(([k, v]) => `${k}=${v}`).join("\n");
  const secret = await hmac(new TextEncoder().encode("WebAppData"), botToken);
  const sign = await hmac(secret, check);
  if (hex(sign) !== hash) return null;
  const authDate = Number(p.get("auth_date") || 0);
  if (Date.now() / 1000 - authDate > 86400) return null;   // данные старше суток
  const user = JSON.parse(p.get("user") || "{}");
  if (!user.username) return null;
  return { username: String(user.username).toLowerCase(), tgId: String(user.id) };
}

export async function getUser(req: Request, env: Env) {
  const initData = req.headers.get("X-Init-Data") || "";
  if (initData) return verifyInitData(initData, env.BOT_TOKEN);
  // Локальная разработка без Telegram: включается только при ALLOW_DEV=1
  if (env.ALLOW_DEV === "1") {
    const dev = req.headers.get("X-Dev-User");
    if (dev) return { username: dev.toLowerCase(), tgId: "0" };
  }
  return null;
}

export const isAdmin = (env: Env, username: string) =>
  env.ADMINS.split(",").map(s => s.trim().toLowerCase()).includes(username);

export async function tg(env: Env, method: string, body: unknown) {
  if (!env.BOT_TOKEN) return;
  await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body)
  }).catch(() => {});
}



==========================================================================================
FILE: src/worker/fighters.ts
==========================================================================================
type Row = [string, string, string];

export const LIGHT: Row[] = [
  ["Илия Топурия", "17-1-0", "https://ufc.com/images/2025-06/TOPURIA_ILIA_06-28.png"],
  ["Ислам Махачев", "27-1-0", "https://ufc.com/images/2025-01/7/MAKHACHEV_ISLAM_BELT_01-18.png"],
  ["Арман Царукян", "24-3-0", "https://ufc.com/images/2026-09/TSARUKYAN_ARMAN_09-19.png"],
  ["Джастин Гейджи", "26-5-0", "https://ufc.com/images/2026-06/GAETHJE_JUSTIN_BELT_06-14.png"],
  ["Чарльз Оливейра", "36-11-0", "https://ufc.com/images/2026-03/OLIVEIRA_CHARLES_BMFMOCK.png"],
  ["Пэдди Пимблетт", "22-4-0", "https://ufc.com/images/2026-07/PIMBLETT_PADDY_07-11.png"],
  ["Матеуш Гамрот", "26-5-0", "https://ufc.com/images/2026-08/GAMROT_MATEUSZ_08-08.png"],
  ["Дэн Хукер", "24-14-0", "https://ufc.com/images/2026-11/HOOKER_DAN_11-21.png"],
  ["Бенуа Сен-Дени", "17-4-0", "https://ufc.com/images/2026-07/SAINT_DENIS_BENOIT_07-11.png"],
  ["Ренато Мойкано", "20-6-1", "https://ufc.com/images/2026-10/MOICANO_RENATO_10-31.png"],
  ["Рафаэль Физиев", "13-4-0", "https://ufc.com/images/2026-06/FIZIEV_RAFAEL_06-27.png"],
  ["Майкл Чендлер", "23-11-0", "https://ufc.com/images/2026-06/CHANDLER_MICHAEL_06-14.png"],
  ["Бенеил Дариуш", "22-7-1", "https://ufc.com/images/2026-04/DARIUSH_BENEIL_05-02.png"],
  ["Маурисио Руффи", "13-2-0", "https://ufc.com/images/2026-09/RUFFY_MAURICIO_09-19.png"],
  ["Грант Доусон", "22-2-1", "https://ufc.com/images/2026-10/DAWSON_GRANT_10-24.png"]
];

export const MIDDLE: Row[] = [
  ["Хамзат Чимаев", "15-1-0", "https://ufc.com/images/2025-05/CHIMAEV_KHAMZAT_10-26.png"],
  ["Дрикус Дю Плесси", "24-3-0", "https://ufc.com/images/2026-07/DU_PLESSIS_DRICUS_07-18.png"],
  ["Нассурдин Имавов", "17-4-0", "https://ufc.com/images/2025-09/IMAVOV_NASSOURDINE_09-06.png"],
  ["Шон Стрикленд", "29-7-0", "https://ufc.com/images/2024-01/STRICKLAND_SEAN_BELT_01-20.png"],
  ["Роберт Уиттакер", "26-9-0", "https://ufc.com/images/2026-07/WHITTAKER_ROBERT_07-11.png"],
  ["Кайо Боральо", "17-1-0", "https://ufc.com/images/2026-11/BORRALHO_CAIO_11-14.png"],
  ["Рейнир де Риддер", "22-4-0", "https://ufc.com/images/2026-08/DE-RIDDER_REINIER_08-22.png"],
  ["Энтони Эрнандес", "16-2-0", "https://ufc.com/images/2026-08/HERNANDEZ_ANTHONY_08-22.png"],
  ["Брендан Аллен", "26-6-0", "https://ufc.com/images/2026-10/ALLEN_BRENDAN_10-10.png"],
  ["Джаред Каннонир", "17-9-0", "https://ufc.com/images/2026-11/CANNONIER_JARED_11-21.png"],
  ["Пауло Коста", "16-4-0", "https://ufc.com/images/2026-04/COSTA_PAULO_04-11.png"],
  ["Роман Долидзе", "15-6-0", "https://ufc.com/images/2026-08/DOLIDZE_ROMAN_08-22.png"],
  ["Бо Никал", "9-1-0", "https://ufc.com/images/2026-06/NICKAL_BO_06-14.png"],
  ["Грегори Родригес", "17-6-0", "https://ufc.com/images/2026-08/RODRIGUES_GREGORY_08-22.png"],
  ["Марвин Веттори", "19-8-1", "https://ufc.com/images/2026-03/VETTORI_MARVIN_03-14.png"]
];

export const HEAVY: Row[] = [
  ["Том Аспиналл", "15-3-0", "https://ufc.com/images/2023-11/ASPINALL_TOM_11-11.png"],
  ["Сирил Ган", "14-2-0", "https://ufc.com/images/2026-11/GANE_CIRYL_BELT_11-14.png"],
  ["Джон Джонс", "28-1-0", "https://ufc.com/images/2025-10/JONES_JON.png"],
  ["Александр Волков", "40-11-0", "https://ufc.com/images/2026-10/VOLKOV_ALEXANDER_10-24.png"],
  ["Сергей Павлович", "21-3-0", "https://ufc.com/images/2026-05/PAVLOVICH_SERGEI_05-30.png"],
  ["Кертис Блейдс", "19-5-0", "https://ufc.com/images/2026-09/BLAYDES_CURTIS_09-12.png"],
  ["Жаилтон Алмейда", "23-4-0", "https://ufc.com/images/2026-02/ALMEIDA_JAILTON_02-07.png"],
  ["Сергей Спивак", "17-6-0", "https://ufc.com/images/2026-08/SPIVAC_SERGHEI_08-22.png"],
  ["Вальдо Кортес-Акоста", "15-2-0", "https://ufc.com/images/2026-11/CORTES_ACOSTA_WALDO_11-07.png"],
  ["Деррик Льюис", "28-14-0", "https://ufc.com/images/2026-06/LEWIS_DERRICK_06-14.png"],
  ["Марцин Тыбура", "26-10-0", "https://ufc.com/images/2026-07/TYBURA_MARCIN_08-01.png"],
  ["Анте Делия", "27-6-0", "https://ufc.com/images/2026-02/DELIJA_ANTE_02-21.png"],
  ["Тай Туиваса", "15-9-0", "https://ufc.com/images/2026-09/TUIVASA_TAI_09-19.png"],
  ["Шамиль Газиев", "15-4-0", "https://ufc.com/images/2026-11/GAZIEV_SHAMIL_11-21.png"],
  ["Мик Паркин", "10-2-0", "https://ufc.com/images/2026-10/PARKIN_MICK_10-03.png"]
];

export const SEED = [
  ...LIGHT.map((r, i) => ({ div: "light", rank: i + 1, r })),
  ...MIDDLE.map((r, i) => ({ div: "middle", rank: i + 1, r })),
  ...HEAVY.map((r, i) => ({ div: "heavy", rank: i + 1, r }))
];



==========================================================================================
FILE: src/worker/room.ts
==========================================================================================
const GRAP_A = ["Пройти в спину", "Пройти в правый бок", "Проход в ноги", "Пройти в левый бок"];
const GRAP_D = ["Защита спины", "Защита правого корпуса", "Защита ног", "Защита левого корпуса"];
const SPAR_A = ["Ударить в корпус", "Пробить левый боковой", "Пробить правый боковой", "Пробить апперкот"];
const SPAR_D = ["Защита корпуса", "Защита от левого бокового", "Защита от правого бокового", "Защита от апперкота"];

interface Match {
  id: string; mode: "grap" | "spar";
  a: string; b: string;            // username
  attacker: string;                // кто сейчас атакует
  p: Record<string, number>;       // баллы
  hp: Record<string, number>;      // здоровье
  moves: Record<string, number>;   // выбор в текущем раунде
  endsAt: number;
}

export class FightRoom {
  state: DurableObjectState;
  sockets = new Map<string, WebSocket[]>();   // username -> соединения
  matches = new Map<string, Match>();
  byUser = new Map<string, string>();         // username -> matchId

  constructor(state: DurableObjectState) { this.state = state; }

  send(user: string, msg: unknown) {
    (this.sockets.get(user) || []).forEach(ws => { try { ws.send(JSON.stringify(msg)); } catch {} });
  }
  both(m: Match, msg: unknown) { this.send(m.a, msg); this.send(m.b, msg); }

  async fetch(req: Request) {
    const url = new URL(req.url);

    if (url.pathname === "/invite") {
      const { from, to, mode } = await req.json<any>();
      this.send(to, { t: "invite", from, mode });
      return new Response("ok");
    }

    if (req.headers.get("Upgrade") !== "websocket") return new Response("expected ws", { status: 426 });
    const user = (url.searchParams.get("u") || "").toLowerCase();
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair) as [WebSocket, WebSocket];
    server.accept();
    const list = this.sockets.get(user) || [];
    list.push(server); this.sockets.set(user, list);
    this.broadcastOnline();

    server.addEventListener("message", (ev: MessageEvent) => this.onMessage(user, String(ev.data)));
    server.addEventListener("close", () => {
      this.sockets.set(user, (this.sockets.get(user) || []).filter(s => s !== server));
      this.broadcastOnline();
    });
    return new Response(null, { status: 101, webSocket: client });
  }

  broadcastOnline() {
    const users = [...this.sockets.keys()].filter(u => (this.sockets.get(u) || []).length);
    for (const u of users) this.send(u, { t: "online", users });
  }

  onMessage(user: string, raw: string) {
    let d: any; try { d = JSON.parse(raw); } catch { return; }

    if (d.t === "invite") {        // прямое приглашение, если соперник онлайн
      this.send(d.to, { t: "invite", from: user, mode: d.mode });
    }

    if (d.t === "accept") {        // d.from — кто приглашал
      const m: Match = {
        id: crypto.randomUUID(), mode: d.mode, a: d.from, b: user,
        attacker: Math.random() < 0.5 ? d.from : user,
        p: { [d.from]: 0, [user]: 0 }, hp: { [d.from]: 100, [user]: 100 },
        moves: {}, endsAt: Date.now() + (d.mode === "grap" ? 180000 : 240000)
      };
      this.matches.set(m.id, m);
      this.byUser.set(d.from, m.id); this.byUser.set(user, m.id);
      this.both(m, { t: "start", match: this.view(m) });
    }

    if (d.t === "decline") this.send(d.from, { t: "declined", by: user });

    if (d.t === "move") {
      const m = this.matches.get(this.byUser.get(user) || ""); if (!m) return;
      m.moves[user] = d.i;
      const other = user === m.a ? m.b : m.a;
      if (m.moves[other] === undefined) { this.send(user, { t: "wait" }); return; }
      this.resolve(m);
    }

    if (d.t === "leave") {
      const m = this.matches.get(this.byUser.get(user) || ""); if (!m) return;
      this.finish(m, user === m.a ? m.b : m.a, "соперник вышел");
    }
  }

  resolve(m: Match) {
    const att = m.attacker, def = att === m.a ? m.b : m.a;
    const hit = m.moves[att] !== m.moves[def];   // защита угадала направление — атака отбита
    const log: string[] = [];
    if (hit) {
      if (m.mode === "grap") { m.p[att] += 2; log.push("Отлично! Успешный бросок. 2 балла"); }
      else { m.hp[def] = Math.max(0, m.hp[def] - 15); log.push("Попадание. Минус 15% здоровья"); }
      m.attacker = def;                           // роли чередуются
    } else {
      log.push("Защита сработала. Баллы не начислены");
      m.attacker = def;                           // защитившийся становится атакующим
    }
    m.moves = {};
    const over = m.mode === "grap"
      ? (m.p[m.a] >= 10 || m.p[m.b] >= 10 || Date.now() > m.endsAt)
      : (m.hp[m.a] <= 0 || m.hp[m.b] <= 0 || Date.now() > m.endsAt);
    if (over) {
      const winner = m.mode === "grap"
        ? (m.p[m.a] >= m.p[m.b] ? m.a : m.b)
        : (m.hp[m.a] >= m.hp[m.b] ? m.a : m.b);
      this.finish(m, winner, "бой завершён");
    } else {
      this.both(m, { t: "round", match: this.view(m), log });
    }
  }

  finish(m: Match, winner: string, reason: string) {
    this.both(m, { t: "end", winner, reason, match: this.view(m) });
    this.matches.delete(m.id);
    this.byUser.delete(m.a); this.byUser.delete(m.b);
  }

  view(m: Match) {
    return {
      id: m.id, mode: m.mode, a: m.a, b: m.b, attacker: m.attacker,
      p: m.p, hp: m.hp, endsAt: m.endsAt,
      attackOptions: m.mode === "grap" ? GRAP_A : SPAR_A,
      defenceOptions: m.mode === "grap" ? GRAP_D : SPAR_D
    };
  }
}



==========================================================================================
FILE: src/client/styles.css
==========================================================================================
:root { --b:#0B3DDE; --b2:#0A2A8C; --bg:#F4F7FF; --ink:#0C1330; --mut:#64708F;
        --ok:#12A15A; --bad:#D62B3C; --line:#DCE4F7; }
* { box-sizing:border-box; -webkit-tap-highlight-color:transparent; }
body { margin:0; background:var(--bg); color:var(--ink); font:400 15px/1.45 Manrope,system-ui,sans-serif; }
h1,h2,h3 { font-family:Syne,sans-serif; font-weight:800; margin:0; letter-spacing:-.02em; }
.wrap { max-width:560px; margin:0 auto; padding:0 14px 92px; }
header { background:linear-gradient(135deg,var(--b),var(--b2)); color:#fff; padding:14px; position:sticky; top:0; z-index:30; }
header .in { max-width:560px; margin:0 auto; display:flex; align-items:center; gap:10px; }
.logo { font-family:Syne; font-weight:800; font-size:20px; } .logo i { color:#9FC0FF; font-style:normal; }
.bal { margin-left:auto; background:rgba(255,255,255,.18); border-radius:999px; padding:6px 12px; font-weight:800; font-size:13px; }
.card { background:#fff; border:1px solid var(--line); border-radius:16px; padding:14px; margin:12px 0; }
.btn { display:block; width:100%; background:var(--b); color:#fff; border:0; border-radius:12px;
       padding:12px 16px; font:800 14px Manrope; cursor:pointer; margin-top:8px; }
.btn.sec { background:#fff; color:var(--b); border:1.5px solid var(--b); }
.btn.gray { background:#EEF2FB; color:var(--mut); } .btn.red { background:var(--bad); }
.row { display:flex; gap:8px; } .row > * { flex:1; }
.grid { display:grid; grid-template-columns:repeat(2,1fr); gap:10px; }
.f { background:#fff; border:1px solid var(--line); border-radius:14px; overflow:hidden; position:relative; cursor:pointer; }
.f img { width:100%; height:118px; object-fit:cover; object-position:top center; background:#E8EEFC; }
.f b { display:block; padding:8px 8px 0; font-size:13px; } .f span { display:block; padding:0 8px 8px; color:var(--mut); font-size:12px; }
.tag { position:absolute; top:6px; left:6px; font-size:10px; font-weight:800; padding:3px 7px; border-radius:999px; background:var(--ok); color:#fff; }
.tag.busy { background:var(--mut); }
.sub { display:flex; gap:6px; overflow:auto; padding:6px 0 10px; }
.sub button { background:#fff; border:1px solid var(--line); border-radius:999px; padding:8px 14px;
              font:800 13px Manrope; color:var(--mut); white-space:nowrap; cursor:pointer; }
.sub button.on { background:var(--b); color:#fff; border-color:var(--b); }
.li { display:flex; align-items:center; gap:10px; padding:10px 0; border-bottom:1px solid var(--line); }
.li img { width:42px; height:42px; border-radius:10px; object-fit:cover; object-position:top; background:#E8EEFC; }
.li .g { flex:1; min-width:0; } .li .g b { display:block; font-size:14px; }
.mut { color:var(--mut); font-size:13px; } .ok { color:var(--ok); font-weight:800; } .bd { color:var(--bad); font-weight:800; }
.bar { height:9px; background:#E8EEFC; border-radius:9px; overflow:hidden; } .bar i { display:block; height:100%; background:var(--b); }
.pill { display:inline-block; background:#EAF0FF; color:var(--b); border-radius:999px; padding:4px 10px; font:800 12px Manrope; margin:0 6px 6px 0; }
nav { position:fixed; bottom:0; left:0; right:0; background:#fff; border-top:1px solid var(--line); display:flex; z-index:40; }
nav button { flex:1; background:0; border:0; padding:10px 2px; font:800 11px Manrope; color:var(--mut); cursor:pointer; }
nav button.on { color:var(--b); }
.ov { position:fixed; inset:0; background:rgba(10,20,50,.55); display:flex; align-items:flex-end; justify-content:center; z-index:60; }
.sheet { background:#fff; border-radius:18px 18px 0 0; width:100%; max-width:560px; padding:18px; max-height:88vh; overflow:auto; }
input,select,textarea { width:100%; padding:11px; border:1px solid var(--line); border-radius:11px; font:600 14px Manrope; background:#fff; }
label { display:block; font:800 12px Manrope; color:var(--mut); margin:10px 0 4px; }
table { width:100%; border-collapse:collapse; font-size:13px; } td,th { padding:7px 4px; border-bottom:1px solid var(--line); text-align:left; }
.fight { position:fixed; inset:0; background:#07102B; color:#fff; z-index:70; padding:18px; display:flex; flex-direction:column; }
.fight .opt { width:100%; background:#15245A; border:1px solid #27409A; color:#fff; border-radius:12px;
              padding:14px; font:800 14px Manrope; margin-top:8px; text-align:left; cursor:pointer; }
.fight .log { flex:1; overflow:auto; margin:12px 0; font-size:13px; color:#BFD0FF; }
