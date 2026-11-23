const assert = require('node:assert/strict');
const test = require('node:test');
const {
  calculateCategoryScores,
  calculateDiscScore,
  calculateSubcategoryScores,
} = require('../src/lib/assessment-scoring.ts');

test('calculates weighted subcategory percentages and category means', () => {
  const subcategories = calculateSubcategoryScores([
    { category_id: 'CAT001', subcat_id: 'SUB001', subcat_name: 'Matematika', numerator: '50', denominator: '100' },
    { category_id: 'CAT001', subcat_id: 'SUB002', subcat_name: 'Bahasa', numerator: '75', denominator: '100' },
    { category_id: 'CAT006', subcat_id: 'SUB003', subcat_name: 'Ekstrovert', numerator: '20', denominator: '40' },
  ]);

  assert.deepEqual(subcategories.map(({ score_point }) => score_point), [50, 75, 50]);
  assert.deepEqual(calculateCategoryScores(subcategories), [{ category_id: 'CAT001', score_point: 62.5 }]);
});

test('normalizes DISC percentages and corrects rounding to exactly 100', () => {
  const axes = calculateSubcategoryScores([
    { category_id: 'CAT006', subcat_id: 'D', subcat_name: 'Ekstrovert', numerator: 0, denominator: 100 },
    { category_id: 'CAT006', subcat_id: 'I', subcat_name: 'Introvert', numerator: 0, denominator: 100 },
    { category_id: 'CAT006', subcat_id: 'T', subcat_name: 'Task Oriented', numerator: 1, denominator: 100 },
    { category_id: 'CAT006', subcat_id: 'P', subcat_name: 'People Oriented', numerator: 15, denominator: 100 },
  ]);
  const disc = calculateDiscScore(axes);

  assert.ok(disc);
  assert.deepEqual(Object.values(disc), [3.13, 46.86, 46.88, 3.13]);
  assert.equal(
    disc.dominance + disc.influence + disc.steadiness + disc.conscientiousness,
    100
  );
});

test('does not fabricate a DISC profile when every unscored axis is zero', () => {
  const axes = calculateSubcategoryScores([
    { category_id: 'CAT006', subcat_id: 'D', subcat_name: 'Ekstrovert', numerator: 0, denominator: 1 },
    { category_id: 'CAT006', subcat_id: 'I', subcat_name: 'Introvert', numerator: 0, denominator: 1 },
    { category_id: 'CAT006', subcat_id: 'T', subcat_name: 'Task Oriented', numerator: 0, denominator: 1 },
    { category_id: 'CAT006', subcat_id: 'P', subcat_name: 'People Oriented', numerator: 0, denominator: 1 },
  ]);

  assert.equal(calculateDiscScore(axes), null);
});
