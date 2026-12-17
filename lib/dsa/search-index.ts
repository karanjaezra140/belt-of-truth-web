// Inverted index with a sorted vocabulary.
//
// Build: O(T log T) for T distinct words. Query: each typed word is found by
// binary search, O(log T), then only words sharing that prefix are walked.
// Runs in the visitor's browser, so typing never waits on the network.

export type SearchDoc = {
  title: string;
  text: string;
  href: string;
  kind: "Page" | "Book" | "Product" | "Story" | "Program";
};

const TITLE_WEIGHT = 5;
const TEXT_WEIGHT = 1;

export function tokenize(input: string): string[] {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 1);
}

function lowerBound(sorted: readonly string[], target: string): number {
  let low = 0;
  let high = sorted.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (sorted[mid] < target) low = mid + 1;
    else high = mid;
  }
  return low;
}

export class SearchIndex {
  private readonly docs: readonly SearchDoc[];
  private readonly postings = new Map<string, Map<number, number>>();
  private readonly vocabulary: string[];

  constructor(docs: readonly SearchDoc[]) {
    this.docs = docs;
    docs.forEach((doc, id) => {
      this.add(doc.title, id, TITLE_WEIGHT);
      this.add(doc.text, id, TEXT_WEIGHT);
    });
    this.vocabulary = [...this.postings.keys()].sort();
  }

  private add(text: string, id: number, weight: number) {
    for (const word of tokenize(text)) {
      let posting = this.postings.get(word);
      if (!posting) this.postings.set(word, (posting = new Map()));
      posting.set(id, (posting.get(id) ?? 0) + weight);
    }
  }

  /** Every typed word must match (as a prefix); best matches first. */
  search(query: string, limit = 8): SearchDoc[] {
    const words = tokenize(query);
    if (words.length === 0) return [];

    let scores: Map<number, number> | null = null;
    for (const word of words) {
      const matches = new Map<number, number>();
      for (
        let i = lowerBound(this.vocabulary, word);
        i < this.vocabulary.length && this.vocabulary[i].startsWith(word);
        i++
      ) {
        const exact = this.vocabulary[i] === word ? 2 : 1;
        for (const [id, weight] of this.postings.get(this.vocabulary[i])!) {
          matches.set(id, (matches.get(id) ?? 0) + weight * exact);
        }
      }
      if (scores === null) {
        scores = matches;
      } else {
        const combined = new Map<number, number>();
        for (const [id, score] of scores as Map<number, number>) {
          const other = matches.get(id);
          if (other !== undefined) combined.set(id, score + other);
        }
        scores = combined;
      }
    }

    return [...scores!]
      .sort((a, b) => b[1] - a[1] || a[0] - b[0])
      .slice(0, limit)
      .map(([id]) => this.docs[id]);
  }
}
