function logAiSearch(entry) {
  console.log(
    JSON.stringify({
      event: "ai_search",
      time: new Date().toISOString(),
      ...entry,
    }),
  );
}

module.exports = { logAiSearch };
