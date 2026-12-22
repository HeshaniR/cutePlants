import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const SKILLS_DIR = path.join(ROOT, '.agents', 'skills');
const EXPECTED_SKILLS = [
  'release-check',
  'deploy-pwa',
  'nursery-accounting',
  'pwa-mobile-ux',
];

function parseFrontmatter(md) {
  const match = md.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  const block = match[1];
  const nameMatch = block.match(/^name:\s*(.+)$/m);
  const descBlockMatch = block.match(/^description:\s*>-?\r?\n((?:[ \t]+.+(?:\r?\n|$))+)/m);
  const descInlineMatch = block.match(/^description:\s*(?!>)(.+)$/m);
  const description = descBlockMatch
    ? descBlockMatch[1]
        .split(/\r?\n/)
        .map((l) => l.trim())
        .join(' ')
        .trim()
    : descInlineMatch?.[1]?.trim();

  return {
    name: nameMatch?.[1]?.trim(),
    description,
  };
}

describe('Workspace Skills, Triggers & Evals Integrity', () => {
  it('contains all 4 CutePlants workspace skills under .agents/skills/', () => {
    const entries = fs
      .readdirSync(SKILLS_DIR, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name);

    for (const skill of EXPECTED_SKILLS) {
      expect(entries).toContain(skill);
    }
  });

  it('validates SKILL.md frontmatter, positive/negative trigger guidance, and relative links', () => {
    for (const skill of EXPECTED_SKILLS) {
      const skillDir = path.join(SKILLS_DIR, skill);
      const skillMdPath = path.join(skillDir, 'SKILL.md');
      expect(fs.existsSync(skillMdPath), `Missing ${skill}/SKILL.md`).toBe(true);

      const content = fs.readFileSync(skillMdPath, 'utf8');
      const fm = parseFrontmatter(content);

      expect(fm.name).toBe(skill);
      expect(fm.name).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(fm.description).toBeTruthy();
      expect(fm.description.length).toBeGreaterThan(80);
      // Description must clearly specify both WHEN to trigger and WHEN NOT to trigger
      expect(fm.description).toMatch(/use this skill/i);
      expect(fm.description).toMatch(/do not use/i);

      // Verify every relative link inside SKILL.md resolves on disk
      const linkMatches = [...content.matchAll(/\]\((\.\/[^)]+)\)/g)];
      expect(linkMatches.length).toBeGreaterThanOrEqual(2);
      for (const m of linkMatches) {
        const target = path.resolve(skillDir, m[1]);
        expect(fs.existsSync(target), `Broken link ${m[1]} in ${skill}/SKILL.md`).toBe(true);
      }
    }
  });

  it('validates trigger eval suites (positive + negative cases, no colliding positive prompts)', () => {
    const seenPositivePrompts = new Set();

    for (const skill of EXPECTED_SKILLS) {
      const triggersPath = path.join(SKILLS_DIR, skill, 'evals', 'triggers.json');
      expect(fs.existsSync(triggersPath), `Missing triggers.json for ${skill}`).toBe(true);

      const data = JSON.parse(fs.readFileSync(triggersPath, 'utf8'));
      expect(data.skill).toBe(skill);

      const positives = data.cases.filter((c) => c.should_trigger === true);
      const negatives = data.cases.filter((c) => c.should_trigger === false);

      expect(positives.length).toBeGreaterThanOrEqual(5);
      expect(negatives.length).toBeGreaterThanOrEqual(5);

      const ids = new Set();
      for (const c of data.cases) {
        expect(ids.has(c.id), `Duplicate trigger case id ${c.id}`).toBe(false);
        ids.add(c.id);
        expect(c.prompt.trim().length).toBeGreaterThan(10);
        expect(c.rationale.trim().length).toBeGreaterThan(5);

        if (c.should_trigger) {
          const norm = c.prompt.trim().toLowerCase();
          expect(seenPositivePrompts.has(norm), `Duplicate positive prompt: ${norm}`).toBe(false);
          seenPositivePrompts.add(norm);
        }
      }
    }
  });

  it('validates behavioral eval rubrics for every skill', () => {
    for (const skill of EXPECTED_SKILLS) {
      const evalsPath = path.join(SKILLS_DIR, skill, 'evals', 'evals.json');
      expect(fs.existsSync(evalsPath), `Missing evals.json for ${skill}`).toBe(true);

      const data = JSON.parse(fs.readFileSync(evalsPath, 'utf8'));
      expect(data.skill).toBe(skill);
      expect(data.evals.length).toBeGreaterThanOrEqual(2);
      for (const ev of data.evals) {
        expect(ev.prompt.trim().length).toBeGreaterThan(15);
        expect(ev.expected_steps.length).toBeGreaterThanOrEqual(1);
        expect(ev.assertions.length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('runs release-check verify-release.mjs script cleanly against dist/', () => {
    const script = path.join(SKILLS_DIR, 'release-check', 'scripts', 'verify-release.mjs');
    const output = execFileSync(process.execPath, [script], { cwd: ROOT, encoding: 'utf8' });
    expect(output).toContain('All release artifact checks PASSED.');
  });

  it('runs deploy-pwa bump-sw-cache.mjs in --dry-run mode without altering public/sw.js', () => {
    const swPath = path.join(ROOT, 'public', 'sw.js');
    const before = fs.readFileSync(swPath, 'utf8');
    const script = path.join(SKILLS_DIR, 'deploy-pwa', 'scripts', 'bump-sw-cache.mjs');
    const output = execFileSync(process.execPath, [script, '--dry-run'], {
      cwd: ROOT,
      encoding: 'utf8',
    });
    const after = fs.readFileSync(swPath, 'utf8');

    expect(output).toContain('[dry-run] Would bump CACHE_NAME:');
    expect(after).toBe(before);
  });
});
