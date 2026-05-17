    function renderComtradeCharts() {
      if (typeof Chart === "undefined") return;
      const tr = appState.tradeAnalysis;
      if (!tr) return;
      const tca = tr.targetCountryAnalysis;
      const targetSeries =
        tca && Array.isArray(tca.importSeries) && tca.importSeries.length ? tca.importSeries : [];
      const globalSeries =
        Array.isArray(tr.globalImportSeries) && tr.globalImportSeries.length
          ? tr.globalImportSeries
          : Array.isArray(tr.importSeries) && tr.importSeries.length
            ? tr.importSeries
            : [];
      const series = targetSeries.length ? targetSeries : globalSeries;
      const canvas = document.getElementById("comtradeTrendChart");
      const emptyEl = document.getElementById("comtradeChartEmpty");
      const labelEl = document.getElementById("comtradeChartLabel");
      if (!canvas) return;
      if (!series.length) {
        if (emptyEl) emptyEl.hidden = false;
        canvas.hidden = true;
        return;
      }
      if (emptyEl) emptyEl.hidden = true;
      canvas.hidden = false;
      if (labelEl) {
        labelEl.textContent = targetSeries.length
          ? (tca && tca.label ? tca.label : "희망 진출국") + " · HS " + tr.hsCode + " 연도별 수입액 (USD)"
          : tr.globalSeriesLabel
            ? tr.globalSeriesLabel + " · HS " + tr.hsCode
            : "HS " + tr.hsCode + " 연도별 수입액 (USD)";
      }
      const prev = Chart.getChart(canvas);
      if (prev) prev.destroy();
      const fmt = (v) => {
        if (v >= 1e9) return (v / 1e9).toFixed(1) + "B";
        if (v >= 1e6) return (v / 1e6).toFixed(1) + "M";
        if (v >= 1e3) return (v / 1e3).toFixed(1) + "K";
        return String(Math.round(v));
      };
      new Chart(canvas, {
        type: "line",
        data: {
          labels: series.map((p) => p.year),
          datasets: [
            {
              label: "수입액 (USD)",
              data: series.map((p) => p.value),
              borderColor: "#2563eb",
              backgroundColor: "rgba(37, 99, 235, 0.12)",
              fill: true,
              tension: 0.25,
              pointRadius: 4,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: (ctx) => "USD " + fmt(Number(ctx.parsed.y) || 0),
              },
            },
          },
          scales: {
            y: {
              ticks: {
                callback: (v) => fmt(Number(v)),
              },
            },
          },
        },
      });
    }
