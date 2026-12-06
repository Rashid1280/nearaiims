require("dotenv").config();
const { isDeepStrictEqual } = require("node:util");
const { extractFilters } = require("../services/extractFilters");
const { validateFilters } = require("../services/validateFilters");
const cases = require("../tests/aiCases");

const PAUSE_MS = 4000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// keep only the keys that exist; compare location ignoring case
function normalize(filters) {
  const out = {};
  if (filters.location) out.location = filters.location.toLowerCase();
  if (filters.propertyType) out.propertyType = filters.propertyType;
  if (filters.minPrice !== undefined) out.minPrice = filters.minPrice;
  if (filters.maxPrice !== undefined) out.maxPrice = filters.maxPrice;
  return out;
}

function sameFilters(actual, expected) {
  return isDeepStrictEqual(normalize(actual), normalize(expected));
}

async function main() {
  let answered = 0;
  let correct = 0;
  const wrong = [];
  const noAnswer = [];

  for (const testCase of cases) {
    try {
      const { raw } = await extractFilters(testCase.sentence);
      const { filters } = validateFilters(raw);
      answered++;
      if (sameFilters(filters, testCase.expected)) {
        correct++;
      } else {
        wrong.push({
          sentence: testCase.sentence,
          expected: normalize(testCase.expected),
          actual: normalize(filters),
        });
      }
    } catch (err) {
      noAnswer.push(`${testCase.sentence}  [${err.message.slice(0, 50)}]`);
    }
    await sleep(PAUSE_MS);
  }

  console.log(`\nAnswered: ${answered} of ${cases.length}`);
  console.log(`Correct:  ${correct} of ${answered} answered`);
  if (answered > 0) {
    console.log(`Accuracy: ${Math.round((correct / answered) * 100)}%`);
  }

  for (const item of wrong) {
    console.log("\nWRONG:", item.sentence);
    console.log("  expected:", JSON.stringify(item.expected));
    console.log("  actual:  ", JSON.stringify(item.actual));
  }
  for (const line of noAnswer) console.log("\nNO ANSWER:", line);
}

main();
