import React, { useState, useEffect, useMemo } from "react";
import "./App.css";
import GoogleChart from "./GoogleChart.jsx";
import blueBizLogo from "./assets/blue-biz-lanka-logo.jpg";
import balayaImg from "./assets/balaya.png";
import kelawallaImg from "./assets/kelawalla.jpg";
import thalapathImg from "./assets/thalapath.jpg";
import salayaImg from "./assets/salaya.png";
import sawaraImg from "./assets/sawara.jpg";
import prawnsImg from "./assets/prawns.png";

const KEY = "fishPricesV1";
const DEFAULT_IMGS = {
  balaya: balayaImg,
  kelawalla: kelawallaImg,
  thalapath: thalapathImg,
  salaya: salayaImg,
  sawara: sawaraImg,
  prawns: prawnsImg,
};
const defaultImgFor = (name) =>
  DEFAULT_IMGS[(name || "").trim().toLowerCase()] || null;

const dk = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const shiftDate = (base, offset) => {
  const [y, m, d] = base.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + offset);
  const p = (n) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`;
};

const daysBetween = (from, to) => {
  if (!from || !to) return [];
  const start = from <= to ? from : to;
  const end = from <= to ? to : from;
  const list = [];
  let cur = end;
  for (let i = 0; i < 60; i++) {
    list.push(cur);
    if (cur === start) break;
    cur = shiftDate(cur, -1);
  }
  return list;
};

const fmt = (k) => {
  const [y, m, d] = k.split("-");
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
  });
};

const fmtWithYear = (k) => {
  const [y, m, d] = k.split("-");
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const fmtFull = (k) => {
  const [y, m, d] = k.split("-");
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", {
    weekday: "long",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const weekdayShort = (k) => {
  const [y, m, d] = k.split("-");
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", {
    weekday: "short",
  });
};

const CENTER_COLORS = [
  "#10b981",
  "#3b82f6",
  "#8b5cf6",
  "#f59e0b",
  "#ec4899",
  "#06b6d4",
];

const FISH_COLORS = [
  "#0b6e99",
  "#10b981",
  "#f59e0b",
  "#ec4899",
  "#8b5cf6",
  "#ef4444",
  "#06b6d4",
  "#6366f1",
  "#84cc16",
  "#f97316",
];

const centerColor = (name, centers) => {
  const idx = centers.indexOf(name);
  return CENTER_COLORS[(idx >= 0 ? idx : 0) % CENTER_COLORS.length];
};

const avgNums = (vals) => {
  const valid = vals.filter((v) => typeof v === "number" && v > 0);
  if (!valid.length) return null;
  return Math.round(valid.reduce((sum, v) => sum + v, 0) / valid.length);
};

const FISH = [
  ["Balaya", "🐟", 1100],
  ["Kelawalla", "🐠", 1500],
  ["Thalapath", "🐟", 1800],
  ["Paraw", "🐡", 1300],
  ["Salaya", "🐟", 450],
  ["Hurulla", "🐟", 650],
  ["Prawns", "🦐", 2400],
  ["Sawara", "🐟", 2200],
];

const CENTERS = [
  "Peliyagoda",
  "Galle",
  "Valaichenai",
  "Trincomalee",
  "Ambalangoda",
];

const CENTER_BIAS = {
  Peliyagoda: 0,
  Galle: 0.03,
  Valaichenai: -0.04,
  Trincomalee: -0.02,
  Ambalangoda: 0.02,
};

const SAMPLE_DAYS = 30;

function basePriceFor(fishName, fallbackIdx = 0) {
  const match = FISH.find(
    (f) => f[0].toLowerCase() === (fishName || "").trim().toLowerCase()
  );
  if (match) return match[2];
  return FISH[fallbackIdx % FISH.length]?.[2] || 1200;
}

function normalPrice(fishIdx, basePrice, dayOffset, centerName, centerIdx) {
  const step = basePrice >= 1000 ? 50 : 10;
  const bias =
    centerName in CENTER_BIAS
      ? CENTER_BIAS[centerName]
      : ((centerIdx % 5) - 2) * 0.02;
  const marketWave = Math.sin((dayOffset + 12) * 0.45 + fishIdx * 0.9) * 0.055;
  const centerJitter =
    Math.cos((dayOffset + 5) * 0.8 + centerIdx * 1.4 + fishIdx) * 0.025;
  const raw = basePrice * (1 + bias + marketWave + centerJitter);
  return Math.max(step, Math.round(raw / step) * step);
}

function buildSamplePrices(fishList, centerList) {
  const prices = {};
  for (let o = -(SAMPLE_DAYS - 1); o <= 0; o++) {
    const day = {};
    fishList.forEach((f, i) => {
      day[f.id] = {};
      const base = basePriceFor(f.name, i);
      centerList.forEach((c, j) => {
        day[f.id][c] = normalPrice(i, base, o, c, j);
      });
    });
    prices[dk(o)] = day;
  }
  return prices;
}

function seed() {
  const fish = FISH.map((f, i) => ({
    id: "f" + i,
    name: f[0],
    emoji: f[1],
    img: defaultImgFor(f[0]),
  }));
  const prices = buildSamplePrices(fish, CENTERS);
  return {
    fish,
    centers: [...CENTERS],
    prices,
    migratedSawara: true,
    migratedValaichenai: true,
    seededNormalDataV2: true,
  };
}

function load() {
  let s = null;
  try {
    s = JSON.parse(localStorage.getItem(KEY));
  } catch (e) {
    s = null;
  }
  if (!s || !s.fish) s = seed();
  if (!s.migratedSawara) {
    if (!s.fish.some((f) => f.name.trim().toLowerCase() === "sawara")) {
      const idx = FISH.findIndex((f) => f[0] === "Sawara");
      const id = "f" + idx;
      s.fish.push({ id, name: "Sawara", emoji: "🐟", img: sawaraImg });
      Object.keys(s.prices || {})
        .sort()
        .forEach((d, o) => {
          s.prices[d][id] = s.prices[d][id] || {};
          (s.centers || CENTERS).forEach((c, j) => {
            const wob = Math.sin((o + 7) * (idx + 2) + j * 1.7) * 0.06;
            s.prices[d][id][c] =
              Math.round((FISH[idx][2] * (1 + j * 0.015 + wob)) / 5) * 5;
          });
        });
    }
    s.migratedSawara = true;
  }
  if (!s.migratedValaichenai && Array.isArray(s.centers)) {
    const idx = s.centers.indexOf("Valachchena");
    if (idx !== -1) {
      s.centers[idx] = "Valaichenai";
      Object.values(s.prices || {}).forEach((day) => {
        Object.values(day || {}).forEach((byCenter) => {
          if (byCenter && "Valachchena" in byCenter) {
            if (!("Valaichenai" in byCenter)) {
              byCenter.Valaichenai = byCenter.Valachchena;
            }
            delete byCenter.Valachchena;
          }
        });
      });
    }
    s.migratedValaichenai = true;
  }
  s.fish = s.fish.map((f) => {
    const def = defaultImgFor(f.name);
    return !f.img && def ? { ...f, img: def } : f;
  });
  if (!s.seededNormalDataV2) {
    const centersList = Array.isArray(s.centers) && s.centers.length ? s.centers : CENTERS;
    s.prices = {
      ...(s.prices || {}),
      ...buildSamplePrices(s.fish, centersList),
    };
    s.seededNormalDataV2 = true;
  }
  const t = dk(0);
  if (!s.prices[t]) {
    const ks = Object.keys(s.prices).sort();
    const last = ks[ks.length - 1];
    s.prices[t] = JSON.parse(JSON.stringify(s.prices[last] || {}));
  }
  return s;
}

function Img({ f }) {
  const src = f.img || defaultImgFor(f.name);
  return src ? (
    <img className="img" src={src} alt={f.name} />
  ) : (
    <div className="img" aria-hidden="true">
      {f.emoji || "🐟"}
    </div>
  );
}

function App() {
  const today = dk(0);
  const defaultAllFrom = shiftDate(today, -(SAMPLE_DAYS - 1));
  const [s, setS] = useState(load);
  const [view, setView] = useState("all");
  const [displayMode, setDisplayMode] = useState("table");
  const [chartType, setChartType] = useState("line");
  const [allChartGroup, setAllChartGroup] = useState("fish");
  const [compareChartGroup, setCompareChartGroup] = useState("center");
  const [center, setCenter] = useState(s.centers[0] || "");
  const [selectedDate, setSelectedDate] = useState(today);
  const [allFrom, setAllFrom] = useState(defaultAllFrom);
  const [allTo, setAllTo] = useState(today);
  const [rangeFrom, setRangeFrom] = useState(() => dk(-6));
  const [rangeTo, setRangeTo] = useState(today);
  const [trendMode, setTrendMode] = useState("week");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState({ key: "date", dir: "desc" });
  const [showSelectionPicker, setShowSelectionPicker] = useState(false);
  const [showFilters, setShowFilters] = useState(true);
  const [edit, setEdit] = useState(false);
  const [priceDrafts, setPriceDrafts] = useState({});
  const [nf, setNf] = useState("");
  const [nc, setNc] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch (e) {
      // Ignore storage quota errors
    }
  }, [s]);

  const upd = (fn) =>
    setS((p) => {
      const n = JSON.parse(JSON.stringify(p));
      fn(n);
      return n;
    });

  const setPrice = (date, fid, c, v) =>
    upd((n) => {
      n.prices[date] = n.prices[date] || {};
      n.prices[date][fid] = n.prices[date][fid] || {};
      n.prices[date][fid][c] = v === "" ? "" : Number(v);
    });

  const updatePriceDraft = (date, fid, c, value) => {
    const key = JSON.stringify([date, fid, c]);
    setPriceDrafts((drafts) => ({ ...drafts, [key]: value }));
    setPrice(date, fid, c, value);
  };

  const toggleEdit = () => {
    setPriceDrafts({});
    if (!edit && view === "week") setDisplayMode("table");
    setEdit(!edit);
  };

  const addFish = () => {
    const nm = nf.trim();
    if (!nm) return;
    upd((n) => {
      n.fish.push({ id: "f" + Date.now(), name: nm, emoji: "🐟", img: null });
    });
    setNf("");
  };

  const addCenter = () => {
    const nm = nc.trim();
    if (!nm || s.centers.includes(nm)) return;
    upd((n) => {
      n.centers.push(nm);
    });
    setNc("");
  };

  const resetSampleData = () => {
    upd((n) => {
      const centersList = Array.isArray(n.centers) && n.centers.length ? n.centers : CENTERS;
      n.prices = {
        ...(n.prices || {}),
        ...buildSamplePrices(n.fish, centersList),
      };
      n.seededNormalDataV2 = true;
    });
  };

  const hiddenSet = useMemo(
    () => new Set(s.hiddenFish || []),
    [s.hiddenFish]
  );
  const hiddenCenterSet = useMemo(
    () => new Set(s.hiddenCenters || []),
    [s.hiddenCenters]
  );

  const selectedFish = useMemo(
    () => s.fish.filter((f) => !hiddenSet.has(f.id)),
    [s.fish, hiddenSet]
  );
  const selectedCenters = useMemo(
    () => s.centers.filter((c) => !hiddenCenterSet.has(c)),
    [s.centers, hiddenCenterSet]
  );
  const displayCenter = selectedCenters.includes(center)
    ? center
    : selectedCenters[0] || "";

  const toggleFish = (id) =>
    upd((n) => {
      const cur = new Set(n.hiddenFish || []);
      if (cur.has(id)) cur.delete(id);
      else cur.add(id);
      n.hiddenFish = Array.from(cur);
    });

  const selectAllFish = () =>
    upd((n) => {
      n.hiddenFish = [];
    });

  const clearAllFish = () =>
    upd((n) => {
      n.hiddenFish = n.fish.map((f) => f.id);
    });

  const toggleCenter = (name) =>
    upd((n) => {
      const cur = new Set(n.hiddenCenters || []);
      if (cur.has(name)) cur.delete(name);
      else cur.add(name);
      n.hiddenCenters = Array.from(cur);
    });

  const selectAllCenters = () =>
    upd((n) => {
      n.hiddenCenters = [];
    });

  const clearAllCenters = () =>
    upd((n) => {
      n.hiddenCenters = n.centers.slice();
    });

  const days = useMemo(() => {
    if (trendMode === "range") {
      return daysBetween(rangeFrom, rangeTo).slice().reverse();
    }
    const list = [];
    for (let o = -6; o <= 0; o++) {
      list.push(shiftDate(selectedDate, o));
    }
    return list;
  }, [selectedDate, trendMode, rangeFrom, rangeTo]);

  const changeSelectedDate = (next) => {
    if (!next) return;
    setSelectedDate(next);
    setAllFrom(next);
    setAllTo(next);
  };

  const g = (d, f, c) => {
    const v = s.prices[d] && s.prices[d][f] && s.prices[d][f][c];
    return v === undefined ? null : v;
  };

  const allMatrix = useMemo(() => {
    const q = query.trim().toLowerCase();
    let dates = daysBetween(allFrom, allTo);
    if (sortBy.key === "date" && sortBy.dir === "asc") {
      dates = dates.slice().reverse();
    }

    let centers = [...selectedCenters];
    let fish = [...selectedFish];

    if (q) {
      const fishMatches = fish.filter((f) => f.name.toLowerCase().includes(q));
      const centerMatches = centers.filter((c) => c.toLowerCase().includes(q));
      const dateMatches = dates.filter(
        (d) =>
          d.toLowerCase().includes(q) || fmtWithYear(d).toLowerCase().includes(q)
      );

      if (fishMatches.length) fish = fishMatches;
      else if (centerMatches.length) centers = centerMatches;
      else if (dateMatches.length) dates = dateMatches;
      else fish = [];
    }

    if (sortBy.key === "fish") {
      const dir = sortBy.dir === "asc" ? 1 : -1;
      fish.sort((a, b) => a.name.localeCompare(b.name) * dir);
    }

    return { dates, fish, centers };
  }, [selectedFish, selectedCenters, allFrom, allTo, query, sortBy]);

  const summary = useMemo(() => {
    let low = null;
    let high = null;
    let sum = 0;
    let count = 0;
    for (const d of allMatrix.dates) {
      for (const f of allMatrix.fish) {
        for (const c of allMatrix.centers) {
          const v = g(d, f.id, c);
          if (typeof v === "number" && v > 0) {
            const rec = { date: d, fish: f, center: c, price: v };
            if (!low || v < low.price) low = rec;
            if (!high || v > high.price) high = rec;
            sum += v;
            count += 1;
          }
        }
      }
    }
    return {
      low,
      high,
      avg: count ? Math.round(sum / count) : null,
      totalCells:
        allMatrix.dates.length * allMatrix.fish.length * allMatrix.centers.length,
    };
  }, [allMatrix, s.prices]);

  const toggleSort = (key) => {
    setSortBy((prevSort) =>
      prevSort.key === key
        ? { key, dir: prevSort.dir === "asc" ? "desc" : "asc" }
        : {
            key,
            dir: key === "date" || key === "price" ? "desc" : "asc",
          }
    );
  };

  const sortArrow = (key) => {
    if (sortBy.key !== key) return " ↕";
    return sortBy.dir === "asc" ? " ↑" : " ↓";
  };

  const hasCustomFilter =
    selectedDate !== today ||
    allFrom !== defaultAllFrom ||
    allTo !== today ||
    selectedFish.length < s.fish.length ||
    selectedCenters.length < s.centers.length ||
    query.trim() !== "";

  const resetFilters = () => {
    setSelectedDate(today);
    setAllFrom(defaultAllFrom);
    setAllTo(today);
    setRangeFrom(dk(-6));
    setRangeTo(today);
    selectAllFish();
    selectAllCenters();
    setQuery("");
  };

  const chartConfig = useMemo(() => {
    if (view === "all") {
      if (
        allMatrix.dates.length === 0 ||
        allMatrix.fish.length === 0 ||
        allMatrix.centers.length === 0
      ) {
        return {
          empty: true,
          emptyText: "No matching prices found.",
          emptyActionLabel: "Show today’s prices",
          onEmptyAction: resetFilters,
        };
      }

      const chartDates = [...allMatrix.dates].sort();

      if (chartDates.length === 1) {
        const d = chartDates[0];
        const fishPie = allMatrix.fish.map((f, idx) => ({
          label: f.name,
          color: FISH_COLORS[idx % FISH_COLORS.length],
          value: avgNums(allMatrix.centers.map((c) => g(d, f.id, c))),
        }));
        const centerPie = allMatrix.centers.map((c) => ({
          label: c,
          color: centerColor(c, s.centers),
          value: avgNums(allMatrix.fish.map((f) => g(d, f.id, c))),
        }));
        const pieByFish = allMatrix.centers.length === 1 || (allMatrix.fish.length > 1 && allChartGroup === "fish");
        const pieSlices =
          allMatrix.fish.length === 1 && allMatrix.centers.length > 1
            ? centerPie
            : pieByFish
            ? fishPie
            : centerPie;
        const pieSubtitle =
          allMatrix.centers.length === 1
            ? `${allMatrix.centers[0]} prices by fish on ${fmtWithYear(d)}`
            : allMatrix.fish.length === 1
            ? `${allMatrix.fish[0].name} prices by center on ${fmtWithYear(d)}`
            : pieByFish
            ? `Average by fish across ${allMatrix.centers.length} centers on ${fmtWithYear(d)}`
            : `Average by center across ${allMatrix.fish.length} fish on ${fmtWithYear(d)}`;

        return {
          title: `All Details – ${fmtWithYear(d)}`,
          subtitle: `Comparing ${allMatrix.centers.length} ${
            allMatrix.centers.length === 1 ? "center" : "centers"
          } across ${allMatrix.fish.length} fish`,
          pieSubtitle,
          xLabel: "Fish",
          categories: allMatrix.fish.map((f) => f.name),
          series: allMatrix.centers.map((c) => ({
            label: c,
            color: centerColor(c, s.centers),
            values: allMatrix.fish.map((f) => g(d, f.id, c)),
          })),
          pieSlices,
          pieOnlyGroupToggle:
            allMatrix.fish.length > 1 && allMatrix.centers.length > 1
              ? {
                  label: "Group",
                  value: allChartGroup,
                  onChange: setAllChartGroup,
                  options: [
                    { value: "fish", label: "By Fish" },
                    { value: "center", label: "By Center" },
                  ],
                }
              : null,
        };
      }

      if (allMatrix.centers.length === 1) {
        const c = allMatrix.centers[0];
        return {
          title: `${c} – Price Trend`,
          subtitle: `${fmtWithYear(chartDates[0])} to ${fmtWithYear(
            chartDates[chartDates.length - 1]
          )}`,
          pieSubtitle: `Period average by fish at ${c} (${fmtWithYear(
            chartDates[0]
          )} – ${fmtWithYear(chartDates[chartDates.length - 1])})`,
          xLabel: "Date",
          categories: chartDates.map((d) => fmt(d)),
          series: allMatrix.fish.map((f, idx) => ({
            label: f.name,
            color: FISH_COLORS[idx % FISH_COLORS.length],
            values: chartDates.map((d) => g(d, f.id, c)),
          })),
          pieSlices: allMatrix.fish.map((f, idx) => ({
            label: f.name,
            color: FISH_COLORS[idx % FISH_COLORS.length],
            value: avgNums(chartDates.map((d) => g(d, f.id, c))),
          })),
        };
      }

      if (allMatrix.fish.length === 1) {
        const f = allMatrix.fish[0];
        return {
          title: `${f.name} – Price Trend by Center`,
          subtitle: `${fmtWithYear(chartDates[0])} to ${fmtWithYear(
            chartDates[chartDates.length - 1]
          )}`,
          pieSubtitle: `Period average by center for ${f.name} (${fmtWithYear(
            chartDates[0]
          )} – ${fmtWithYear(chartDates[chartDates.length - 1])})`,
          xLabel: "Date",
          categories: chartDates.map((d) => fmt(d)),
          series: allMatrix.centers.map((c) => ({
            label: c,
            color: centerColor(c, s.centers),
            values: chartDates.map((d) => g(d, f.id, c)),
          })),
          pieSlices: allMatrix.centers.map((c) => ({
            label: c,
            color: centerColor(c, s.centers),
            value: avgNums(chartDates.map((d) => g(d, f.id, c))),
          })),
        };
      }

      const categories = chartDates.map((d) => fmt(d));
      const series =
        allChartGroup === "fish"
          ? allMatrix.fish.map((f, idx) => ({
              label: f.name,
              color: FISH_COLORS[idx % FISH_COLORS.length],
              values: chartDates.map((d) =>
                avgNums(allMatrix.centers.map((c) => g(d, f.id, c)))
              ),
            }))
          : allMatrix.centers.map((c) => ({
              label: c,
              color: centerColor(c, s.centers),
              values: chartDates.map((d) =>
                avgNums(allMatrix.fish.map((f) => g(d, f.id, c)))
              ),
            }));

      return {
        title: `All Details – Multi-Day Price Trend`,
        subtitle:
          allChartGroup === "fish"
            ? `Daily average across ${allMatrix.centers.length} centers (${fmtWithYear(
                chartDates[0]
              )} – ${fmtWithYear(chartDates[chartDates.length - 1])})`
            : `Daily average across ${allMatrix.fish.length} fish (${fmtWithYear(
                chartDates[0]
              )} – ${fmtWithYear(chartDates[chartDates.length - 1])})`,
        pieSubtitle:
          allChartGroup === "fish"
            ? `Period average by fish (${fmtWithYear(chartDates[0])} – ${fmtWithYear(
                chartDates[chartDates.length - 1]
              )})`
            : `Period average by center (${fmtWithYear(chartDates[0])} – ${fmtWithYear(
                chartDates[chartDates.length - 1]
              )})`,
        xLabel: "Date",
        categories,
        series,
        pieSlices: series.map((sr) => ({
          label: sr.label,
          color: sr.color,
          value: avgNums(sr.values),
        })),
        groupToggle: {
          label: "Group",
          value: allChartGroup,
          onChange: setAllChartGroup,
          options: [
            { value: "fish", label: "By Fish" },
            { value: "center", label: "By Center" },
          ],
        },
      };
    }

    if (view === "today") {
      if (selectedFish.length === 0 || selectedCenters.length === 0) {
        return {
          empty: true,
          emptyText:
            selectedFish.length === 0
              ? "No fish categories selected."
              : "No centers selected.",
          emptyActionLabel:
            selectedFish.length === 0 ? "Show all fish" : "Show all centers",
          onEmptyAction:
            selectedFish.length === 0 ? selectAllFish : selectAllCenters,
        };
      }

      const groupToggle = {
        label: "Group",
        value: compareChartGroup,
        onChange: setCompareChartGroup,
        options: [
          { value: "center", label: "Centers" },
          { value: "fish", label: "Fish" },
        ],
      };

      if (compareChartGroup === "fish") {
        return {
          title: `Compare Centers by Fish – ${fmtWithYear(selectedDate)}`,
          subtitle: `Comparing ${selectedFish.length} fish across ${selectedCenters.length} centers`,
          pieSubtitle: `Average by fish across ${selectedCenters.length} centers on ${fmtWithYear(
            selectedDate
          )}`,
          xLabel: "Center",
          categories: selectedCenters,
          series: selectedFish.map((f, idx) => ({
            label: f.name,
            color: FISH_COLORS[idx % FISH_COLORS.length],
            values: selectedCenters.map((c) => g(selectedDate, f.id, c)),
          })),
          pieSlices: selectedFish.map((f, idx) => ({
            label: f.name,
            color: FISH_COLORS[idx % FISH_COLORS.length],
            value: avgNums(selectedCenters.map((c) => g(selectedDate, f.id, c))),
          })),
          groupToggle,
        };
      }

      return {
        title: `Compare Centers – ${fmtWithYear(selectedDate)}`,
        subtitle: `Prices across ${selectedCenters.length} centers with daily average`,
        pieSubtitle: `Average by center across ${selectedFish.length} fish on ${fmtWithYear(
          selectedDate
        )}`,
        xLabel: "Fish",
        categories: selectedFish.map((f) => f.name),
        series: [
          ...selectedCenters.map((c) => ({
            label: c,
            color: centerColor(c, s.centers),
            values: selectedFish.map((f) => g(selectedDate, f.id, c)),
          })),
          {
            label: "Average",
            color: "#475569",
            dashed: true,
            values: selectedFish.map((f) =>
              avgNums(selectedCenters.map((c) => g(selectedDate, f.id, c)))
            ),
          },
        ],
        pieSlices: selectedCenters.map((c) => ({
          label: c,
          color: centerColor(c, s.centers),
          value: avgNums(selectedFish.map((f) => g(selectedDate, f.id, c))),
        })),
        groupToggle,
      };
    }

    if (selectedFish.length === 0 || selectedCenters.length === 0 || days.length === 0) {
      return {
        empty: true,
        emptyText:
          selectedFish.length === 0
            ? "No fish categories selected."
            : selectedCenters.length === 0
              ? "No centers selected."
              : "No dates selected.",
        emptyActionLabel:
          selectedFish.length === 0
            ? "Show all fish"
            : selectedCenters.length === 0
              ? "Show all centers"
              : "Reset date range",
        onEmptyAction:
          selectedFish.length === 0
            ? selectAllFish
            : selectedCenters.length === 0
              ? selectAllCenters
              : resetFilters,
      };
    }

    return {
      title: `Day Trend – ${displayCenter}`,
      subtitle: `${fmtWithYear(days[0])} to ${fmtWithYear(
        days[days.length - 1]
      )} (${days.length} ${days.length === 1 ? "day" : "days"})`,
      pieSubtitle: `Average price by fish at ${displayCenter} (${fmtWithYear(
        days[0]
      )} – ${fmtWithYear(days[days.length - 1])})`,
      xLabel: "Date",
      categories: days.map((d) => fmt(d)),
      series: selectedFish.map((f, idx) => ({
        label: f.name,
        color: FISH_COLORS[idx % FISH_COLORS.length],
        values: days.map((d) => g(d, f.id, displayCenter)),
      })),
      pieSlices: selectedFish.map((f, idx) => ({
        label: f.name,
        color: FISH_COLORS[idx % FISH_COLORS.length],
        value: avgNums(days.map((d) => g(d, f.id, displayCenter))),
      })),
    };
  }, [
    view,
    allMatrix,
    allChartGroup,
    compareChartGroup,
    selectedFish,
    selectedCenters,
    s.centers,
    s.prices,
    selectedDate,
    days,
    displayCenter,
  ]);

  return (
    <div className="wrap">
      <header className="top">
        <div className="brand">
          <img
            className="brand-logo"
            src={blueBizLogo}
            alt="Blue Biz Lanka"
          />
          <div className="brand-copy">
            <h1>🐟 Daily Fish Prices</h1>
            <div className="sub">
              Sri Lanka wholesale & retail fish rates (Rs. per kg)
            </div>
          </div>
        </div>
        <div className="top-actions">
          <div className="date-box" aria-label="Selected date">
            <span className="date-label">
              {selectedDate === today ? "Today" : "Selected Date"}
            </span>
            <span>📅 {fmtFull(selectedDate)}</span>
            <div className="date-controls">
              <button
                type="button"
                className="date-step"
                title="Previous day"
                aria-label="Previous day"
                onClick={() => changeSelectedDate(shiftDate(selectedDate, -1))}
              >
                ‹
              </button>
              <input
                type="date"
                className="date-input"
                aria-label="Change displayed date"
                value={selectedDate}
                onChange={(e) => changeSelectedDate(e.target.value)}
              />
              <button
                type="button"
                className="date-step"
                title="Next day"
                aria-label="Next day"
                onClick={() => changeSelectedDate(shiftDate(selectedDate, 1))}
              >
                ›
              </button>
              {selectedDate !== today && (
                <button
                  type="button"
                  className="today-reset"
                  onClick={() => changeSelectedDate(today)}
                >
                  Today
                </button>
              )}
            </div>
          </div>
          {(view === "week" || edit) && (
            <button
              className={edit ? "edit-btn on" : "edit-btn"}
              onClick={toggleEdit}
            >
              {edit ? "✓ Done Editing" : "✏️ Update Prices"}
            </button>
          )}
        </div>
      </header>

      {!edit && (
        <div className="stats" aria-label="Summary">
        <div className="stat-card">
          <div className="stat-card-icons" aria-hidden="true">
            <span className="stat-icon">
              <svg viewBox="0 0 24 24">
                <rect x="4" y="4" width="6" height="6" rx="1" />
                <rect x="14" y="4" width="6" height="6" rx="1" />
                <rect x="4" y="14" width="6" height="6" rx="1" />
                <rect x="14" y="14" width="6" height="6" rx="1" />
              </svg>
            </span>
            <span className="stat-arrow">↗</span>
          </div>
          <strong className="stat-v">
            {summary.avg ? `Rs. ${summary.avg.toLocaleString()}` : "–"}
          </strong>
          <span className="stat-k">Average Shown</span>
          <span className="stat-sub">Across {summary.totalCells} displayed prices</span>
        </div>
        <div className="stat-card">
          <div className="stat-card-icons" aria-hidden="true">
            <span className="stat-icon">
              <svg viewBox="0 0 24 24">
                <path d="M4 7h5l3 4 7-7" />
                <path d="M15 4h4v4" />
              </svg>
            </span>
            <span className="stat-arrow">↗</span>
          </div>
          <strong className="stat-v dn">
            {summary.low
              ? `Rs. ${summary.low.price.toLocaleString()}`
              : "–"}
          </strong>
          <span className="stat-k">Lowest Shown</span>
          {summary.low && (
            <span className="stat-sub">
              {summary.low.fish.name} · {summary.low.center}
            </span>
          )}
        </div>
        <div className="stat-card">
          <div className="stat-card-icons" aria-hidden="true">
            <span className="stat-icon">
              <svg viewBox="0 0 24 24">
                <path d="M4 17h5l3-4 7 7" />
                <path d="M15 20h4v-4" />
              </svg>
            </span>
            <span className="stat-arrow">↗</span>
          </div>
          <strong className="stat-v up">
            {summary.high
              ? `Rs. ${summary.high.price.toLocaleString()}`
              : "–"}
          </strong>
          <span className="stat-k">Highest Shown</span>
          {summary.high && (
            <span className="stat-sub">
              {summary.high.fish.name} · {summary.high.center}
            </span>
          )}
        </div>
        </div>
      )}

      {!edit && (
        <div className="toolbar">
        <div className="tabs" role="tablist" aria-label="View mode">
          <button
            role="tab"
            aria-selected={view === "all"}
            className={view === "all" ? "on" : ""}
            onClick={() => setView("all")}
          >
            All Details
          </button>
          <button
            role="tab"
            aria-selected={view === "today"}
            className={view === "today" ? "on" : ""}
            onClick={() => setView("today")}
          >
            Compare Centers
          </button>
          <button
            role="tab"
            aria-selected={view === "week"}
            className={view === "week" ? "on" : ""}
            onClick={() => setView("week")}
          >
            Day Trend
          </button>
        </div>

        <div className="tabs view-switch" role="tablist" aria-label="Display format">
          <button
            type="button"
            role="tab"
            aria-selected={displayMode === "table"}
            className={displayMode === "table" ? "on" : ""}
            onClick={() => setDisplayMode("table")}
          >
            📋 Table View
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={displayMode === "chart"}
            className={displayMode === "chart" ? "on" : ""}
            onClick={() => setDisplayMode("chart")}
          >
            📈 Chart View
          </button>
        </div>

        <button
          type="button"
          aria-expanded={showSelectionPicker}
          className={
            showSelectionPicker ||
            selectedFish.length < s.fish.length ||
            selectedCenters.length < s.centers.length
              ? "picker-toggle on"
              : "picker-toggle"
          }
          onClick={() => setShowSelectionPicker((v) => !v)}
        >
          Select Show {showSelectionPicker ? "▴" : "▾"}
        </button>

        {view === "week" && (
          <>
            <select
              aria-label="Select center for day trend"
              value={displayCenter}
              onChange={(e) => setCenter(e.target.value)}
              disabled={selectedCenters.length === 0}
            >
              {selectedCenters.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <select
              aria-label="Day trend date option"
              value={trendMode}
              onChange={(e) => setTrendMode(e.target.value)}
            >
              <option value="week">Default Week (7 Days)</option>
              <option value="range">Custom Date Range...</option>
            </select>
            {trendMode === "range" && (
              <div className="range-inputs">
                <input
                  type="date"
                  aria-label="Trend from date"
                  value={rangeFrom}
                  onChange={(e) => e.target.value && setRangeFrom(e.target.value)}
                />
                <span className="range-sep">–</span>
                <input
                  type="date"
                  aria-label="Trend to date"
                  value={rangeTo}
                  onChange={(e) => e.target.value && setRangeTo(e.target.value)}
                />
              </div>
            )}
          </>
        )}

        </div>
      )}

      {!edit && view === "all" && (
        <section className="filterbar" aria-label="Price filters">
          <button
            type="button"
            className="filterbar-toggle"
            aria-expanded={showFilters}
            onClick={() => setShowFilters((visible) => !visible)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M3 4h18l-7 8v6l-4 2v-8L3 4Z" />
            </svg>
            <span>{showFilters ? "Hide Filters" : "Show Filters"}</span>
            <span className="filterbar-chevron" aria-hidden="true">
              {showFilters ? "⌃" : "⌄"}
            </span>
          </button>
          {showFilters && (
            <div className="filter-controls">
              <input
                type="search"
                className="search-input"
                aria-label="Search fish or center"
                placeholder="Search fish or center"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <input
                type="date"
                className="filter-date-input"
                aria-label="From date"
                value={allFrom}
                onChange={(e) => e.target.value && setAllFrom(e.target.value)}
              />
              <input
                type="date"
                className="filter-date-input"
                aria-label="To date"
                value={allTo}
                onChange={(e) => e.target.value && setAllTo(e.target.value)}
              />
              <button
                type="button"
                className="filter-reset"
                disabled={!hasCustomFilter}
                onClick={resetFilters}
              >
                <span aria-hidden="true">↻</span>
                Reset
              </button>
              <span className="count-badge">
                {allMatrix.dates.length}{" "}
                {allMatrix.dates.length === 1 ? "day" : "days"} ·{" "}
                {allMatrix.fish.length} fish · {allMatrix.centers.length} centers
              </span>
            </div>
          )}
        </section>
      )}

      {!edit && showSelectionPicker && (
        <div className="fish-picker" aria-label="Select centers and fish categories to display">
          <div className="picker-section">
            <div className="picker-section-head">
              <span className="picker-label">
                Categories ({selectedFish.length}/{s.fish.length})
              </span>
              <div className="picker-actions">
                {selectedFish.length < s.fish.length && (
                  <button type="button" className="ghost-btn" onClick={selectAllFish}>
                    All
                  </button>
                )}
                {selectedFish.length > 0 && (
                  <button type="button" className="ghost-btn" onClick={clearAllFish}>
                    Clear
                  </button>
                )}
              </div>
            </div>
            <div className="picker-chips">
              {s.fish.map((f) => {
                const active = !hiddenSet.has(f.id);
                const thumb = f.img || defaultImgFor(f.name);
                return (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={active}
                    className={active ? "fish-chip on" : "fish-chip"}
                    onClick={() => toggleFish(f.id)}
                  >
                    {thumb ? (
                      <img className="chip-img" src={thumb} alt="" />
                    ) : (
                      <span aria-hidden="true">{f.emoji || "🐟"}</span>
                    )}
                    <span>{f.name}</span>
                    <span className="chip-mark">{active ? "✓" : "+"}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="picker-section">
            <div className="picker-section-head">
              <span className="picker-label">
                Centers ({selectedCenters.length}/{s.centers.length})
              </span>
              <div className="picker-actions">
                {selectedCenters.length < s.centers.length && (
                  <button type="button" className="ghost-btn" onClick={selectAllCenters}>
                    All
                  </button>
                )}
                {selectedCenters.length > 0 && (
                  <button type="button" className="ghost-btn" onClick={clearAllCenters}>
                    Clear
                  </button>
                )}
              </div>
            </div>
            <div className="picker-chips">
              {s.centers.map((c) => {
                const active = !hiddenCenterSet.has(c);
                return (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={active}
                    className={active ? "fish-chip on" : "fish-chip"}
                    onClick={() => toggleCenter(c)}
                  >
                    <span>{c}</span>
                    <span className="chip-mark">{active ? "✓" : "+"}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {edit && displayMode === "chart" && (
        <div className="edit-banner">
          <span>
            You are in edit mode. Switch to Table View to edit individual prices — the chart updates live.
          </span>
          <button
            type="button"
            className="ghost-btn"
            onClick={() => setDisplayMode("table")}
          >
            Go to Table View
          </button>
        </div>
      )}

      {edit && (
        <div className="panel">
          <div className="panel-group">
            <input
              placeholder="New fish name"
              value={nf}
              onChange={(e) => setNf(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addFish()}
            />
            <button onClick={addFish}>+ Add fish</button>
          </div>
          <div className="panel-group">
            <input
              placeholder="New center"
              value={nc}
              onChange={(e) => setNc(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addCenter()}
            />
            <button onClick={addCenter}>+ Add center</button>
          </div>
          <div className="panel-group">
            <button type="button" className="ghost-btn" onClick={resetSampleData}>
              ↻ Load Sample Data (30 days)
            </button>
          </div>
        </div>
      )}

      <div className={displayMode === "chart" ? "sc chart-sc" : "sc"}>
        {displayMode === "chart" ? (
          chartConfig.empty ? (
            <div className="chart-empty">
              <div>{chartConfig.emptyText}</div>
              {chartConfig.onEmptyAction && (
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={chartConfig.onEmptyAction}
                >
                  {chartConfig.emptyActionLabel}
                </button>
              )}
            </div>
          ) : !chartConfig.series.some((sr) =>
              sr.values.some((v) => typeof v === "number" && v > 0)
            ) ? (
            <div className="chart-empty">
              <div>No numeric price entries for this selection yet.</div>
              <button
                type="button"
                className="ghost-btn"
                onClick={() => setDisplayMode("table")}
              >
                Switch to Table View
              </button>
            </div>
          ) : (
            <GoogleChart
              chartType={chartType}
              title={chartConfig.title}
              subtitle={
                chartType === "pie" && chartConfig.pieSubtitle
                  ? chartConfig.pieSubtitle
                  : chartConfig.subtitle
              }
              xLabel={chartConfig.xLabel}
              categories={chartConfig.categories}
              series={chartConfig.series}
              pieSlices={chartConfig.pieSlices}
              headerExtra={
                <>
                  <div className="chart-seg" role="group" aria-label="Chart type">
                    <span className="chart-seg-lbl">Chart:</span>
                    {[
                      { value: "line", label: "📈 Line" },
                      { value: "bar", label: "📊 Bar" },
                      { value: "pie", label: "🥧 Pie" },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        className={
                          chartType === opt.value
                            ? "chart-seg-btn on"
                            : "chart-seg-btn"
                        }
                        onClick={() => setChartType(opt.value)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {(chartConfig.groupToggle ||
                    (chartType === "pie" && chartConfig.pieOnlyGroupToggle)) && (() => {
                      const gt =
                        chartConfig.groupToggle || chartConfig.pieOnlyGroupToggle;
                      return (
                        <div className="chart-seg" role="group" aria-label={gt.label}>
                          <span className="chart-seg-lbl">{gt.label}:</span>
                          {gt.options.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              className={
                                gt.value === opt.value
                                  ? "chart-seg-btn on"
                                  : "chart-seg-btn"
                              }
                              onClick={() => gt.onChange(opt.value)}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      );
                    })()}
                </>
              }
            />
          )
        ) : (
          <table className={view === "all" ? "all-tbl" : ""}>
          {view === "all" && (
            <colgroup>
              <col className="days-column" />
              <col className="category-column" />
              {allMatrix.centers.map((c) => (
                <col key={c} className="center-column" />
              ))}
            </colgroup>
          )}
          {view === "all" ? (
            <>
              <thead>
                <tr>
                  <th>
                    <button className="sort-btn" onClick={() => toggleSort("date")}>
                      Days{sortArrow("date")}
                    </button>
                  </th>
                  <th>
                    <button className="sort-btn" onClick={() => toggleSort("fish")}>
                      Category{sortArrow("fish")}
                    </button>
                  </th>
                  {allMatrix.centers.map((c) => (
                    <th key={c} className="num">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {allMatrix.dates.length === 0 ||
                allMatrix.fish.length === 0 ||
                allMatrix.centers.length === 0 ? (
                  <tr>
                    <td colSpan={allMatrix.centers.length + 2} className="empty">
                      <div>No matching prices found.</div>
                      <button className="ghost-btn" onClick={resetFilters}>
                        Show today’s prices
                      </button>
                    </td>
                  </tr>
                ) : (
                  allMatrix.dates.flatMap((d, di) => {
                    const isLastDate = di === allMatrix.dates.length - 1;
                    return allMatrix.fish.map((f, fi) => {
                      const isFirstFish = fi === 0;
                      const isLastFish = fi === allMatrix.fish.length - 1;
                      return (
                        <tr
                          key={`${d}-${f.id}`}
                          className={isLastFish ? "group-end" : ""}
                        >
                          {isFirstFish && (
                            <td
                              className={
                                isLastDate
                                  ? "date-group-cell last-group"
                                  : "date-group-cell"
                              }
                              rowSpan={allMatrix.fish.length}
                            >
                              <div className="dg-date">
                                <span>{fmtWithYear(d)}</span>
                                {d === today && <span className="today-pill">Today</span>}
                              </div>
                              <div className="dg-meta">
                                {weekdayShort(d)} · {allMatrix.fish.length} fish
                              </div>
                            </td>
                          )}
                          <td>
                            <div className="fish">
                              <Img f={f} />
                              <span>{f.name}</span>
                            </div>
                          </td>
                          {allMatrix.centers.map((c) => {
                            const v = g(d, f.id, c);
                            return (
                              <td key={c} className="num">
                                {edit ? (
                                  <input
                                    type="number"
                                    inputMode="numeric"
                                    aria-label={`${f.name} price at ${c} on ${d}`}
                                    value={
                                      priceDrafts[JSON.stringify([d, f.id, c])] ?? ""
                                    }
                                    onChange={(e) =>
                                      updatePriceDraft(d, f.id, c, e.target.value)
                                    }
                                  />
                                ) : (
                                  <span className="price-val">
                                    {v == null || v === ""
                                      ? "–"
                                      : `Rs. ${v.toLocaleString()}`}
                                  </span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    });
                  })
                )}
              </tbody>
            </>
          ) : view === "today" ? (
            <>
              <thead>
                <tr>
                  <th>Fish ({fmtWithYear(selectedDate)})</th>
                  {selectedCenters.map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                  <th>Average</th>
                </tr>
              </thead>
              <tbody>
                {selectedFish.length === 0 || selectedCenters.length === 0 ? (
                  <tr>
                    <td colSpan={selectedCenters.length + 2} className="empty">
                      <div>
                        {selectedFish.length === 0
                          ? "No fish categories selected."
                          : "No centers selected."}
                      </div>
                      <button
                        className="ghost-btn"
                        onClick={
                          selectedFish.length === 0
                            ? selectAllFish
                            : selectAllCenters
                        }
                      >
                        {selectedFish.length === 0 ? "Show all fish" : "Show all centers"}
                      </button>
                    </td>
                  </tr>
                ) : (
                  selectedFish.map((f) => {
                  const rowVals = selectedCenters
                    .map((c) => g(selectedDate, f.id, c))
                    .filter((v) => typeof v === "number" && v > 0);
                  const minVal = rowVals.length ? Math.min(...rowVals) : null;
                  const avgVal = rowVals.length
                    ? Math.round(rowVals.reduce((a, b) => a + b, 0) / rowVals.length)
                    : null;
                  return (
                    <tr key={f.id}>
                      <td>
                        <div className="fish">
                          <Img f={f} />
                          <span>{f.name}</span>
                        </div>
                      </td>
                      {selectedCenters.map((c) => {
                        const v = g(selectedDate, f.id, c);
                        const isBest = !edit && minVal != null && v === minVal;
                        return (
                          <td key={c} className={isBest ? "best-cell" : ""}>
                            {edit ? (
                              <input
                                type="number"
                                inputMode="numeric"
                                value={
                                  priceDrafts[
                                    JSON.stringify([selectedDate, f.id, c])
                                  ] ?? ""
                                }
                                onChange={(e) =>
                                  updatePriceDraft(
                                    selectedDate,
                                    f.id,
                                    c,
                                    e.target.value
                                  )
                                }
                              />
                            ) : (
                              <span className="price-val">
                                {v == null || v === "" ? "–" : `Rs. ${v.toLocaleString()}`}
                              </span>
                            )}
                          </td>
                        );
                      })}
                      <td className="avg-cell">
                        {avgVal != null ? `Rs. ${avgVal.toLocaleString()}` : "–"}
                      </td>
                    </tr>
                  );
                })
                )}
              </tbody>
            </>
          ) : (
            <>
              <thead>
                <tr>
                  <th>Fish – {displayCenter}</th>
                  {days.map((d) => (
                    <th key={d}>{fmt(d)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {selectedFish.length === 0 || selectedCenters.length === 0 ? (
                  <tr>
                    <td colSpan={days.length + 1} className="empty">
                      <div>
                        {selectedFish.length === 0
                          ? "No fish categories selected."
                          : "No centers selected."}
                      </div>
                      <button
                        className="ghost-btn"
                        onClick={
                          selectedFish.length === 0
                            ? selectAllFish
                            : selectAllCenters
                        }
                      >
                        {selectedFish.length === 0 ? "Show all fish" : "Show all centers"}
                      </button>
                    </td>
                  </tr>
                ) : (
                  selectedFish.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <div className="fish">
                        <Img f={f} />
                        <span>{f.name}</span>
                      </div>
                    </td>
                    {days.map((d) => {
                      const v = g(d, f.id, displayCenter);
                      return (
                        <td key={d}>
                          {edit ? (
                            <input
                              type="number"
                              inputMode="numeric"
                              value={
                                priceDrafts[
                                  JSON.stringify([d, f.id, displayCenter])
                                ] ??
                                ""
                              }
                              onChange={(e) =>
                                updatePriceDraft(
                                  d,
                                  f.id,
                                  displayCenter,
                                  e.target.value
                                )
                              }
                            />
                          ) : (
                            <span className="price-val">
                              {v == null || v === "" ? "–" : `Rs. ${v.toLocaleString()}`}
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  ))
                )}
              </tbody>
            </>
          )}
          </table>
        )}
      </div>

      <div className="note">
        Sample prices cover the last 30 days. All Details starts with this full range; price fields start blank when editing, and untouched prices are kept. Data is saved automatically in this browser.
      </div>
    </div>
  );
}

export default App;
