/**
 * 轻量演示数据伪随机生成器（仅用于组件 example / mock，不进入公开导出）。
 *
 * 用于替代示例中对 `chance` 全量词典包的依赖（`chance` 约 470KB 源码主要是内置词典），
 * 保持示例 `Info.exampleProps` 的同步数据结构与格式约束（GUID、IPv4、年龄区间、日期等）不变。
 */

const WORDS = [
  "alpha", "bridge", "cloud", "delta", "ember", "forest", "globe", "harbor",
  "island", "jungle", "kernel", "lunar", "meadow", "nova", "ocean", "prism",
  "quartz", "river", "stone", "terra", "urban", "valley", "willow", "zenith",
];

const FIRST_NAMES = [
  "James", "Mary", "Robert", "Patricia", "John", "Jennifer", "Michael", "Linda",
  "David", "Elizabeth", "William", "Barbara", "Richard", "Susan", "Joseph", "Jessica",
];

const LAST_NAMES = [
  "Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis",
  "Rodriguez", "Martinez", "Hernandez", "Lopez", "Wilson", "Anderson", "Thomas", "Taylor",
];

const CITIES = [
  "Beijing", "Shanghai", "Shenzhen", "Hangzhou", "London", "Paris", "Tokyo", "Berlin",
  "New York", "Singapore", "Sydney", "Toronto", "Madrid", "Rome", "Vienna", "Seattle",
];

const COUNTRIES = [
  "China", "United States", "United Kingdom", "Germany", "France", "Japan", "Canada",
  "Australia", "Singapore", "Brazil", "India", "Italy", "Spain", "Netherlands",
];

const STREETS = [
  "Main Street", "High Street", "Oak Avenue", "Maple Road", "Cedar Lane", "Park Avenue",
  "Lake Road", "River Street", "Elm Street", "Sunset Boulevard",
];

const ANIMALS = [
  "Golden Retriever", "Tiger", "Bald Eagle", "Giant Panda", "Dolphin", "Red Fox",
  "Koala", "Penguin", "Owl", "Elephant",
];

const COMPANIES = [
  "Acme Corp", "Globex", "Initech", "Umbrella Labs", "Stark Industries", "Wayne Enterprises",
  "Wonka Industries", "Cyberdyne", "Hooli", "Pied Piper",
];

const HEX = "0123456789abcdef";
const ALPHABET = "abcdefghijklmnopqrstuvwxyz";

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

export interface LightChance {
  guid(): string;
  string(): string;
  word(): string;
  sentence(options?: { words?: number }): string;
  name(): string;
  age(options?: { min?: number; max?: number }): number;
  birthday(): Date;
  city(): string;
  country(options?: { full?: boolean }): string;
  address(): string;
  street(): string;
  ip(): string;
  animal(): string;
  company(): string;
}

export function createLightChance(): LightChance {
  return {
    guid() {
      const hex = (n: number) => Array.from({ length: n }, () => HEX[randInt(0, 15)]).join("");
      return `${hex(8)}-${hex(4)}-4${hex(3)}-${(parseInt(HEX[randInt(8, 11)], 16)).toString(16)}${hex(3)}-${hex(12)}`;
    },
    string() {
      return Array.from({ length: 8 }, () => ALPHABET[randInt(0, 25)]).join("");
    },
    word() {
      return pick(WORDS);
    },
    sentence(options) {
      const n = options?.words ?? randInt(6, 10);
      const words = Array.from({ length: n }, () => pick(WORDS));
      const first = words[0].charAt(0).toUpperCase() + words[0].slice(1);
      return [first, ...words.slice(1)].join(" ") + ".";
    },
    name() {
      return `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
    },
    age(options) {
      return randInt(options?.min ?? 18, options?.max ?? 65);
    },
    birthday() {
      const now = Date.now();
      const span = 365.25 * 24 * 3600 * 1000;
      const years = randInt(18, 70);
      return new Date(now - years * span - randInt(0, 364) * 24 * 3600 * 1000);
    },
    city() {
      return pick(CITIES);
    },
    country(_options) {
      return pick(COUNTRIES);
    },
    address() {
      return `${randInt(1, 9999)} ${pick(STREETS)}`;
    },
    street() {
      return pick(STREETS);
    },
    ip() {
      return `${randInt(1, 254)}.${randInt(0, 255)}.${randInt(0, 255)}.${randInt(1, 254)}`;
    },
    animal() {
      return pick(ANIMALS);
    },
    company() {
      return pick(COMPANIES);
    },
  };
}
