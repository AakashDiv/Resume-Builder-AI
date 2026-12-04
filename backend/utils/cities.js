/* Reads the city names out of a location such as "Delhi, Noida and Gurgaon". */
const SPELLINGS = [
  ["gurugram", "gurgaon", "gurgram"],
  ["noida", "nodia"],
  ["bengaluru", "bangalore"],
  ["mumbai", "bombay"],
  ["delhi", "new delhi"]
];
// A country alone would match every saved job, so it is not treated as a city.
const COUNTRIES = new Set(["india", "in", "usa", "us", "united states", "uk", "united kingdom", "canada", "uae", "remote"]);

const tidy = (value) => String(value || "").toLowerCase().replace(/\s+/g, " ").trim();
const spellingsOf = (city) => SPELLINGS.find((group) => group.includes(city)) || [city];

export function citiesOf(location) {
  const names = String(location || "")
    .split(/[,/;|&]|\band\b/i)
    .map(tidy)
    .filter((name) => name && !COUNTRIES.has(name))
    .map((name) => spellingsOf(name)[0]);
  return [...new Set(names)];
}

export function mentionsCity(jobLocation, city) {
  const place = tidy(jobLocation);
  return spellingsOf(city).some((name) => place.includes(name));
}
