require("dotenv").config();
const { extractFilters } = require("../services/extractFilters");

async function main() {
  const sentence =
    process.argv.slice(2).join(" ") || "quiet room near AIIMS under 1500";
  const start = Date.now();
  try {
    const result = await extractFilters(sentence);
    console.log(result);
  } catch (err) {
    console.error("FAILED:", err.message);
  } finally {
    console.log("latency ms:", Date.now() - start);
  }
}

main();
