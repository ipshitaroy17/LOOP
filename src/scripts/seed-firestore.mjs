#!/usr/bin/env node

/**
 * LOOP — Seed Cloud Firestore Project Catalogue (Idempotent)
 *
 * Reads project definitions from:
 * - supabase/seeds/01_starter_projects.sql
 * - supabase/seeds/03_expanded_catalogue.sql
 *
 * Inserts only missing documents into the `projects` collection using `slug`
 * as the Firestore document ID. Existing documents are never overwritten.
 */

import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

function loadEnvLocal() {
  const envPath = resolve(process.cwd(), '.env.local');
  if (!existsSync(envPath)) return false;

  const content = readFileSync(envPath, 'utf8');
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;

    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
  return true;
}

/**
 * Parses SQL INSERT tuples from LOOP's seed files into project objects.
 * Expected column order:
 * (slug, title, description, category, difficulty, estimated_minutes,
 *  estimated_duration, materials, skills, thumbnail_url, published)
 */
function parseSeedSqlProjects(sqlContent) {
  const projects = [];
  const insertRe = /insert\s+into\s+public\.projects\s*\([^)]+\)\s*values\s*([\s\S]*?)on\s+conflict/gi;

  let match;
  while ((match = insertRe.exec(sqlContent)) !== null) {
    const valuesBlock = match[1];
    const tuples = extractTuples(valuesBlock);
    for (const tuple of tuples) {
      const fields = parseTupleFields(tuple);
      if (fields.length !== 11) {
        throw new Error(`Expected 11 fields in SQL tuple, got ${fields.length} (${fields[0]})`);
      }

      const [
        slug,
        title,
        description,
        category,
        difficulty,
        estimatedMinutes,
        estimatedDuration,
        materials,
        skills,
        thumbnailUrl,
        published,
      ] = fields;

      projects.push({
        slug,
        title,
        description,
        category,
        difficulty,
        estimated_minutes: estimatedMinutes,
        estimated_duration: estimatedDuration,
        materials: Array.isArray(materials) ? materials : [],
        skills: Array.isArray(skills) ? skills : [],
        thumbnail_url: thumbnailUrl,
        published: Boolean(published),
      });
    }
  }

  return projects;
}

function extractTuples(block) {
  const tuples = [];
  let i = 0;
  while (i < block.length) {
    if (block[i] === '(') {
      let depth = 1;
      let inString = false;
      const start = i + 1;
      i++;
      while (i < block.length && depth > 0) {
        const ch = block[i];
        if (inString) {
          if (ch === "'" && block[i + 1] === "'") {
            i += 2;
            continue;
          }
          if (ch === "'") inString = false;
        } else {
          if (ch === "'") inString = true;
          else if (ch === '(') depth++;
          else if (ch === ')') depth--;
        }
        i++;
      }
      tuples.push(block.slice(start, i - 1));
    } else {
      i++;
    }
  }
  return tuples;
}

function parseTupleFields(tupleText) {
  const fields = [];
  let i = 0;
  const len = tupleText.length;

  const skipWs = () => {
    while (i < len && /\s/.test(tupleText[i])) i++;
  };

  const readString = () => {
    i++; // skip opening '
    let out = '';
    while (i < len) {
      if (tupleText[i] === "'" && tupleText[i + 1] === "'") {
        out += "'";
        i += 2;
      } else if (tupleText[i] === "'") {
        i++;
        return out;
      } else {
        out += tupleText[i];
        i++;
      }
    }
    return out;
  };

  while (i < len) {
    skipWs();
    if (i >= len) break;

    if (tupleText[i] === "'") {
      fields.push(readString());
    } else if (tupleText.slice(i, i + 5).toLowerCase() === 'array') {
      i += 5;
      skipWs();
      if (tupleText[i] === '[') {
        i++;
        const arr = [];
        while (i < len) {
          skipWs();
          if (tupleText[i] === ']') {
            i++;
            break;
          }
          if (tupleText[i] === "'") {
            arr.push(readString());
          } else {
            i++;
          }
          skipWs();
          if (tupleText[i] === ',') i++;
        }
        fields.push(arr);
      }
    } else {
      let token = '';
      while (i < len && tupleText[i] !== ',') {
        token += tupleText[i];
        i++;
      }
      const trimmed = token.trim().toLowerCase();
      if (trimmed === 'null') fields.push(null);
      else if (trimmed === 'true') fields.push(true);
      else if (trimmed === 'false') fields.push(false);
      else if (/^-?\d+$/.test(trimmed)) fields.push(Number(trimmed));
      else fields.push(token.trim());
    }

    skipWs();
    if (tupleText[i] === ',') i++;
  }

  return fields;
}

async function main() {
  console.log('\n========================================');
  console.log('   LOOP — Firestore Catalogue Seeder');
  console.log('========================================\n');

  if (!loadEnvLocal()) {
    console.error('Error: .env.local not found.');
    process.exit(1);
  }

  const projectId = (process.env.FIREBASE_PROJECT_ID || '').trim();
  const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL || '').trim();
  const privateKey = (process.env.FIREBASE_PRIVATE_KEY || '').trim().replace(/\\n/g, '\n');

  if (!projectId || !clientEmail || !privateKey) {
    console.error('Error: Firebase Admin credentials are missing in .env.local.');
    process.exit(1);
  }

  const app =
    getApps().find((a) => a.name === 'loop-seed') ??
    initializeApp(
      {
        credential: cert({ projectId, clientEmail, privateKey }),
      },
      'loop-seed'
    );

  const db = getFirestore(app);

  const seedFiles = [
    resolve(process.cwd(), 'supabase/seeds/01_starter_projects.sql'),
    resolve(process.cwd(), 'supabase/seeds/03_expanded_catalogue.sql'),
  ];

  const allProjects = [];
  for (const filePath of seedFiles) {
    if (!existsSync(filePath)) {
      console.error(`Missing seed file: ${filePath}`);
      process.exit(1);
    }
    const sql = readFileSync(filePath, 'utf8');
    const parsed = parseSeedSqlProjects(sql);
    allProjects.push(...parsed);
  }

  console.log(`Parsed ${allProjects.length} projects from SQL seeds.`);

  let created = 0;
  let skipped = 0;
  const now = new Date().toISOString();

  for (const project of allProjects) {
    const docRef = db.collection('projects').doc(project.slug);
    const existing = await docRef.get();

    if (existing.exists) {
      skipped++;
      continue;
    }

    await docRef.set({
      ...project,
      created_at: now,
      updated_at: now,
    });
    created++;
    console.log(`  + Created: ${project.slug} (${project.title})`);
  }

  console.log(`\nDone! Created: ${created}, Skipped (already existed): ${skipped}`);
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
