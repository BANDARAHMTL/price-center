import React, { useEffect, useRef, useState } from "react";

const LOADER_URL = "https://www.gstatic.com/charts/loader.js";
let chartsReadyPromise = null;

function loadGoogleCharts() {
  if (
    window.google?.visualization?.LineChart &&
    window.google?.visualization?.ColumnChart &&
    window.google?.visualization?.PieChart
  ) {
    return Promise.resolve(window.google);
  }
  if (chartsReadyPromise) {
    return chartsReadyPromise;
  }

  chartsReadyPromise = new Promise((resolve, reject) => {
    const initVisualization = () => {
      if (!window.google?.charts) {
        chartsReadyPromise = null;
        reject(new Error("Google Charts loader unavailable."));
        return;
      }
      window.google.charts.load("current", { packages: ["corechart"] });
      window.google.charts.setOnLoadCallback(() => {
        if (window.google?.visualization?.LineChart) {
          resolve(window.google);
        } else {
          chartsReadyPromise = null;
          reject(new Error("Google Charts package failed to initialize."));
        }
      });
    };

    if (window.google?.charts) {
      initVisualization();
      return;
    }

    let script = document.querySelector(`script[src="${LOADER_URL}"]`);
    if (!script) {
      script = document.createElement("script");
      script.src = LOADER_URL;
      script.async = true;
      document.head.appendChild(script);
    }

    const onLoad = () => {
      script.removeEventListener("error", onError);
      initVisualization();
    };
    const onError = () => {
      script.removeEventListener("load", onLoad);
      chartsReadyPromise = null;
      reject(new Error("Could not load Google Charts. Check your internet connection."));
    };

    script.addEventListener("load", onLoad, { once: true });
    script.addEventListener("error", onError, { once: true });
  });

  return chartsReadyPromise;
}

/**
 * Renders a responsive Google Visualization LineChart, ColumnChart (Bar), or PieChart.
 */
export default function GoogleChart({
  chartType = "line",
  title,
  subtitle,
  xLabel,
  categories,
  series,
  pieSlices = [],
  headerExtra = null,
}) {
  const containerRef = useRef(null);
  const [status, setStatus] = useState(() =>
    window.google?.visualization?.LineChart ? "ready" : "loading"
  );
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (status === "ready") return;
    let cancelled = false;

    loadGoogleCharts()
      .then(() => {
        if (cancelled) return;
        setStatus("ready");
        setErrorMsg("");
      })
      .catch((err) => {
        if (cancelled) return;
        setStatus("error");
        setErrorMsg(err?.message || "Failed to load Google Charts.");
      });

    return () => {
      cancelled = true;
    };
  }, [status]);

  useEffect(() => {
    if (status !== "ready") return;
    const el = containerRef.current;
    const g = window.google;
    if (!el || !g?.visualization) return;

    const validPieSlices = pieSlices.filter(
      (sl) => typeof sl.value === "number" && Number.isFinite(sl.value) && sl.value > 0
    );

    if (chartType === "pie" && !validPieSlices.length) return;
    if (chartType !== "pie" && (!categories.length || !series.length)) return;

    const ChartCtor =
      chartType === "pie"
        ? g.visualization.PieChart
        : chartType === "bar"
        ? g.visualization.ColumnChart
        : g.visualization.LineChart;

    let chart = new ChartCtor(el);
    let observer = null;
    let rafId = null;

    const drawChart = () => {
      if (!el.isConnected || el.clientWidth === 0) return;

      const formatter = new g.visualization.NumberFormat({
        prefix: "Rs. ",
        groupingSymbol: ",",
        fractionDigits: 0,
      });

      if (chartType === "pie") {
        const data = new g.visualization.DataTable();
        data.addColumn("string", xLabel || "Category");
        data.addColumn("number", "Price (Rs.)");
        data.addRows(validPieSlices.map((sl) => [sl.label, sl.value]));
        formatter.format(data, 1);

        const narrow = el.clientWidth < 560;
        const slices = Object.fromEntries(
          validPieSlices.map((_, idx) => [idx, { offset: 0.05 }])
        );
        chart.draw(data, {
          backgroundColor: "#ffffff",
          fontName: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
          is3D: true,
          chartArea: narrow
            ? { left: 16, right: 16, top: 12, bottom: 56, width: "92%", height: "80%" }
            : { left: 24, right: 24, top: 12, bottom: 20, width: "92%", height: "90%" },
          legend: {
            position: narrow ? "bottom" : "right",
            alignment: "center",
            textStyle: { color: "#0d2430", fontSize: 13, bold: true },
          },
          colors: validPieSlices.map((sl) => sl.color),
          slices,
          pieSliceText: "percentage",
          pieSliceTextStyle: { fontSize: 12, bold: true },
          tooltip: {
            text: "both",
            textStyle: { color: "#0d2430", fontSize: 13 },
          },
        });
        return;
      }

      const data = new g.visualization.DataTable();
      data.addColumn("string", xLabel || "Category");
      series.forEach((s, idx) => {
        data.addColumn("number", s.label);
        if (chartType === "line") {
          const areaId = `line-area-${idx}`;
          data.addColumn({ type: "number", role: "interval", id: areaId });
          data.addColumn({ type: "number", role: "interval", id: areaId });
        }
      });

      const rows = categories.map((cat, idx) => [
        cat,
        ...series.flatMap((s) => {
          const val = s.values[idx];
          const validValue =
            typeof val === "number" && Number.isFinite(val) && val > 0;
          if (chartType === "line") {
            return validValue ? [val, 0, val] : [null, null, null];
          }
          return [validValue ? val : null];
        }),
      ]);
      data.addRows(rows);

      for (let idx = 0; idx < series.length; idx++) {
        formatter.format(data, 1 + idx * (chartType === "line" ? 3 : 1));
      }

      const baseOptions = {
        backgroundColor: "#ffffff",
        fontName: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
        chartArea: {
          left: 78,
          right: 24,
          top: 48,
          bottom: categories.length > 8 ? 64 : 48,
        },
        legend: {
          position: "top",
          alignment: "start",
          maxLines: 3,
          textStyle: { color: "#0d2430", fontSize: 13, bold: true },
        },
        hAxis: {
          textStyle: { color: "#526c7a", fontSize: 12 },
          gridlines: { color: "#eef4f7" },
          slantedText: categories.length > 8,
          slantedTextAngle: 30,
        },
        vAxis: {
          format: "'Rs. '#,###",
          textStyle: { color: "#526c7a", fontSize: 12 },
          gridlines: { color: "#e3edf2" },
          minorGridlines: { count: 0 },
          ...(chartType === "bar" ? { minValue: 0 } : {}),
        },
        focusTarget: "category",
        tooltip: {
          textStyle: { color: "#0d2430", fontSize: 13 },
        },
      };

      if (chartType === "bar") {
        chart.draw(data, {
          ...baseOptions,
          colors: series.map((s) => s.color),
          bar: { groupWidth: series.length > 4 ? "78%" : "66%" },
        });
      } else {
        const seriesConfig = {};
        const intervalConfig = {};
        series.forEach((s, idx) => {
          seriesConfig[idx] = {
            color: s.color,
            ...(s.dashed
              ? { lineDashStyle: [6, 4], lineWidth: 2, pointSize: 4 }
              : {}),
          };
          intervalConfig[`line-area-${idx}`] = {
            style: "area",
            curveType: "function",
            color: s.color,
            fillOpacity: 0.18,
            lineWidth: 0,
          };
        });
        chart.draw(data, {
          ...baseOptions,
          lineWidth: 3,
          pointSize: 0,
          curveType: "function",
          intervals: { style: "area", color: "series-color" },
          interval: intervalConfig,
          interpolateNulls: false,
          series: seriesConfig,
        });
      }
    };

    drawChart();

    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(drawChart);
      });
      observer.observe(el);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      if (observer) observer.disconnect();
      chart.clearChart();
    };
  }, [status, chartType, xLabel, categories, series, pieSlices]);

  return (
    <div className="chart-panel">
      <div className="chart-head">
        <div>
          <h2 className="chart-title">{title}</h2>
          {subtitle && <p className="chart-sub">{subtitle}</p>}
        </div>
        {headerExtra && <div className="chart-controls">{headerExtra}</div>}
      </div>

      {status === "loading" && (
        <div className="chart-state">Loading Google Chart…</div>
      )}
      {status === "error" && (
        <div className="chart-state chart-error">{errorMsg}</div>
      )}
      <div
        ref={containerRef}
        className={status === "ready" ? "chart-canvas" : "chart-canvas hidden"}
        aria-label={title}
      />
    </div>
  );
}
