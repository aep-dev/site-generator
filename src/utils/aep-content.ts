/**
 * Utility functions for fetching AEP content from different editions.
 */

import fs from "fs";
import path from "path";

export interface Edition {
  name: string;
  folder: string;
}

export interface AEPContent {
  raw: string;
  frontmatter: Record<string, any>;
  body: string;
}

function getEditionDir(
  edition: Edition,
  basePath: string = process.cwd(),
): string {
  if (edition.folder === ".") {
    return path.join(basePath, "src", "content", "docs");
  }
  return path.join(basePath, "src", "content", "docs", edition.folder);
}

/**
 * Fetches the raw MDX content for an AEP from a specific edition.
 */
export async function getAEPContent(
  aepId: string,
  edition: Edition,
): Promise<AEPContent | null> {
  if (!/^\d+$/.test(aepId)) {
    return null;
  }

  try {
    const filePath = path.join(getEditionDir(edition), `${aepId}.mdx`);

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return null;
    }

    // Read the file
    const raw = fs.readFileSync(filePath, "utf-8");

    // Parse frontmatter (simple extraction)
    const { frontmatter, body } = parseMDX(raw);

    return { raw, frontmatter, body };
  } catch (error) {
    console.error(
      `Error fetching AEP ${aepId} from edition ${edition.name}:`,
      error,
    );
    return null;
  }
}

/**
 * Simple frontmatter parser for MDX files.
 */
function parseMDX(content: string): {
  frontmatter: Record<string, any>;
  body: string;
} {
  const frontmatterRegex = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/;
  const match = content.match(frontmatterRegex);

  if (!match) {
    return { frontmatter: {}, body: content };
  }

  const frontmatterText = match[1];
  const body = match[2];

  // Parse YAML-like frontmatter (simple key-value pairs)
  const frontmatter: Record<string, any> = {};
  const lines = frontmatterText.split("\n");

  for (const line of lines) {
    const colonIndex = line.indexOf(":");
    if (colonIndex > 0) {
      const key = line.substring(0, colonIndex).trim();
      let value = line.substring(colonIndex + 1).trim();

      // Remove quotes if present
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.substring(1, value.length - 1);
      }

      frontmatter[key] = value;
    }
  }

  return { frontmatter, body };
}

/**
 * Checks if an AEP exists in a given edition.
 */
export async function aepExistsInEdition(
  aepId: string,
  edition: Edition,
): Promise<boolean> {
  if (!/^\d+$/.test(aepId)) {
    return false;
  }
  const filePath = path.join(getEditionDir(edition), `${aepId}.mdx`);
  return fs.existsSync(filePath);
}

/**
 * Gets the list of editions where an AEP exists.
 */
export async function getAEPEditions(
  aepId: string,
  allEditions: Edition[],
): Promise<Edition[]> {
  const availableEditions: Edition[] = [];

  for (const edition of allEditions) {
    if (await aepExistsInEdition(aepId, edition)) {
      availableEditions.push(edition);
    }
  }

  return availableEditions;
}

/**
 * Returns all numeric AEP IDs that exist in at least two editions.
 */
export async function getAllComparableAEPIds(
  allEditions: Edition[],
): Promise<string[]> {
  const editionCounts = new Map<string, number>();

  for (const edition of allEditions) {
    const dir = getEditionDir(edition);
    if (!fs.existsSync(dir)) continue;

    for (const entry of fs.readdirSync(dir)) {
      const match = entry.match(/^(\d+)\.mdx$/);
      if (match) {
        const aepId = match[1];
        editionCounts.set(aepId, (editionCounts.get(aepId) ?? 0) + 1);
      }
    }
  }

  return Array.from(editionCounts.entries())
    .filter(([, count]) => count >= 2)
    .map(([aepId]) => aepId)
    .sort((a, b) => Number(a) - Number(b));
}
