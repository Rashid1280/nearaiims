// "₹1,800" – Indian digit grouping, used for every price on the site
export function formatINR(amount) {
  return `₹${Number(amount).toLocaleString("en-IN")}`;
}

// 1.2 -> "1.2", 3 -> "3" (never "3.0")
export function formatKm(km) {
  return Number(km).toLocaleString("en-IN", { maximumFractionDigits: 1 });
}
