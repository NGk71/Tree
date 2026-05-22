import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const dbPath = path.join(process.cwd(), "prisma", "dev.db");
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const sql = `
PRAGMA foreign_keys=OFF;
DROP TABLE IF EXISTS AuditLog;
DROP TABLE IF EXISTS ImportIssue;
DROP TABLE IF EXISTS PersonLocation;
DROP TABLE IF EXISTS Relationship;
DROP TABLE IF EXISTS Place;
DROP TABLE IF EXISTS Person;
PRAGMA foreign_keys=ON;
CREATE TABLE Person (
  id TEXT PRIMARY KEY NOT NULL,
  surname TEXT NOT NULL DEFAULT '刘',
  givenName TEXT NOT NULL,
  displayName TEXT NOT NULL,
  generation INTEGER NOT NULL,
  generationLabel TEXT NOT NULL,
  sequenceInGeneration INTEGER,
  courtesyName TEXT,
  artName TEXT,
  gender TEXT NOT NULL DEFAULT 'male',
  birthDateText TEXT,
  deathDateText TEXT,
  ageAtDeath INTEGER,
  deathAnniversaryText TEXT,
  burialPlace TEXT,
  residence TEXT,
  biography TEXT,
  rawEntry TEXT NOT NULL,
  sourceDoc TEXT NOT NULL DEFAULT '家谱 - 2020.10.12.doc',
  confidence REAL NOT NULL DEFAULT 0.75,
  deletedAt DATETIME,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE Relationship (
  id TEXT PRIMARY KEY NOT NULL,
  fromPersonId TEXT NOT NULL,
  toPersonId TEXT NOT NULL,
  relationshipType TEXT NOT NULL,
  note TEXT,
  sourceText TEXT,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (fromPersonId) REFERENCES Person(id) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (toPersonId) REFERENCES Person(id) ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE Place (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  shortName TEXT NOT NULL,
  placeType TEXT NOT NULL DEFAULT 'residence',
  province TEXT,
  city TEXT NOT NULL,
  county TEXT,
  addressText TEXT,
  displayLevel TEXT NOT NULL DEFAULT 'city',
  longitude REAL NOT NULL,
  latitude REAL NOT NULL,
  geocodeStatus TEXT NOT NULL DEFAULT 'manual_confirmed',
  note TEXT,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE PersonLocation (
  id TEXT PRIMARY KEY NOT NULL,
  personId TEXT NOT NULL,
  placeId TEXT NOT NULL,
  locationType TEXT NOT NULL,
  startYear INTEGER,
  endYear INTEGER,
  yearText TEXT,
  isCurrent BOOLEAN NOT NULL DEFAULT false,
  sourceText TEXT,
  confidence REAL NOT NULL DEFAULT 0.65,
  note TEXT,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (personId) REFERENCES Person(id) ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY (placeId) REFERENCES Place(id) ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE ImportIssue (
  id TEXT PRIMARY KEY NOT NULL,
  lineNumber INTEGER NOT NULL,
  rawText TEXT NOT NULL,
  issueType TEXT NOT NULL,
  suggestedFix TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE AuditLog (
  id TEXT PRIMARY KEY NOT NULL,
  actorName TEXT NOT NULL DEFAULT 'local-admin',
  entityType TEXT NOT NULL,
  entityId TEXT NOT NULL,
  action TEXT NOT NULL,
  beforeJson TEXT,
  afterJson TEXT,
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX Person_generation_idx ON Person(generation);
CREATE INDEX Person_displayName_idx ON Person(displayName);
CREATE INDEX Relationship_fromPersonId_idx ON Relationship(fromPersonId);
CREATE INDEX Relationship_toPersonId_idx ON Relationship(toPersonId);
CREATE INDEX Relationship_relationshipType_idx ON Relationship(relationshipType);
CREATE UNIQUE INDEX Place_city_placeType_key ON Place(city, placeType);
CREATE INDEX Place_city_idx ON Place(city);
CREATE INDEX PersonLocation_personId_idx ON PersonLocation(personId);
CREATE INDEX PersonLocation_placeId_idx ON PersonLocation(placeId);
CREATE INDEX PersonLocation_startYear_endYear_idx ON PersonLocation(startYear, endYear);
`;

execFileSync("sqlite3", [dbPath], { input: sql });
console.log(`SQLite schema ready at ${dbPath}`);
