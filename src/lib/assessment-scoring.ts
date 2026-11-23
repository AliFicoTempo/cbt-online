export interface ScoringInputRow {
  category_id: string;
  subcat_id: string;
  subcat_name: string;
  numerator: string | number;
  denominator: string | number;
}

export interface SubcategoryScore {
  category_id: string;
  subcat_id: string;
  subcat_name: string;
  score_point: number;
}

export interface CategoryScore {
  category_id: string;
  score_point: number;
}

export interface DiscScore {
  dominance: number;
  influence: number;
  steadiness: number;
  conscientiousness: number;
}

const DISC_AXIS_NAMES = ['ekstrovert', 'introvert', 'task oriented', 'people oriented'];

function roundToTwo(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateSubcategoryScores(rows: ScoringInputRow[]): SubcategoryScore[] {
  const seenSubcategories = new Set<string>();

  return rows.map((row) => {
    if (seenSubcategories.has(row.subcat_id)) {
      throw new Error(`Terdapat lebih dari satu hasil untuk sub-kategori ${row.subcat_id}.`);
    }
    seenSubcategories.add(row.subcat_id);

    const numerator = Number(row.numerator);
    const denominator = Number(row.denominator);
    if (
      !Number.isFinite(numerator) ||
      !Number.isFinite(denominator) ||
      denominator <= 0 ||
      numerator < 0 ||
      numerator > denominator
    ) {
      throw new Error(`Bobot jawaban sub-kategori ${row.subcat_id} tidak valid.`);
    }

    return {
      category_id: row.category_id,
      subcat_id: row.subcat_id,
      subcat_name: row.subcat_name,
      score_point: roundToTwo((numerator / denominator) * 100),
    };
  });
}

export function calculateCategoryScores(subcategories: SubcategoryScore[]): CategoryScore[] {
  const categoryScores = new Map<string, number[]>();

  for (const subcategory of subcategories) {
    if (DISC_AXIS_NAMES.includes(subcategory.subcat_name.trim().toLowerCase())) continue;

    const scores = categoryScores.get(subcategory.category_id) ?? [];
    scores.push(subcategory.score_point);
    categoryScores.set(subcategory.category_id, scores);
  }

  return Array.from(categoryScores, ([category_id, scores]) => ({
    category_id,
    score_point: roundToTwo(scores.reduce((total, score) => total + score, 0) / scores.length),
  }));
}

export function calculateDiscScore(subcategories: SubcategoryScore[]): DiscScore | null {
  const axes = new Map<string, number>();
  for (const subcategory of subcategories) {
    const name = subcategory.subcat_name.trim().toLowerCase();
    if (!DISC_AXIS_NAMES.includes(name)) continue;
    if (axes.has(name)) {
      throw new Error(`Nama sumbu DISC "${subcategory.subcat_name}" tidak unik.`);
    }
    axes.set(name, subcategory.score_point);
  }

  if (DISC_AXIS_NAMES.some((name) => !axes.has(name))) {
    throw new Error('Skor DISC tidak dapat dihitung karena data empat sumbu DISC belum lengkap.');
  }

  const extrovert = axes.get('ekstrovert')!;
  const introvert = axes.get('introvert')!;
  const taskOriented = axes.get('task oriented')!;
  const peopleOriented = axes.get('people oriented')!;
  const rawScores = [
    extrovert + taskOriented,
    extrovert + peopleOriented,
    introvert + peopleOriented,
    introvert + taskOriented,
  ];
  const rawTotal = rawScores.reduce((total, score) => total + score, 0);

  if (rawTotal <= 0) return null;

  const percentages = rawScores.map((score) => roundToTwo((score / rawTotal) * 100));
  const adjustmentIndex = rawScores.reduce(
    (largestIndex, score, index) => score > rawScores[largestIndex] ? index : largestIndex,
    0
  );
  percentages[adjustmentIndex] = roundToTwo(
    percentages[adjustmentIndex] + 100 - percentages.reduce((total, score) => total + score, 0)
  );

  return {
    dominance: percentages[0],
    influence: percentages[1],
    steadiness: percentages[2],
    conscientiousness: percentages[3],
  };
}
