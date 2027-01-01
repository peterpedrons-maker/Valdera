import { monsterStats, type MonsterStats, type MonsterTpl } from "./data/monsters";
import { comVer, verDe } from "./data/versoes";
import type { Rng } from "./rng";

// IA e física dos monstros, em dados puros (posição é qualquer objeto {x, y, z}). A
// apresentação (modelo 3D, animação) só lê este estado.

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type MState = "idle" | "wander" | "chase" | "windup" | "strike" | "charge" | "recover" | "hit" | "air" | "down" | "return" | "dead";

export interface MonsterSim {
  id: number;
  tpl: MonsterTpl;
  level: number;
  stats: MonsterStats;
  hp: number;
  pos: Vec3;
  vel: Vec3;
  facing: number;
  state: MState;
  t: number;
  spawn: { x: number; z: number };
  cd: number;
  target: { x: number; z: number } | null;
  pack: number;
  struck: boolean; // o golpe atual já acertou?
  lastHurt: number; // tempo desde o último dano recebido
  deadT: number;
  cast?: number; // preparando um golpe especial: quantos segundos ele leva
  act?: string; // golpe de chefe em andamento (qual pose usar)
  vez?: number; // quantas vezes já emendou o mesmo golpe: a pose pode mudar de uma pra outra
  corta?: boolean; // golpe de varrer: repetido, a arma volta pelo mesmo caminho
  prep?: number; // preparo do golpe comum desta vez (chefe bate em sequência: dois rápidos e um pesado)
  onda?: number; // conta as pancadas de um golpe em série: o corpo repete o esforço em cada uma
  gap?: number; // segundos entre elas
  tom?: string; // cor do golpe em curso: é a do rastro da arma
  actN?: number; // conta os golpes, pra repetir a mesma pose
  hold?: number; // segurando a pose enquanto as ondas caem
  phase?: number; // fase da luta
  hide?: boolean; // invisível
  shut?: boolean; // fechado na defesa
  grow?: number; // cresceu (comeu os caídos)
  rage?: boolean; // enfurecido
}

export interface AttackEvent {
  m: MonsterSim;
  power: number;
  dirX: number;
  dirZ: number;
}

const G = 30;
const LEASH = 15;

let nextId = 1;
export function spawnMonster(tplId: string, level: number, x: number, z: number, pack: number, pos: Vec3, vel: Vec3, rng: Rng, ver = verDe(tplId, level)): MonsterSim {
  const t = comVer(tplId, ver);
  const stats = monsterStats(t, level);
  pos.x = x;
  pos.y = 0;
  pos.z = z;
  vel.x = vel.y = vel.z = 0;
  return {
    id: nextId++, tpl: t, level, stats, hp: stats.hpMax, pos, vel, facing: rng.range(0, Math.PI * 2),
    state: "idle", t: rng.range(0, 2), spawn: { x, z }, cd: rng.range(...t.attackCd), target: null, pack, struck: false, lastHurt: 99, deadT: 0,
  };
}

export const isAlive = (m: MonsterSim) => m.state !== "dead";
export const aggroed = (m: MonsterSim) => ["chase", "windup", "strike", "charge", "recover", "hit", "air", "down"].includes(m.state);

function setState(m: MonsterSim, s: MState) {
  m.state = s;
  m.t = 0;
  m.struck = false;
}

function faceTo(m: MonsterSim, dx: number, dz: number, dt: number, rate = 10) {
  const want = Math.atan2(dx, dz);
  let d = want - m.facing;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  m.facing += d * Math.min(1, rate * dt);
}

function moveToward(m: MonsterSim, tx: number, tz: number, speed: number, dt: number) {
  const dx = tx - m.pos.x;
  const dz = tz - m.pos.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.05) return d;
  const k = Math.min(speed * dt, d) / d;
  m.pos.x += dx * k;
  m.pos.z += dz * k;
  faceTo(m, dx, dz, dt);
  return d;
}

// chamado quando o monstro leva um golpe: empurrão, lançamento e atordoamento curto
export function knock(m: MonsterSim, dirX: number, dirZ: number, kb: number, launch: number | undefined, heavy: boolean) {
  if (!isAlive(m)) return;
  m.lastHurt = 0;
  const poise = m.tpl.behavior === "brute" && !heavy; // urso não cambaleia com golpe leve
  const k = poise ? 0.25 : m.tpl.behavior === "charger" ? 0.7 : 1;
  m.vel.x = dirX * kb * k;
  m.vel.z = dirZ * kb * k;
  if (launch && !poise) {
    m.vel.y = launch * (m.tpl.behavior === "brute" ? 0.45 : 0.85);
    setState(m, "air");
  } else if (!poise && m.state !== "air") setState(m, "hit");
  m.facing = Math.atan2(-dirX, -dirZ);
}

export function kill(m: MonsterSim) {
  setState(m, "dead");
  m.deadT = 0;
}

export function updateMonster(m: MonsterSim, dt: number, player: { x: number; z: number; alive: boolean }, rng: Rng, out: AttackEvent[]) {
  m.t += dt;
  m.lastHurt += dt;
  const t = m.tpl;
  if (m.state === "dead") {
    m.deadT += dt;
    return;
  }
  // física simples (empurrão e queda)
  m.pos.x += m.vel.x * dt;
  m.pos.z += m.vel.z * dt;
  const fr = Math.exp(-(m.pos.y > 0 ? 1.5 : 9) * dt);
  m.vel.x *= fr;
  m.vel.z *= fr;
  if (m.pos.y > 0 || m.vel.y > 0) {
    m.vel.y -= G * dt;
    m.pos.y += m.vel.y * dt;
    if (m.pos.y <= 0) {
      m.pos.y = 0;
      const hard = m.vel.y < -9;
      m.vel.y = 0;
      if (m.state === "air") setState(m, hard ? "down" : "recover");
    }
  }

  const dx = player.x - m.pos.x;
  const dz = player.z - m.pos.z;
  const dist = Math.hypot(dx, dz);
  const fromSpawn = Math.hypot(m.pos.x - m.spawn.x, m.pos.z - m.spawn.z);
  m.cd -= dt;

  switch (m.state) {
    case "idle":
    case "wander": {
      if (player.alive && dist < t.aggro) {
        setState(m, "chase");
        break;
      }
      if (m.state === "idle") {
        if (m.t > rng.range(2, 5)) {
          const a = rng.range(0, Math.PI * 2);
          const r = rng.range(1, 4);
          m.target = { x: m.spawn.x + Math.cos(a) * r, z: m.spawn.z + Math.sin(a) * r };
          setState(m, "wander");
        }
      } else if (m.target) {
        const d = moveToward(m, m.target.x, m.target.z, t.speed * 0.35, dt);
        if (d < 0.1 || m.t > 6) setState(m, "idle");
      }
      break;
    }
    case "return": {
      m.hp = Math.min(m.stats.hpMax, m.hp + m.stats.hpMax * 0.5 * dt);
      const d = moveToward(m, m.spawn.x, m.spawn.z, t.speed * 1.3, dt);
      if (d < 0.3) {
        m.hp = m.stats.hpMax;
        setState(m, "idle");
      }
      break;
    }
    case "chase": {
      if (!player.alive || fromSpawn > LEASH) {
        setState(m, "return");
        break;
      }
      if (dist > t.reach * 0.85) {
        // lobos circulam um pouco pra não virem todos na mesma linha
        let tx = player.x;
        let tz = player.z;
        if (t.behavior === "pack" && dist > 2) {
          const side = (m.id % 2 ? 1 : -1) * 0.9;
          tx += (-dz / dist) * side;
          tz += (dx / dist) * side;
        }
        moveToward(m, tx, tz, t.speed, dt);
      } else faceTo(m, dx, dz, dt);
      if (m.cd <= 0 && dist < (t.behavior === "charger" ? 5.5 : t.reach)) setState(m, "windup");
      break;
    }
    case "windup": {
      faceTo(m, dx, dz, dt, 6);
      if (m.t >= t.windup) setState(m, t.behavior === "charger" ? "charge" : "strike");
      break;
    }
    case "strike": {
      // o golpe acerta no começo do "strike" se o jogador estiver no alcance e à frente
      if (!m.struck && m.t > 0.06) {
        m.struck = true;
        const fx = Math.sin(m.facing);
        const fz = Math.cos(m.facing);
        const ahead = dist < 1e-3 ? 1 : (dx * fx + dz * fz) / dist;
        const arc = t.behavior === "brute" ? -0.2 : 0.35;
        if (player.alive && dist < t.reach + 0.35 && ahead > arc) out.push({ m, power: t.power, dirX: fx, dirZ: fz });
      }
      if (m.t > 0.35) {
        m.cd = rng.range(...t.attackCd);
        setState(m, "recover");
      }
      break;
    }
    case "charge": {
      // investida em linha reta: atropela quem estiver no caminho
      const fx = Math.sin(m.facing);
      const fz = Math.cos(m.facing);
      m.pos.x += fx * 9 * dt;
      m.pos.z += fz * 9 * dt;
      if (!m.struck && player.alive && dist < t.reach) {
        m.struck = true;
        out.push({ m, power: t.power, dirX: fx, dirZ: fz });
      }
      if (m.t > 0.55) {
        m.cd = rng.range(...t.attackCd);
        setState(m, "recover");
      }
      break;
    }
    case "recover":
      if (m.t > (t.behavior === "charger" ? 0.8 : 0.45)) setState(m, "chase");
      break;
    case "hit":
      if (m.t > 0.32) setState(m, "chase");
      break;
    case "down":
      if (m.t > 0.7) setState(m, "chase");
      break;
    case "air":
      break;
  }
}
