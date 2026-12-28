/**
 * Utility functions for computing and working with diffs between text content.
 */

export type DiffLineType = "unchanged" | "added" | "removed";

export interface DiffLine {
  type: DiffLineType;
  oldLineNum?: number;
  newLineNum?: number;
  oldContent?: string;
  newContent?: string;
}

/**
 * Computes a line-by-line diff between two strings using an LCS DP table.
 */
export function computeDiff(oldText: string, newText: string): DiffLine[] {
  const oldLines = oldText === "" ? [] : oldText.split("\n");
  const newLines = newText === "" ? [] : newText.split("\n");

  const m = oldLines.length;
  const n = newLines.length;

  // DP table for LCS lengths
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array<number>(n + 1).fill(0),
  );

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (oldLines[i - 1] === newLines[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  // Reconstruct the diff directly from the DP table
  const result: DiffLine[] = [];
  let i = m;
  let j = n;

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && oldLines[i - 1] === newLines[j - 1]) {
      result.push({
        type: "unchanged",
        oldLineNum: i,
        newLineNum: j,
        oldContent: oldLines[i - 1],
        newContent: newLines[j - 1],
      });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      result.push({
        type: "added",
        newLineNum: j,
        newContent: newLines[j - 1],
      });
      j--;
    } else {
      result.push({
        type: "removed",
        oldLineNum: i,
        oldContent: oldLines[i - 1],
      });
      i--;
    }
  }

  result.reverse();
  return result;
}

/**
 * Generates a summary of changes from diff lines.
 */
export function getDiffSummary(diffLines: DiffLine[]): {
  additions: number;
  deletions: number;
  unchanged: number;
} {
  let additions = 0;
  let deletions = 0;
  let unchanged = 0;

  for (const line of diffLines) {
    switch (line.type) {
      case "added":
        additions++;
        break;
      case "removed":
        deletions++;
        break;
      case "unchanged":
        unchanged++;
        break;
    }
  }

  return { additions, deletions, unchanged };
}
