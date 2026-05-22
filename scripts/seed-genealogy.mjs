import { PrismaClient } from "@prisma/client";
import fs from "node:fs";
import path from "node:path";

const prisma = new PrismaClient();
const root = process.cwd();
const textPath = path.join(root, "extracted", "genealogy.txt");

const generationMap = new Map([
  ["始祖", 1],
  ["一世", 1],
  ["二世", 2],
  ["三世", 3],
  ["四世", 4],
  ["五世", 5],
  ["六世", 6],
  ["七世", 7],
  ["八世", 8],
  ["九世", 9],
  ["十世", 10],
  ["十一世", 11],
  ["十二世", 12],
  ["十三世", 13],
  ["十四世", 14],
  ["十五世", 15],
  ["十六世", 16]
]);

const generationPattern =
  /^(始祖|十六世|十五世|十四世|十三世|十二世|十一世|十世|九世|八世|七世|六世|五世|四世|三世|二世|一世)(\d*)[:：](.+)$/;

const nameAliases = new Map([
  ["祯", "桢"],
  ["綖璟", "綖燝"],
  ["纮熙", "綋熙"],
  ["钻煌", "缵煌"],
  ["继炝", "继纶"],
  ["维燀", "维焯"],
  ["绂焜", "绂焜"],
  ["钜锟", "钜琨"],
  ["钜鍠", "钜璜"],
  ["铨琪", "铨琦"],
  ["铨钜", "铨琚"],
  ["铨鉴", "铨临"]
]);

const cityCatalog = [
  { keys: ["青岛"], city: "青岛", province: "山东省", longitude: 120.3826, latitude: 36.0671 },
  { keys: ["诸城", "逄戈庄", "昌城", "槎河", "东大宋", "张戈庄", "西旺庄", "魏家沟", "白家庄"], city: "诸城", province: "山东省", longitude: 119.4101, latitude: 35.9966 },
  { keys: ["砀山", "大刘庄"], city: "砀山", province: "安徽省", longitude: 116.3661, latitude: 34.4426 },
  { keys: ["北京", "顺天"], city: "北京", province: "北京市", longitude: 116.4074, latitude: 39.9042 },
  { keys: ["南京"], city: "南京", province: "江苏省", longitude: 118.7969, latitude: 32.0603 },
  { keys: ["徐州"], city: "徐州", province: "江苏省", longitude: 117.2841, latitude: 34.2058 },
  { keys: ["任丘"], city: "任丘", province: "河北省", longitude: 116.1068, latitude: 38.7065 },
  { keys: ["潍坊"], city: "潍坊", province: "山东省", longitude: 119.1618, latitude: 36.7069 },
  { keys: ["台北"], city: "台北", province: "台湾省", longitude: 121.5654, latitude: 25.033 },
  { keys: ["东北"], city: "东北", province: "中国", longitude: 123.4291, latitude: 41.8057 },
  { keys: ["南美洲"], city: "南美洲", province: "海外", longitude: -58.3816, latitude: -34.6037 },
  { keys: ["上海"], city: "上海", province: "上海市", longitude: 121.4737, latitude: 31.2304 },
  { keys: ["济南"], city: "济南", province: "山东省", longitude: 117.1201, latitude: 36.6512 },
  { keys: ["西安"], city: "西安", province: "陕西省", longitude: 108.9402, latitude: 34.3416 }
];

function normalizeName(value) {
  return value
    .replace(/\s+/g, "")
    .replace(/[，,。；;：:].*$/, "")
    .replace(/[()（）].*?[)）]/g, "")
    .replace(/[（(].*$/, "")
    .replace(/^(讳|孤|后|之子|出嗣|嗣子)/, "")
    .replace(/(公后|祖后|族后|后|孤|之子|出嗣|嗣后|下)$/g, "")
    .trim();
}

function canonicalName(name) {
  return nameAliases.get(name) ?? name;
}

function extractName(rest) {
  const cleaned = rest.replace(/[（(][^）)]*[）)]/g, " ");
  const first = cleaned.split("。")[0].trim();
  const beforeField = first.split(/字[:：]|号[:：]|妻|娶|年|享年|无后|早亡/)[0].trim();
  const tokens = beforeField.split(/\s+/).filter(Boolean);
  const candidate = tokens[tokens.length - 1] ?? beforeField;
  return normalizeName(candidate);
}

function extractField(raw, label) {
  const match = raw.match(new RegExp(`${label}[:：]([^。；;,，]+)`));
  return match?.[1]?.trim() ?? null;
}

function extractAge(raw) {
  const match = raw.match(/(?:享年|年)([一二三四五六七八九十百\d]+)岁/);
  if (!match) return null;
  if (/^\d+$/.test(match[1])) return Number(match[1]);
  return chineseNumberToInt(match[1]);
}

function chineseNumberToInt(text) {
  const digits = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
  if (text === "十") return 10;
  if (text.includes("百")) return null;
  const tenIndex = text.indexOf("十");
  if (tenIndex >= 0) {
    const tens = tenIndex === 0 ? 1 : digits[text[tenIndex - 1]];
    const ones = tenIndex === text.length - 1 ? 0 : digits[text[tenIndex + 1]];
    return tens * 10 + ones;
  }
  return digits[text] ?? null;
}

function extractChildren(raw) {
  const results = [];
  const patterns = [
    /子[一二三四五六七八九十\d]*人?[:：,，]([^。]+)/g,
    /子[一二三四五六七八九十\d]+([^：:，,。；;][^。]*)/g,
    /子[一二三四五六七八九十\d]+[:：,，]([^。]+)/g,
    /一子[:：,，]?([^。]+)/g,
    /嗣子[:：]([^。]+)/g,
    /养子[:：]([^。]+)/g
  ];
  for (const pattern of patterns) {
    for (const match of raw.matchAll(pattern)) {
      const segment = match[1]
        .replace(/[()（）].*?[)）]/g, "")
        .replace(/女.*$/, "")
        .replace(/出嗣.*$/, "")
        .replace(/嗣.*$/, "")
        .replace(/早亡.*$/, "")
        .replace(/[（(].*$/, "");
      for (const part of segment.split(/[、,，。；;]/)) {
        const name = normalizeName(part);
        if (name && name.length <= 4 && !/[人后女子娶葬年]/.test(name)) results.push(name);
      }
    }
  }
  return [...new Set(results)];
}

function extractParentHints(raw, currentName) {
  const hints = [];
  const withoutNotes = raw.replace(/[()（）].*?[)）]/g, " ");
  for (const match of withoutNotes.matchAll(/([\p{Script=Han}]{1,6})孤(?:后)?\s*([\p{Script=Han}]{1,6})/gu)) {
    const parent = normalizeName(match[1]);
    const child = normalizeName(match[2]);
    if (parent && child && child === currentName) hints.push({ parent, type: "biological_parent", source: match[0] });
  }
  for (const match of withoutNotes.matchAll(/([\p{Script=Han}]{1,6})之子\s*([\p{Script=Han}]{1,6})/gu)) {
    const parent = normalizeName(match[1]);
    const child = normalizeName(match[2]);
    if (parent && child && child === currentName) hints.push({ parent, type: "biological_parent", source: match[0] });
  }
  return hints;
}

function inferPlaces(raw) {
  const places = [];
  for (const city of cityCatalog) {
    if (city.keys.some((key) => raw.includes(key))) places.push(city);
  }
  return places;
}

function inferYear(raw) {
  const match = raw.match(/(19\d{2}|20\d{2}|18\d{2})年/);
  return match ? Number(match[1]) : null;
}

function parseEntries() {
  const lines = fs.readFileSync(textPath, "utf8").split(/\r?\n/);
  return lines.flatMap((line, index) => {
    const trimmed = line.trim();
    const match = trimmed.match(generationPattern);
    if (!match) return [];
    if (!trimmed.includes("：") && !trimmed.includes(":")) return [];
    const [, label, seq, rest] = match;
    if (!rest.includes("。")) return [];
    const givenName = extractName(rest);
    if (!givenName) return [];
    return [
      {
        lineNumber: index + 1,
        rawEntry: trimmed,
        generationLabel: label === "始祖" ? "一世" : label,
        generation: generationMap.get(label),
        sequenceInGeneration: seq ? Number(seq) : null,
        givenName,
        displayName: `刘${givenName}`,
        courtesyName: extractField(rest, "字"),
        artName: extractField(rest, "号"),
        ageAtDeath: extractAge(rest),
        deathAnniversaryText: extractField(rest, "忌"),
        burialPlace: rest.match(/葬([^。]+)/)?.[1]?.trim() ?? null,
        residence: rest.match(/(?:居|现居|家居)([^。]+)/)?.[1]?.trim() ?? null,
        biography: rest,
        children: extractChildren(rest),
        parentHints: extractParentHints(rest, givenName),
        places: inferPlaces(rest),
        year: inferYear(rest)
      }
    ];
  });
}

async function main() {
  if (!fs.existsSync(textPath)) {
    throw new Error(`Missing ${textPath}. Run text extraction first.`);
  }

  await prisma.auditLog.deleteMany();
  await prisma.importIssue.deleteMany();
  await prisma.personLocation.deleteMany();
  await prisma.relationship.deleteMany();
  await prisma.place.deleteMany();
  await prisma.person.deleteMany();

  const entries = parseEntries();
  const created = [];
  for (const entry of entries) {
    const person = await prisma.person.create({
      data: {
        givenName: entry.givenName,
        displayName: entry.displayName,
        generation: entry.generation,
        generationLabel: entry.generationLabel,
        sequenceInGeneration: entry.sequenceInGeneration,
        courtesyName: entry.courtesyName,
        artName: entry.artName,
        ageAtDeath: entry.ageAtDeath,
        deathAnniversaryText: entry.deathAnniversaryText,
        burialPlace: entry.burialPlace,
        residence: entry.residence,
        biography: entry.biography,
        rawEntry: entry.rawEntry,
        confidence: entry.rawEntry.includes("（") ? 0.6 : 0.78
      }
    });
    created.push({ ...entry, id: person.id });
  }

  const byGenerationName = new Map();
  for (const entry of created) {
    const key = `${entry.generation}:${entry.givenName}`;
    const values = byGenerationName.get(key) ?? [];
    values.push(entry);
    byGenerationName.set(key, values);
  }

  const relationshipKeys = new Set();
  async function createRelationship(from, to, relationshipType, sourceText) {
    const key = `${from.id}:${to.id}:${relationshipType}`;
    if (relationshipKeys.has(key)) return;
    relationshipKeys.add(key);
    await prisma.relationship.create({
      data: {
        fromPersonId: from.id,
        toPersonId: to.id,
        relationshipType,
        sourceText
      }
    });
  }

  for (const entry of created) {
    for (const childName of entry.children) {
      const candidates =
        byGenerationName.get(`${entry.generation + 1}:${childName}`) ??
        byGenerationName.get(`${entry.generation + 1}:${canonicalName(childName)}`) ??
        [];
      if (candidates.length === 1) {
        await createRelationship(
          entry,
          candidates[0],
          entry.rawEntry.includes("嗣子") ? "heir_parent" : "biological_parent",
          `子：${childName}`
        );
      } else {
        await prisma.importIssue.create({
          data: {
            lineNumber: entry.lineNumber,
            rawText: entry.rawEntry,
            issueType: candidates.length > 1 ? "ambiguous_child" : "unmatched_child",
            suggestedFix: childName
          }
        });
      }
    }
  }

  for (const entry of created) {
    for (const hint of entry.parentHints) {
      const candidates =
        byGenerationName.get(`${entry.generation - 1}:${hint.parent}`) ??
        byGenerationName.get(`${entry.generation - 1}:${canonicalName(hint.parent)}`) ??
        [];
      if (candidates.length === 1) {
        await createRelationship(candidates[0], entry, hint.type, hint.source);
      } else {
        await prisma.importIssue.create({
          data: {
            lineNumber: entry.lineNumber,
            rawText: entry.rawEntry,
            issueType: candidates.length > 1 ? "ambiguous_parent_hint" : "unmatched_parent_hint",
            suggestedFix: hint.parent
          }
        });
      }
    }
  }

  for (const entry of created) {
    for (const placeInfo of entry.places) {
      const place = await prisma.place.upsert({
        where: { city_placeType: { city: placeInfo.city, placeType: "residence" } },
        update: {},
        create: {
          name: `${placeInfo.province}${placeInfo.city}`,
          shortName: placeInfo.city,
          city: placeInfo.city,
          province: placeInfo.province,
          longitude: placeInfo.longitude,
          latitude: placeInfo.latitude,
          addressText: placeInfo.keys.join("、")
        }
      });
      const isCurrent = /现居|家居|居/.test(entry.rawEntry) && entry.generation >= 13;
      await prisma.personLocation.create({
        data: {
          personId: entry.id,
          placeId: place.id,
          locationType: isCurrent ? "current_residence" : "residence",
          startYear: entry.year,
          endYear: isCurrent ? 2026 : null,
          yearText: entry.year ? `${entry.year}年` : null,
          isCurrent,
          sourceText: entry.rawEntry
        }
      });
    }
  }

  console.log(`Seeded ${created.length} people.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
