import data from "../../data/posters.json" with { type: "json" };

const dates = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export const posters = [...data]
  .sort((a, b) => b.date.localeCompare(a.date))
  .map((poster) => ({
    ...poster,
    dateLabel: poster.endDate
      ? dates.formatRange(new Date(poster.date), new Date(poster.endDate)).replace(/\s*–\s*/g, "–")
      : dates.format(new Date(poster.date)),
  }));
