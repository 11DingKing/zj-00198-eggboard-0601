const App = (function () {
  let data;
  let currentPeriod = "month";
  let selectedProvince = null;
  let currentWeekIndex = -1;
  let isPlaying = false;
  let playTimer = null;
  let centerChart,
    centerChart2,
    centerChart3,
    barChart,
    gaugeChart,
    recoveryChart,
    modalChart;
  let autoSwitchTimer = null;
  let currentCenterView = 0;
  let warningConfig = null;
  let parsedSnapshotData = null;

  function resolveWeekIndex() {
    const maxIdx =
      (currentPeriod === "month" ? data.labels4 : data.labels13).length - 1;
    return currentWeekIndex < 0 ? maxIdx : Math.min(currentWeekIndex, maxIdx);
  }

  function getLabels() {
    return EggData.getLabels(
      data,
      currentPeriod,
      currentWeekIndex < 0 ? undefined : resolveWeekIndex(),
    );
  }

  function init() {
    data = EggData.loadData();
    warningConfig = EggData.loadWarningConfig();
    initCharts();
    initTimelineTicks();
    renderAll();
    bindEvents();
    bindConfigEvents();
    bindSnapshotEvents();
    startAutoSwitch();
    updateTime();
    setInterval(updateTime, 1000);
    updateProvinceDisplay();
    updateTimelineUI();
    window.addEventListener("resize", () => {
      centerChart && centerChart.resize();
      centerChart2 && centerChart2.resize();
      centerChart3 && centerChart3.resize();
      barChart && barChart.resize();
      gaugeChart && gaugeChart.resize();
      recoveryChart && recoveryChart.resize();
    });
  }

  function initCharts() {
    centerChart = echarts.init(document.getElementById("center-chart"));
    centerChart2 = echarts.init(document.getElementById("center-chart-2"));
    centerChart3 = echarts.init(document.getElementById("center-chart-3"));
    barChart = echarts.init(document.getElementById("bar-chart"));
    gaugeChart = echarts.init(document.getElementById("gauge-chart"));
    recoveryChart = echarts.init(document.getElementById("recovery-chart"));
  }

  function initTimelineTicks() {
    const ticksEl = document.getElementById("timeline-ticks");
    const max = parseInt(document.getElementById("timeline-slider").max);
    const totalWeeks = max + 1;
    let html = "";
    for (let i = 0; i < totalWeeks; i++) {
      html += `<div class="timeline-tick" data-idx="${i}"></div>`;
    }
    ticksEl.innerHTML = html;
  }

  function updateTime() {
    const now = new Date();
    const str =
      now.getFullYear() +
      "-" +
      String(now.getMonth() + 1).padStart(2, "0") +
      "-" +
      String(now.getDate()).padStart(2, "0") +
      " " +
      String(now.getHours()).padStart(2, "0") +
      ":" +
      String(now.getMinutes()).padStart(2, "0") +
      ":" +
      String(now.getSeconds()).padStart(2, "0");
    document.getElementById("current-time").textContent = str;
  }

  function updateProvinceDisplay() {
    document.getElementById("selected-province-name").textContent =
      selectedProvince || "全国";
    document
      .getElementById("btn-reset-province")
      .classList.toggle("hidden", !selectedProvince);
    document.getElementById("gauge-title").textContent =
      (selectedProvince || "河北") + "供需缺口";
  }

  function updateTimelineUI() {
    const slider = document.getElementById("timeline-slider");
    const max = parseInt(slider.max);
    const idx = resolveWeekIndex();
    const fullLabels = currentPeriod === "month" ? data.labels4 : data.labels13;
    const showIdx = Math.min(idx, fullLabels.length - 1);
    document.getElementById("timeline-label").textContent =
      "当前：" +
      fullLabels[showIdx] +
      "  (第 " +
      (showIdx + 1) +
      "/" +
      fullLabels.length +
      " 周)";
    document.getElementById("timeline-progress").style.width =
      ((idx / max) * 100).toFixed(1) + "%";
    document.querySelectorAll(".timeline-tick").forEach(function (el) {
      const i = parseInt(el.getAttribute("data-idx"));
      el.classList.toggle("active", i <= idx);
    });
  }

  function renderAll() {
    renderLineChart();
    renderStockChart();
    renderRecoveryTrendChart();
    renderBarChart();
    renderGaugeChart();
    renderRecoveryChart();
    renderWarningList();
    renderStatsGrid();
    updateTimelineUI();
  }

  function renderLineChart() {
    const labels = getLabels();
    const priceData = EggData.getPriceData(
      data,
      selectedProvince,
      currentPeriod,
      currentWeekIndex < 0 ? undefined : resolveWeekIndex(),
    );
    const current = priceData.current;
    const lastYear = priceData.lastYear;

    const latest = current[current.length - 1];
    const prev = current.length > 1 ? current[current.length - 2] : latest;
    const prevYear = lastYear[lastYear.length - 1];
    const mom = prev ? (((latest - prev) / prev) * 100).toFixed(2) : "0.00";
    const yoy = prevYear
      ? (((latest - prevYear) / prevYear) * 100).toFixed(2)
      : "0.00";

    const areaName = selectedProvince ? selectedProvince : "全国";
    const checkName = selectedProvince || "河北";
    const areaWarning = EggData.checkProvinceWarning(
      data,
      checkName,
      warningConfig,
    );

    const titleEl = document.getElementById("center-title");
    const baseTitle =
      currentCenterView === 0
        ? areaName + "鸡蛋平均价周度走势"
        : currentCenterView === 1
          ? areaName + "蛋鸡存栏量与补栏淘汰对比"
          : areaName + "存栏恢复进度走势";

    if (areaWarning && areaWarning.hasWarning) {
      titleEl.innerHTML = `${baseTitle} <span class="text-red-400 text-sm ml-2 animate-pulse">⚠️ 预警中</span>`;
    } else {
      titleEl.textContent = baseTitle;
    }

    const option = {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "axis",
        backgroundColor: "rgba(15, 23, 42, 0.95)",
        borderColor: "#f97316",
        textStyle: { color: "#fed7aa" },
        formatter: function (params) {
          let s = `<div style="font-weight:600;margin-bottom:6px;">${params[0].axisValue}</div>`;
          params.forEach((p) => {
            s += `<div>${p.marker} ${p.seriesName}：<b>${p.value}</b> 元/斤</div>`;
          });
          return s;
        },
      },
      legend: {
        data: ["本年均价", "去年同期"],
        textStyle: { color: "#fdba74" },
        top: 0,
        right: 0,
      },
      grid: {
        left: "3%",
        right: "4%",
        top: "15%",
        bottom: "3%",
        containLabel: true,
      },
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: labels,
        axisLine: { lineStyle: { color: "#f97316", opacity: 0.3 } },
        axisLabel: { color: "#fdba74", fontSize: 11 },
      },
      yAxis: {
        type: "value",
        name: "元/斤",
        nameTextStyle: { color: "#a8a29e" },
        axisLine: { show: false },
        axisLabel: { color: "#a8a29e" },
        splitLine: { lineStyle: { color: "rgba(249, 115, 22, 0.1)" } },
      },
      series: [
        {
          name: "本年均价",
          type: "line",
          smooth: true,
          symbol: "circle",
          symbolSize: 7,
          lineStyle: { width: 3, color: "#f97316" },
          itemStyle: { color: "#f97316", borderColor: "#fff", borderWidth: 2 },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: "rgba(249, 115, 22, 0.35)" },
              { offset: 1, color: "rgba(249, 115, 22, 0.02)" },
            ]),
          },
          data: current,
          markPoint:
            current.length >= 4
              ? {
                  symbol: "pin",
                  symbolSize: 50,
                  label: { color: "#fff", fontSize: 11, fontWeight: "bold" },
                  data: [
                    {
                      type: "max",
                      name: "最高",
                      itemStyle: { color: "#ef4444" },
                    },
                    {
                      type: "min",
                      name: "最低",
                      itemStyle: { color: "#22c55e" },
                    },
                  ],
                }
              : undefined,
        },
        {
          name: "去年同期",
          type: "line",
          smooth: true,
          symbol: "diamond",
          symbolSize: 6,
          lineStyle: { width: 2, color: "#94a3b8", type: "dashed" },
          itemStyle: { color: "#94a3b8" },
          data: lastYear,
        },
      ],
      graphic: [
        {
          type: "group",
          left: "center",
          bottom: 30,
          children: [
            {
              type: "text",
              style: {
                text: `环比 ${parseFloat(mom) >= 0 ? "↑" : "↓"} ${Math.abs(mom)}%   |   同比 ${parseFloat(yoy) >= 0 ? "↑" : "↓"} ${Math.abs(yoy)}%`,
                fill: parseFloat(mom) >= 0 ? "#f87171" : "#4ade80",
                fontSize: 14,
                fontWeight: "bold",
                backgroundColor: "rgba(0,0,0,0.3)",
                padding: [6, 16],
                borderRadius: 4,
              },
            },
          ],
        },
      ],
    };

    centerChart.setOption(option, true);
  }

  function renderStockChart() {
    const labels = getLabels();
    const stockData = EggData.getStockData(
      data,
      selectedProvince,
      currentPeriod,
      currentWeekIndex < 0 ? undefined : resolveWeekIndex(),
    );

    const supplement = stockData.supplement || [];
    const eliminate = stockData.eliminate || [];
    const stock = stockData.stock;

    const series = [
      {
        name: "存栏量",
        type: "line",
        smooth: true,
        symbol: "circle",
        symbolSize: 8,
        lineStyle: { width: 3, color: "#fbbf24" },
        itemStyle: { color: "#fbbf24", borderColor: "#fff", borderWidth: 2 },
        data: stock,
        yAxisIndex: 1,
      },
    ];

    if (supplement.length > 0) {
      series.unshift({
        name: "补栏量",
        type: "bar",
        barWidth: 14,
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: "#22c55e" },
            { offset: 1, color: "#15803d" },
          ]),
          borderRadius: [4, 4, 0, 0],
        },
        data: supplement,
      });
      series.splice(1, 0, {
        name: "淘汰量",
        type: "bar",
        barWidth: 14,
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: "#ef4444" },
            { offset: 1, color: "#b91c1c" },
          ]),
          borderRadius: [4, 4, 0, 0],
        },
        data: eliminate,
      });
    }

    const legendData =
      supplement.length > 0 ? ["补栏量", "淘汰量", "存栏量"] : ["存栏量"];

    const option = {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "axis",
        backgroundColor: "rgba(15, 23, 42, 0.95)",
        borderColor: "#f97316",
        textStyle: { color: "#fed7aa" },
        axisPointer: { type: "shadow" },
      },
      legend: {
        data: legendData,
        textStyle: { color: "#fdba74" },
        top: 0,
        right: 0,
      },
      grid: {
        left: "3%",
        right: "4%",
        top: "15%",
        bottom: "8%",
        containLabel: true,
      },
      xAxis: {
        type: "category",
        data: labels,
        axisLine: { lineStyle: { color: "#f97316", opacity: 0.3 } },
        axisLabel: { color: "#fdba74", fontSize: 11 },
      },
      yAxis:
        supplement.length > 0
          ? [
              {
                type: "value",
                name: selectedProvince ? "存栏(亿只)" : "补栏/淘汰(亿只)",
                nameTextStyle: { color: "#a8a29e" },
                axisLine: { show: false },
                axisLabel: { color: "#a8a29e" },
                splitLine: { lineStyle: { color: "rgba(249, 115, 22, 0.1)" } },
              },
              {
                type: "value",
                name: "存栏(亿只)",
                nameTextStyle: { color: "#a8a29e" },
                axisLine: { show: false },
                axisLabel: { color: "#a8a29e" },
                splitLine: { show: false },
              },
            ]
          : {
              type: "value",
              name: "存栏(亿只)",
              nameTextStyle: { color: "#a8a29e" },
              axisLine: { show: false },
              axisLabel: { color: "#a8a29e" },
              splitLine: { lineStyle: { color: "rgba(249, 115, 22, 0.1)" } },
            },
      series: series,
    };

    centerChart2.setOption(option, true);
  }

  function renderRecoveryTrendChart() {
    const labels = getLabels();
    const stockData = EggData.getStockData(
      data,
      selectedProvince,
      currentPeriod,
      currentWeekIndex < 0 ? undefined : resolveWeekIndex(),
    );
    const recovery = stockData.recovery;

    const option = {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "axis",
        backgroundColor: "rgba(15, 23, 42, 0.95)",
        borderColor: "#f97316",
        textStyle: { color: "#fed7aa" },
        formatter: function (params) {
          const p = params[0];
          return `<div style="font-weight:600;margin-bottom:6px;">${p.axisValue}</div>
            <div>${p.marker} 恢复进度：<b>${p.value}%</b></div>`;
        },
      },
      grid: {
        left: "3%",
        right: "4%",
        top: "10%",
        bottom: "10%",
        containLabel: true,
      },
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: labels,
        axisLine: { lineStyle: { color: "#f97316", opacity: 0.3 } },
        axisLabel: { color: "#fdba74", fontSize: 11 },
      },
      yAxis: {
        type: "value",
        name: "恢复进度(%)",
        min: 0,
        max: 120,
        nameTextStyle: { color: "#a8a29e" },
        axisLine: { show: false },
        axisLabel: { color: "#a8a29e", formatter: "{value}%" },
        splitLine: { lineStyle: { color: "rgba(249, 115, 22, 0.1)" } },
      },
      series: [
        {
          name: "恢复进度",
          type: "line",
          smooth: true,
          symbol: "circle",
          symbolSize: 8,
          lineStyle: { width: 3, color: "#8b5cf6" },
          itemStyle: { color: "#8b5cf6", borderColor: "#fff", borderWidth: 2 },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: "rgba(139, 92, 246, 0.4)" },
              { offset: 1, color: "rgba(139, 92, 246, 0.02)" },
            ]),
          },
          markLine: {
            silent: true,
            symbol: "none",
            lineStyle: { color: "#22c55e", type: "dashed", width: 2 },
            data: [
              {
                yAxis: 100,
                label: {
                  formatter: "基线 100%",
                  color: "#22c55e",
                  position: "end",
                },
              },
            ],
          },
          data: recovery,
        },
      ],
    };

    centerChart3.setOption(option, true);
  }

  function renderBarChart() {
    const provData = Object.keys(data.provinceData)
      .map((prov) => {
        const prices = data.provinceData[prov].currentPrices;
        const idx = Math.min(resolveWeekIndex(), prices.length - 1);
        const warning = EggData.checkProvinceWarning(data, prov, warningConfig);
        return {
          name: prov,
          value: prices[idx],
          warning: warning,
        };
      })
      .sort((a, b) => a.value - b.value);

    const option = {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "axis",
        backgroundColor: "rgba(15, 23, 42, 0.95)",
        borderColor: "#f97316",
        textStyle: { color: "#fed7aa" },
        axisPointer: { type: "shadow" },
        formatter: (params) => {
          const d = provData.find((p) => p.name === params[0].name);
          let html = `${params[0].name}：<b>${params[0].value}</b> 元/斤`;
          if (d && d.warning && d.warning.hasWarning) {
            html += `<div style="margin-top:4px;color:#f87171;font-weight:600;">`;
            if (d.warning.isStreakUp)
              html += `⚠️ 连涨${d.warning.streakWeeks}周 `;
            if (d.warning.isStreakDown)
              html += `⚠️ 连跌${d.warning.streakWeeks}周 `;
            if (d.warning.isGapWarning)
              html += `⚠️ 缺口率${d.warning.gapRate}%`;
            html += `</div>`;
          }
          return html;
        },
      },
      grid: {
        left: "3%",
        right: "12%",
        top: "2%",
        bottom: "2%",
        containLabel: true,
      },
      xAxis: {
        type: "value",
        axisLine: { show: false },
        axisLabel: { color: "#a8a29e", fontSize: 10 },
        splitLine: { lineStyle: { color: "rgba(249, 115, 22, 0.08)" } },
      },
      yAxis: {
        type: "category",
        data: provData.map((d) => d.name),
        axisLine: { lineStyle: { color: "#f97316", opacity: 0.2 } },
        axisLabel: {
          color: (params) => {
            const d = provData.find((p) => p.name === params);
            if (params === selectedProvince) return "#fbbf24";
            if (d && d.warning && d.warning.hasWarning) return "#f87171";
            return "#fdba74";
          },
          fontSize: 11,
          fontWeight: (params) => {
            const d = provData.find((p) => p.name === params);
            if (
              params === selectedProvince ||
              (d && d.warning && d.warning.hasWarning)
            )
              return "bold";
            return "normal";
          },
        },
        axisTick: { show: false },
      },
      series: [
        {
          type: "bar",
          barWidth: 10,
          data: provData.map((d, i) => ({
            value: d.value,
            itemStyle: {
              color:
                d.name === selectedProvince
                  ? new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                      { offset: 0, color: "#fbbf24" },
                      { offset: 1, color: "#fef3c7" },
                    ])
                  : d.warning && d.warning.hasWarning
                    ? new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                        { offset: 0, color: "#dc2626" },
                        { offset: 1, color: "#fca5a5" },
                      ])
                    : new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                        {
                          offset: 0,
                          color:
                            i < 5
                              ? "#ef4444"
                              : i >= provData.length - 5
                                ? "#22c55e"
                                : "#f97316",
                        },
                        {
                          offset: 1,
                          color:
                            i < 5
                              ? "#fca5a5"
                              : i >= provData.length - 5
                                ? "#86efac"
                                : "#fdba74",
                        },
                      ]),
              borderRadius: [0, 4, 4, 0],
              shadowBlur: d.warning && d.warning.hasWarning ? 15 : 0,
              shadowColor:
                d.warning && d.warning.hasWarning ? "#ef4444" : "transparent",
            },
          })),
          label: {
            show: true,
            position: "right",
            color: "#fbbf24",
            fontSize: 10,
            fontWeight: "bold",
            formatter: (params) => {
              const d = provData.find((p) => p.name === params.name);
              if (d && d.warning && d.warning.hasWarning) {
                return `${params.value} ⚠️`;
              }
              return params.value;
            },
          },
        },
      ],
    };

    barChart.setOption(option, true);

    barChart.off("click");
    barChart.on("click", function (params) {
      if (params.name) {
        selectProvince(params.name);
      }
    });
  }

  let lastGaugeKey = null;

  function renderGaugeChart() {
    const provName = selectedProvince || "河北";
    const region = EggData.getGapData(data, provName);
    const gapPercent = Math.min(
      100,
      Math.max(0, (region.gap / region.supply) * 100 + 50),
    );
    const warning = EggData.checkProvinceWarning(data, provName, warningConfig);
    const currentKey = `${provName}|${region.gap}|${region.supply}|${warning ? warning.hasWarning : "no"}`;
    if (currentKey === lastGaugeKey) {
      return;
    }
    lastGaugeKey = currentKey;

    const hasWarning = warning && warning.hasWarning;
    const isGapWarning = warning && warning.isGapWarning;

    const option = {
      backgroundColor: "transparent",
      graphic: hasWarning
        ? [
            {
              type: "text",
              left: "center",
              top: 8,
              style: {
                text: "⚠️ 预警中",
                fill: "#ef4444",
                fontSize: 13,
                fontWeight: "bold",
              },
            },
          ]
        : [],
      series: [
        {
          type: "gauge",
          startAngle: 200,
          endAngle: -20,
          min: 0,
          max: 100,
          center: ["50%", "60%"],
          radius: "85%",
          splitNumber: 10,
          itemStyle: {
            color: isGapWarning
              ? new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                  { offset: 0, color: "#dc2626" },
                  { offset: 0.5, color: "#ef4444" },
                  { offset: 1, color: "#b91c1c" },
                ])
              : new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                  { offset: 0, color: "#22c55e" },
                  { offset: 0.5, color: "#fbbf24" },
                  { offset: 1, color: "#ef4444" },
                ]),
          },
          progress: {
            show: true,
            width: 18,
          },
          pointer: {
            show: true,
            length: "60%",
            width: 5,
            itemStyle: { color: isGapWarning ? "#dc2626" : "#f97316" },
          },
          axisLine: {
            lineStyle: {
              width: 18,
              color: [[1, "rgba(249, 115, 22, 0.1)"]],
            },
          },
          axisTick: { show: false },
          splitLine: {
            length: 8,
            lineStyle: { color: "#fdba74", width: 2 },
          },
          axisLabel: {
            color: "#a8a29e",
            fontSize: 9,
            distance: -25,
          },
          anchor: {
            show: true,
            size: 16,
            itemStyle: {
              color: isGapWarning ? "#dc2626" : "#f97316",
              borderColor: "#fff",
              borderWidth: 2,
              shadowBlur: hasWarning ? 10 : 0,
              shadowColor: hasWarning ? "#ef4444" : "transparent",
            },
          },
          title: {
            show: true,
            offsetCenter: [0, "20%"],
            fontSize: 12,
            color: hasWarning ? "#fca5a5" : "#fdba74",
          },
          detail: {
            valueAnimation: false,
            fontSize: 20,
            fontWeight: "bold",
            offsetCenter: [0, "-5%"],
            color: isGapWarning
              ? "#ef4444"
              : region.gap > 0
                ? "#f87171"
                : "#4ade80",
            formatter: function () {
              return `${region.gap > 0 ? "缺口" : "盈余"} ${Math.abs(region.gap)}万吨`;
            },
          },
          data: [{ value: gapPercent, name: provName + "供需状况" }],
        },
      ],
    };

    gaugeChart.clear();
    gaugeChart.setOption(option);
  }

  function renderRecoveryChart() {
    const list = EggData.getRecoveryList(
      data,
      currentWeekIndex < 0 ? undefined : resolveWeekIndex(),
    ).map((d) => ({
      ...d,
      warning: EggData.checkProvinceWarning(data, d.name, warningConfig),
    }));

    const option = {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "axis",
        backgroundColor: "rgba(15, 23, 42, 0.95)",
        borderColor: "#8b5cf6",
        textStyle: { color: "#fed7aa" },
        axisPointer: { type: "shadow" },
        formatter: (params) => {
          const d = list.find((p) => p.name === params[0].name);
          let html = `${params[0].name}：<b>${params[0].value}%</b>`;
          if (d && d.warning && d.warning.hasWarning) {
            html += `<div style="margin-top:4px;color:#f87171;font-weight:600;">`;
            if (d.warning.isStreakUp)
              html += `⚠️ 连涨${d.warning.streakWeeks}周 `;
            if (d.warning.isStreakDown)
              html += `⚠️ 连跌${d.warning.streakWeeks}周 `;
            if (d.warning.isGapWarning)
              html += `⚠️ 缺口率${d.warning.gapRate}%`;
            html += `</div>`;
          }
          return html;
        },
      },
      grid: {
        left: "3%",
        right: "14%",
        top: "3%",
        bottom: "3%",
        containLabel: true,
      },
      xAxis: {
        type: "value",
        min: 0,
        max: 120,
        axisLine: { show: false },
        axisLabel: { color: "#a8a29e", fontSize: 10, formatter: "{value}%" },
        splitLine: { lineStyle: { color: "rgba(139, 92, 246, 0.08)" } },
      },
      yAxis: {
        type: "category",
        data: list.map((d) => d.name),
        axisLine: { lineStyle: { color: "#8b5cf6", opacity: 0.2 } },
        axisLabel: {
          color: (params) => {
            const d = list.find((p) => p.name === params);
            if (params === selectedProvince) return "#a78bfa";
            if (d && d.warning && d.warning.hasWarning) return "#f87171";
            return "#fdba74";
          },
          fontSize: 10,
          fontWeight: (params) => {
            const d = list.find((p) => p.name === params);
            if (
              params === selectedProvince ||
              (d && d.warning && d.warning.hasWarning)
            )
              return "bold";
            return "normal";
          },
        },
        axisTick: { show: false },
      },
      series: [
        {
          type: "bar",
          barWidth: 9,
          data: list.map((d, i) => ({
            value: d.value,
            itemStyle: {
              color:
                d.name === selectedProvince
                  ? new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                      { offset: 0, color: "#a78bfa" },
                      { offset: 1, color: "#ddd6fe" },
                    ])
                  : d.warning && d.warning.hasWarning
                    ? new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                        { offset: 0, color: "#dc2626" },
                        { offset: 1, color: "#fca5a5" },
                      ])
                    : new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                        {
                          offset: 0,
                          color:
                            d.value >= 95
                              ? "#22c55e"
                              : d.value >= 80
                                ? "#8b5cf6"
                                : d.value >= 60
                                  ? "#f59e0b"
                                  : "#ef4444",
                        },
                        {
                          offset: 1,
                          color:
                            d.value >= 95
                              ? "#86efac"
                              : d.value >= 80
                                ? "#c4b5fd"
                                : d.value >= 60
                                  ? "#fcd34d"
                                  : "#fca5a5",
                        },
                      ]),
              borderRadius: [0, 4, 4, 0],
              shadowBlur: d.warning && d.warning.hasWarning ? 12 : 0,
              shadowColor:
                d.warning && d.warning.hasWarning ? "#ef4444" : "transparent",
            },
          })),
          label: {
            show: true,
            position: "right",
            color: (params) => {
              const d = list.find((p) => p.name === params.name);
              if (d && d.warning && d.warning.hasWarning) return "#f87171";
              return "#a78bfa";
            },
            fontSize: 10,
            fontWeight: "bold",
            formatter: (params) => {
              const d = list.find((p) => p.name === params.name);
              if (d && d.warning && d.warning.hasWarning) {
                return `${params.value}% ⚠️`;
              }
              return `${params.value}%`;
            },
          },
          markLine: {
            silent: true,
            symbol: "none",
            lineStyle: { color: "#22c55e", type: "dashed", width: 1 },
            data: [{ xAxis: 100 }],
          },
        },
      ],
    };

    recoveryChart.setOption(option, true);

    recoveryChart.off("click");
    recoveryChart.on("click", function (params) {
      if (params.name) {
        selectProvince(params.name);
      }
    });
  }

  function renderWarningList() {
    const warnings = EggData.getWarnings(data, warningConfig);
    const listEl = document.getElementById("warning-list");

    const items = warnings
      .map((w) => {
        let badgeClass = "badge-warning";
        let badgeText = "";
        let warningType = "";

        if (w.isStreakWarning) {
          if (w.direction === "up") {
            badgeClass = w.weeks >= 4 ? "badge-danger" : "badge-warning";
            badgeText = `连涨${w.weeks}周`;
            warningType = "price-up";
          } else if (w.direction === "down") {
            badgeClass = "badge-success";
            badgeText = `连跌${w.weeks}周`;
            warningType = "price-down";
          }
        } else if (w.isGapWarning) {
          badgeClass = w.gapRate > 0 ? "badge-danger" : "badge-warning";
          badgeText = `缺口${Math.abs(w.gapRate)}%`;
          warningType = "gap";
        }

        const hasMultipleWarnings = w.isStreakWarning && w.isGapWarning;
        const extraBadge = hasMultipleWarnings
          ? `<span class="warning-badge ${w.gapRate > 0 ? "badge-danger" : "badge-warning"} ml-1">缺口${Math.abs(w.gapRate)}%</span>`
          : "";

        return `
            <div class="warning-item ${w.isGapWarning ? "warning-item-gap" : ""}" data-province="${w.province}">
                <div class="warning-province">
                    ${w.province}
                    ${hasMultipleWarnings ? '<span class="text-red-400 ml-1">⚠️×2</span>' : ""}
                </div>
                <div class="warning-info">
                    <span class="text-sm text-orange-200">${w.currentPrice}元/斤</span>
                    <span class="warning-badge ${badgeClass}">
                        ${badgeText}
                    </span>
                    ${extraBadge}
                </div>
            </div>
        `;
      })
      .join("");

    if (warnings.length === 0) {
      listEl.innerHTML = `
        <div class="flex items-center justify-center h-full text-gray-500 text-sm">
          <span class="mr-2">✅</span>当前无预警
        </div>
      `;
    } else {
      listEl.innerHTML = `<div class="warning-scroll-inner">${items}${items}</div>`;
    }

    listEl.querySelectorAll(".warning-item").forEach(function (el) {
      el.addEventListener("click", function () {
        const prov = el.getAttribute("data-province");
        if (prov) selectProvince(prov);
      });
    });
  }

  function renderStatsGrid() {
    const priceData = EggData.getPriceData(
      data,
      selectedProvince,
      currentPeriod,
      currentWeekIndex < 0 ? undefined : resolveWeekIndex(),
    );
    const current = priceData.current;
    const lastYear = priceData.lastYear;
    const latest = current[current.length - 1];
    const avg = (current.reduce((a, b) => a + b, 0) / current.length).toFixed(
      2,
    );
    const max = Math.max(...current).toFixed(2);
    const min = Math.min(...current).toFixed(2);
    const mom =
      current.length > 1
        ? (
            ((current[current.length - 1] - current[current.length - 2]) /
              current[current.length - 2]) *
            100
          ).toFixed(2)
        : "0.00";
    const yoy =
      lastYear.length > 0
        ? (
            ((current[current.length - 1] - lastYear[lastYear.length - 1]) /
              lastYear[lastYear.length - 1]) *
            100
          ).toFixed(2)
        : "0.00";

    const stockData = EggData.getStockData(
      data,
      selectedProvince,
      currentPeriod,
      currentWeekIndex < 0 ? undefined : resolveWeekIndex(),
    );
    const stockVal = stockData.stock[stockData.stock.length - 1];
    const stockMom =
      stockData.stock.length > 1
        ? (
            ((stockData.stock[stockData.stock.length - 1] -
              stockData.stock[stockData.stock.length - 2]) /
              stockData.stock[stockData.stock.length - 2]) *
            100
          ).toFixed(2)
        : "0.00";

    const gapData = EggData.getGapData(data, selectedProvince || "河北");

    const areaName = selectedProvince || "全国";
    const stats = [
      {
        label: areaName + "均价",
        value: `${latest}`,
        unit: "元/斤",
        change: mom,
        changeLabel: "环比",
      },
      {
        label: "周期均价",
        value: `${avg}`,
        unit: "元/斤",
        change: yoy,
        changeLabel: "同比",
      },
      { label: "最高价格", value: `${max}`, unit: "元/斤", change: null },
      { label: "最低价格", value: `${min}`, unit: "元/斤", change: null },
      {
        label: "蛋鸡存栏",
        value: `${stockVal}`,
        unit: "亿只",
        change: stockMom,
        changeLabel: "周环比",
      },
      {
        label: "供需缺口",
        value: `${Math.abs(gapData.gap)}`,
        unit: "万吨",
        change: gapData.gap > 0 ? "缺口" : "盈余",
        isGap: true,
      },
    ];

    document.getElementById("stats-grid").innerHTML = stats
      .map(
        (s) => `
            <div class="stat-card">
                <div class="stat-label">${s.label}</div>
                <div class="stat-value">${s.value}<span class="text-xs text-orange-300 ml-1 font-normal">${s.unit}</span></div>
                ${
                  s.change !== null
                    ? `<div class="stat-change ${s.isGap ? (gapData.gap > 0 ? "stat-up" : "stat-down") : s.isPercent ? (parseFloat(s.change) >= 100 ? "stat-down" : "stat-up") : parseFloat(s.change) >= 0 ? "stat-up" : "stat-down"}">
                    ${s.isGap ? s.change : s.isPercent ? "恢复 " + s.change + "%" : s.changeLabel + " " + (parseFloat(s.change) >= 0 ? "↑" : "↓") + " " + Math.abs(s.change) + "%"}
                </div>`
                    : ""
                }
            </div>
        `,
      )
      .join("");
  }

  function startAutoSwitch() {
    const views = [
      {
        id: 0,
        key: "price",
        title: "鸡蛋平均价周度走势",
        el: "center-chart",
        chart: () => centerChart,
      },
      {
        id: 1,
        key: "stock",
        title: "蛋鸡存栏量与补栏淘汰对比",
        el: "center-chart-2",
        chart: () => centerChart2,
      },
      {
        id: 2,
        key: "recovery",
        title: "存栏恢复进度走势",
        el: "center-chart-3",
        chart: () => centerChart3,
      },
    ];

    function switchView() {
      currentCenterView = (currentCenterView + 1) % views.length;
      applyCenterView(views);
    }

    applyCenterView(views);
    autoSwitchTimer = setInterval(switchView, 8000);
  }

  function applyCenterView(views) {
    const v = views[currentCenterView];
    const areaName = selectedProvince || "全国";
    document.getElementById("center-title").textContent = areaName + v.title;
    views.forEach(function (vv) {
      const el = document.getElementById(vv.el);
      if (vv.id === currentCenterView) {
        el.classList.remove("hidden");
        el.classList.add("chart-highlight");
        setTimeout(() => vv.chart() && vv.chart().resize(), 50);
        setTimeout(() => el.classList.remove("chart-highlight"), 600);
      } else {
        el.classList.add("hidden");
      }
    });
  }

  function selectProvince(province) {
    stopAutoPlay();
    selectedProvince = province || null;
    updateProvinceDisplay();
    renderAll();
  }

  function resetProvince() {
    selectedProvince = null;
    updateProvinceDisplay();
    renderAll();
  }

  function setWeekIndex(idx) {
    currentWeekIndex = idx;
    document.getElementById("timeline-slider").value = resolveWeekIndex();
    renderAll();
  }

  function startAutoPlay() {
    if (isPlaying) return;
    isPlaying = true;
    document.getElementById("play-icon").textContent = "⏸";
    const speed = parseInt(document.getElementById("play-speed").value);
    const maxIdx =
      (currentPeriod === "month" ? data.labels4 : data.labels13).length - 1;

    function step() {
      if (!isPlaying) return;
      let next = resolveWeekIndex() + 1;
      if (next > maxIdx) next = 0;
      setWeekIndex(next);
      playTimer = setTimeout(step, speed);
    }
    playTimer = setTimeout(step, speed);
  }

  function stopAutoPlay() {
    isPlaying = false;
    document.getElementById("play-icon").textContent = "▶";
    if (playTimer) {
      clearTimeout(playTimer);
      playTimer = null;
    }
  }

  function togglePlay() {
    if (isPlaying) stopAutoPlay();
    else startAutoPlay();
  }

  function resetTimeline() {
    stopAutoPlay();
    setWeekIndex(-1);
  }

  function bindEvents() {
    document.getElementById("btn-month").addEventListener("click", () => {
      currentPeriod = "month";
      document.getElementById("btn-month").classList.add("active");
      document.getElementById("btn-quarter").classList.remove("active");
      const max = data.labels4.length - 1;
      document.getElementById("timeline-slider").max = max;
      if (currentWeekIndex > max || currentWeekIndex < 0)
        currentWeekIndex = max;
      initTimelineTicks();
      renderAll();
    });

    document.getElementById("btn-quarter").addEventListener("click", () => {
      currentPeriod = "quarter";
      document.getElementById("btn-quarter").classList.add("active");
      document.getElementById("btn-month").classList.remove("active");
      const max = data.labels13.length - 1;
      document.getElementById("timeline-slider").max = max;
      if (currentWeekIndex > max || currentWeekIndex < 0)
        currentWeekIndex = max;
      initTimelineTicks();
      renderAll();
    });

    document
      .getElementById("btn-reset-province")
      .addEventListener("click", resetProvince);

    document.getElementById("close-modal").addEventListener("click", () => {
      document.getElementById("province-modal").classList.remove("show");
    });

    document.getElementById("province-modal").addEventListener("click", (e) => {
      if (e.target.id === "province-modal") {
        document.getElementById("province-modal").classList.remove("show");
      }
    });

    document
      .getElementById("timeline-slider")
      .addEventListener("input", function (e) {
        stopAutoPlay();
        currentWeekIndex = parseInt(e.target.value);
        renderAll();
      });

    document.getElementById("btn-play").addEventListener("click", togglePlay);
    document
      .getElementById("btn-reset-timeline")
      .addEventListener("click", resetTimeline);
    document
      .getElementById("play-speed")
      .addEventListener("change", function () {
        if (isPlaying) {
          stopAutoPlay();
          startAutoPlay();
        }
      });
  }

  function bindConfigEvents() {
    document
      .getElementById("btn-warning-config")
      .addEventListener("click", openConfigModal);
    document
      .getElementById("close-config-modal")
      .addEventListener("click", closeConfigModal);
    document.getElementById("config-modal").addEventListener("click", (e) => {
      if (e.target.id === "config-modal") closeConfigModal();
    });

    const upSlider = document.getElementById("config-up-weeks");
    const downSlider = document.getElementById("config-down-weeks");
    const gapSlider = document.getElementById("config-gap-rate");

    upSlider.addEventListener("input", updateConfigUI);
    downSlider.addEventListener("input", updateConfigUI);
    gapSlider.addEventListener("input", updateConfigUI);

    document
      .getElementById("btn-config-reset")
      .addEventListener("click", resetConfig);
    document
      .getElementById("btn-config-save")
      .addEventListener("click", saveConfig);
  }

  function openConfigModal() {
    if (!warningConfig) warningConfig = EggData.loadWarningConfig();

    document.getElementById("config-up-weeks").value =
      warningConfig.consecutiveUpWeeks;
    document.getElementById("config-down-weeks").value =
      warningConfig.consecutiveDownWeeks;
    document.getElementById("config-gap-rate").value =
      warningConfig.gapRateThreshold;
    updateConfigUI();

    document.getElementById("config-modal").classList.remove("hidden");
    document.getElementById("config-modal").classList.add("flex");
  }

  function closeConfigModal() {
    document.getElementById("config-modal").classList.add("hidden");
    document.getElementById("config-modal").classList.remove("flex");
  }

  function updateConfigUI() {
    const upWeeks = parseInt(document.getElementById("config-up-weeks").value);
    const downWeeks = parseInt(
      document.getElementById("config-down-weeks").value,
    );
    const gapRate = parseInt(document.getElementById("config-gap-rate").value);

    document.getElementById("config-up-value").textContent = `${upWeeks} 周`;
    document.getElementById("config-down-value").textContent =
      `${downWeeks} 周`;
    document.getElementById("config-gap-value").textContent = `${gapRate} %`;

    document.getElementById("config-desc-up").innerHTML =
      `• 连涨 <b class="text-yellow-100">${upWeeks}</b> 周以上触发价格预警`;
    document.getElementById("config-desc-down").innerHTML =
      `• 连跌 <b class="text-yellow-100">${downWeeks}</b> 周以上触发价格预警`;
    document.getElementById("config-desc-gap").innerHTML =
      `• 供需缺口率超过 <b class="text-yellow-100">±${gapRate}%</b> 触发供需预警`;
  }

  function resetConfig() {
    const defaults = EggData.DEFAULT_WARNING_CONFIG;
    document.getElementById("config-up-weeks").value =
      defaults.consecutiveUpWeeks;
    document.getElementById("config-down-weeks").value =
      defaults.consecutiveDownWeeks;
    document.getElementById("config-gap-rate").value =
      defaults.gapRateThreshold;
    updateConfigUI();
    showToast("已恢复默认配置", "info");
  }

  function saveConfig() {
    const upWeeks = parseInt(document.getElementById("config-up-weeks").value);
    const downWeeks = parseInt(
      document.getElementById("config-down-weeks").value,
    );
    const gapRate = parseInt(document.getElementById("config-gap-rate").value);

    const newConfig = {
      consecutiveUpWeeks: upWeeks,
      consecutiveDownWeeks: downWeeks,
      gapRateThreshold: gapRate,
    };

    const saved = EggData.saveWarningConfig(newConfig);
    if (saved) {
      warningConfig = saved;
      lastGaugeKey = null;
      renderAll();
      closeConfigModal();
      showToast("预警规则已更新，所有图表已重新计算", "success");
    } else {
      showToast("保存失败，请重试", "error");
    }
  }

  function bindSnapshotEvents() {
    document
      .getElementById("btn-snapshot")
      .addEventListener("click", openSnapshotSaveModal);
    document
      .getElementById("close-snapshot-save-modal")
      .addEventListener("click", closeSnapshotSaveModal);
    document
      .getElementById("btn-snapshot-cancel")
      .addEventListener("click", closeSnapshotSaveModal);
    document
      .getElementById("btn-snapshot-confirm")
      .addEventListener("click", saveSnapshot);
    document
      .getElementById("snapshot-save-modal")
      .addEventListener("click", (e) => {
        if (e.target.id === "snapshot-save-modal") closeSnapshotSaveModal();
      });

    document
      .getElementById("btn-snapshot-manage")
      .addEventListener("click", openSnapshotManageModal);
    document
      .getElementById("close-snapshot-manage-modal")
      .addEventListener("click", closeSnapshotManageModal);
    document
      .getElementById("btn-snapshot-manage-close")
      .addEventListener("click", closeSnapshotManageModal);
    document
      .getElementById("snapshot-manage-modal")
      .addEventListener("click", (e) => {
        if (e.target.id === "snapshot-manage-modal") closeSnapshotManageModal();
      });

    document
      .getElementById("btn-snapshot-import")
      .addEventListener("click", openSnapshotImportModal);
    document
      .getElementById("close-snapshot-import-modal")
      .addEventListener("click", closeSnapshotImportModal);
    document
      .getElementById("btn-snapshot-import-cancel")
      .addEventListener("click", closeSnapshotImportModal);
    document
      .getElementById("btn-snapshot-import-parse")
      .addEventListener("click", parseSnapshotShareCode);
    document
      .getElementById("btn-snapshot-import-confirm")
      .addEventListener("click", applyParsedSnapshot);
    document
      .getElementById("snapshot-import-modal")
      .addEventListener("click", (e) => {
        if (e.target.id === "snapshot-import-modal") closeSnapshotImportModal();
      });

    document
      .getElementById("close-share-code-modal")
      .addEventListener("click", closeShareCodeModal);
    document
      .getElementById("btn-close-share-code")
      .addEventListener("click", closeShareCodeModal);
    document
      .getElementById("btn-copy-share-code")
      .addEventListener("click", copyShareCode);
    document
      .getElementById("share-code-modal")
      .addEventListener("click", (e) => {
        if (e.target.id === "share-code-modal") closeShareCodeModal();
      });

    document
      .getElementById("btn-confirm-cancel")
      .addEventListener("click", () => handleConfirm(false));
    document
      .getElementById("btn-confirm-ok")
      .addEventListener("click", () => handleConfirm(true));
  }

  function openSnapshotSaveModal() {
    const now = new Date();
    const defaultName = `${selectedProvince || "全国"}_${currentPeriod === "month" ? "月" : "季"}度_${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
    document.getElementById("snapshot-name").value = defaultName;
    document.getElementById("snapshot-note").value = "";

    document.getElementById("snapshot-save-modal").classList.remove("hidden");
    document.getElementById("snapshot-save-modal").classList.add("flex");
  }

  function closeSnapshotSaveModal() {
    document.getElementById("snapshot-save-modal").classList.add("hidden");
    document.getElementById("snapshot-save-modal").classList.remove("flex");
  }

  function saveSnapshot() {
    const name = document.getElementById("snapshot-name").value.trim();
    const note = document.getElementById("snapshot-note").value.trim();

    if (!name) {
      showToast("请输入快照名称", "error");
      return;
    }

    const priceData = EggData.getPriceData(
      data,
      selectedProvince,
      currentPeriod,
    );
    const stockData = EggData.getStockData(
      data,
      selectedProvince,
      currentPeriod,
    );
    const gapData = EggData.getGapData(data, selectedProvince || "河北");

    const current = priceData.current;
    const lastYear = priceData.lastYear;
    const latest = current[current.length - 1];
    const avg = (current.reduce((a, b) => a + b, 0) / current.length).toFixed(
      2,
    );
    const max = Math.max(...current).toFixed(2);
    const min = Math.min(...current).toFixed(2);
    const mom =
      current.length > 1
        ? (
            ((current[current.length - 1] - current[current.length - 2]) /
              current[current.length - 2]) *
            100
          ).toFixed(2)
        : "0.00";
    const yoy =
      lastYear.length > 0
        ? (
            ((current[current.length - 1] - lastYear[lastYear.length - 1]) /
              lastYear[lastYear.length - 1]) *
            100
          ).toFixed(2)
        : "0.00";

    const stockVal = stockData.stock[stockData.stock.length - 1];

    const snapshotData = {
      name: name,
      note: note,
      viewState: {
        selectedProvince: selectedProvince,
        currentPeriod: currentPeriod,
        currentWeekIndex: currentWeekIndex,
        currentCenterView: currentCenterView,
      },
      warningConfig: { ...warningConfig },
      keyMetrics: {
        areaName: selectedProvince || "全国",
        latestPrice: latest,
        avgPrice: parseFloat(avg),
        maxPrice: parseFloat(max),
        minPrice: parseFloat(min),
        mom: parseFloat(mom),
        yoy: parseFloat(yoy),
        stock: stockVal,
        gap: gapData.gap,
        gapRate: parseFloat(((gapData.gap / gapData.supply) * 100).toFixed(2)),
      },
      warnings: EggData.getWarnings(data, warningConfig).slice(0, 10),
    };

    const saved = EggData.saveSnapshot(snapshotData);
    if (saved) {
      closeSnapshotSaveModal();
      showToast(`快照「${name}」保存成功`, "success");
    } else {
      showToast("保存失败，请重试", "error");
    }
  }

  function openSnapshotManageModal() {
    renderSnapshotList();
    document.getElementById("snapshot-manage-modal").classList.remove("hidden");
    document.getElementById("snapshot-manage-modal").classList.add("flex");
  }

  function closeSnapshotManageModal() {
    document.getElementById("snapshot-manage-modal").classList.add("hidden");
    document.getElementById("snapshot-manage-modal").classList.remove("flex");
  }

  function renderSnapshotList() {
    const snapshots = EggData.loadSnapshots();
    const listEl = document.getElementById("snapshot-list");

    if (snapshots.length === 0) {
      listEl.innerHTML = `
        <div class="text-center text-gray-500 py-8">
          暂无保存的快照，点击「保存快照」创建第一个
        </div>
      `;
      return;
    }

    const html = snapshots
      .map((s) => {
        const date = new Date(s.createdAt);
        const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")} ${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
        const metrics = s.keyMetrics || {};

        return `
          <div class="snapshot-card" data-id="${s.id}">
            <div class="flex items-start justify-between">
              <div class="flex-1">
                <div class="flex items-center gap-2 mb-1">
                  <span class="text-lg">📸</span>
                  <h3 class="text-yellow-100 font-bold text-base">${s.name}</h3>
                  <span class="text-xs text-gray-500">${dateStr}</span>
                </div>
                ${s.note ? `<p class="text-sm text-orange-300/70 mb-2">${s.note}</p>` : ""}
                <div class="flex flex-wrap gap-3 text-xs">
                  <span class="px-2 py-1 bg-orange-500/10 rounded text-orange-300">
                    ${metrics.areaName || "全国"} · ${s.viewState.currentPeriod === "month" ? "月度" : "季度"}
                  </span>
                  <span class="px-2 py-1 bg-yellow-500/10 rounded text-yellow-300">
                    均价 ${metrics.latestPrice || "-"}元/斤
                  </span>
                  <span class="px-2 py-1 ${(metrics.mom || 0) >= 0 ? "bg-red-500/10 text-red-300" : "bg-green-500/10 text-green-300"} rounded">
                    环比 ${metrics.mom || 0}%
                  </span>
                  <span class="px-2 py-1 bg-purple-500/10 rounded text-purple-300">
                    预警 ${s.warnings ? s.warnings.length : 0}个
                  </span>
                </div>
              </div>
              <div class="flex items-center gap-2 ml-4">
                <button class="snapshot-btn snapshot-btn-share" data-id="${s.id}" title="生成分享码">
                  🔗 分享
                </button>
                <button class="snapshot-btn snapshot-btn-apply" data-id="${s.id}" title="应用快照">
                  ✨ 应用
                </button>
                <button class="snapshot-btn snapshot-btn-delete" data-id="${s.id}" title="删除快照">
                  🗑️
                </button>
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    listEl.innerHTML = html;

    listEl.querySelectorAll(".snapshot-btn-apply").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        applySnapshot(id);
      });
    });

    listEl.querySelectorAll(".snapshot-btn-share").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        shareSnapshot(id);
      });
    });

    listEl.querySelectorAll(".snapshot-btn-delete").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        deleteSnapshot(id);
      });
    });
  }

  function applySnapshot(snapshotId) {
    const snapshots = EggData.loadSnapshots();
    const snapshot = snapshots.find((s) => s.id === snapshotId);
    if (!snapshot) {
      showToast("快照不存在", "error");
      return;
    }

    if (snapshot.viewState) {
      selectedProvince = snapshot.viewState.selectedProvince;
      currentPeriod = snapshot.viewState.currentPeriod;
      currentWeekIndex = snapshot.viewState.currentWeekIndex;
      currentCenterView = snapshot.viewState.currentCenterView || 0;
    }

    if (snapshot.warningConfig) {
      warningConfig = EggData.saveWarningConfig(snapshot.warningConfig);
    }

    const max =
      data[currentPeriod === "month" ? "labels4" : "labels13"].length - 1;
    document.getElementById("timeline-slider").max = max;
    if (currentWeekIndex > max || currentWeekIndex < 0) currentWeekIndex = max;

    document
      .getElementById("btn-month")
      .classList.toggle("active", currentPeriod === "month");
    document
      .getElementById("btn-quarter")
      .classList.toggle("active", currentPeriod === "quarter");

    lastGaugeKey = null;
    initTimelineTicks();
    updateProvinceDisplay();
    renderAll();
    closeSnapshotManageModal();
    showToast(`快照「${snapshot.name}」已应用`, "success");
  }

  function shareSnapshot(snapshotId) {
    const snapshots = EggData.loadSnapshots();
    const snapshot = snapshots.find((s) => s.id === snapshotId);
    if (!snapshot) {
      showToast("快照不存在", "error");
      return;
    }

    const shareCode = EggData.exportSnapshotToShare(snapshot);
    if (shareCode) {
      navigator.clipboard
        .writeText(shareCode)
        .then(() => {
          showToast("分享码已复制到剪贴板", "success");
        })
        .catch(() => {
          showShareCodeModal(shareCode);
        });
    } else {
      showToast("生成分享码失败", "error");
    }
  }

  function showShareCodeModal(shareCode) {
    document.getElementById("share-code-text").value = shareCode;
    document.getElementById("share-code-modal").classList.remove("hidden");
    document.getElementById("share-code-modal").classList.add("flex");
  }

  function closeShareCodeModal() {
    document.getElementById("share-code-modal").classList.add("hidden");
    document.getElementById("share-code-modal").classList.remove("flex");
  }

  function copyShareCode() {
    const shareCode = document.getElementById("share-code-text").value;
    navigator.clipboard
      .writeText(shareCode)
      .then(() => {
        showToast("分享码已复制到剪贴板", "success");
      })
      .catch(() => {
        showToast("复制失败，请手动复制", "error");
      });
  }

  let confirmCallback = null;

  function showConfirmModal(message, callback) {
    document.getElementById("confirm-message").textContent = message;
    confirmCallback = callback;
    document.getElementById("confirm-modal").classList.remove("hidden");
    document.getElementById("confirm-modal").classList.add("flex");
  }

  function handleConfirm(confirmed) {
    document.getElementById("confirm-modal").classList.add("hidden");
    document.getElementById("confirm-modal").classList.remove("flex");
    if (confirmCallback) {
      confirmCallback(confirmed);
      confirmCallback = null;
    }
  }

  function deleteSnapshot(snapshotId) {
    showConfirmModal("确定要删除这个快照吗？此操作不可恢复。", (confirmed) => {
      if (!confirmed) return;

      const success = EggData.deleteSnapshot(snapshotId);
      if (success) {
        renderSnapshotList();
        showToast("快照已删除", "success");
      } else {
        showToast("删除失败", "error");
      }
    });
  }

  function openSnapshotImportModal() {
    document.getElementById("snapshot-import-code").value = "";
    document.getElementById("snapshot-import-preview").classList.add("hidden");
    document.getElementById("snapshot-import-error").classList.add("hidden");
    document.getElementById("btn-snapshot-import-confirm").disabled = true;
    parsedSnapshotData = null;

    document.getElementById("snapshot-import-modal").classList.remove("hidden");
    document.getElementById("snapshot-import-modal").classList.add("flex");
  }

  function closeSnapshotImportModal() {
    document.getElementById("snapshot-import-modal").classList.add("hidden");
    document.getElementById("snapshot-import-modal").classList.remove("flex");
    parsedSnapshotData = null;
  }

  function parseSnapshotShareCode() {
    const code = document.getElementById("snapshot-import-code").value.trim();
    if (!code) {
      showToast("请输入分享码", "error");
      return;
    }

    const snapshot = EggData.importSnapshotFromShare(code);
    if (!snapshot) {
      document
        .getElementById("snapshot-import-preview")
        .classList.add("hidden");
      document
        .getElementById("snapshot-import-error")
        .classList.remove("hidden");
      document.getElementById("btn-snapshot-import-confirm").disabled = true;
      parsedSnapshotData = null;
      return;
    }

    parsedSnapshotData = snapshot;
    document.getElementById("snapshot-import-error").classList.add("hidden");
    document
      .getElementById("snapshot-import-preview")
      .classList.remove("hidden");

    const date = new Date(snapshot.createdAt);
    const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    const metrics = snapshot.keyMetrics || {};
    const view = snapshot.viewState || {};

    document.getElementById("snapshot-import-preview-content").innerHTML = `
      <div><b>快照名称：</b>${snapshot.name}</div>
      ${snapshot.note ? `<div><b>备注：</b>${snapshot.note}</div>` : ""}
      <div><b>创建时间：</b>${dateStr}</div>
      <div><b>区域：</b>${view.selectedProvince || "全国"}</div>
      <div><b>时间口径：</b>${view.currentPeriod === "month" ? "近一个月" : "近一个季度"}</div>
      <div><b>均价：</b>${metrics.latestPrice || "-"} 元/斤</div>
      <div><b>预警数量：</b>${snapshot.warnings ? snapshot.warnings.length : 0}个</div>
    `;

    document.getElementById("btn-snapshot-import-confirm").disabled = false;
  }

  function applyParsedSnapshot() {
    if (!parsedSnapshotData) {
      showToast("请先解析有效的分享码", "error");
      return;
    }

    const saved = EggData.saveSnapshot(parsedSnapshotData);
    if (!saved) {
      showToast("保存快照失败", "error");
      return;
    }

    if (parsedSnapshotData.viewState) {
      selectedProvince = parsedSnapshotData.viewState.selectedProvince;
      currentPeriod = parsedSnapshotData.viewState.currentPeriod;
      currentWeekIndex = parsedSnapshotData.viewState.currentWeekIndex;
      currentCenterView = parsedSnapshotData.viewState.currentCenterView || 0;
    }

    if (parsedSnapshotData.warningConfig) {
      warningConfig = EggData.saveWarningConfig(
        parsedSnapshotData.warningConfig,
      );
    }

    const max =
      data[currentPeriod === "month" ? "labels4" : "labels13"].length - 1;
    document.getElementById("timeline-slider").max = max;
    if (currentWeekIndex > max || currentWeekIndex < 0) currentWeekIndex = max;

    document
      .getElementById("btn-month")
      .classList.toggle("active", currentPeriod === "month");
    document
      .getElementById("btn-quarter")
      .classList.toggle("active", currentPeriod === "quarter");

    lastGaugeKey = null;
    initTimelineTicks();
    updateProvinceDisplay();
    renderAll();
    closeSnapshotImportModal();
    showToast(`快照「${parsedSnapshotData.name}」已应用`, "success");
    parsedSnapshotData = null;
  }

  function showToast(message, type = "info") {
    const toast = document.getElementById("toast");
    const content = document.getElementById("toast-content");

    const bgColors = {
      success: "bg-green-600 text-white",
      error: "bg-red-600 text-white",
      info: "bg-blue-600 text-white",
      warning: "bg-yellow-600 text-white",
    };

    content.className = `px-6 py-3 rounded-lg shadow-lg text-sm font-medium ${bgColors[type] || bgColors.info}`;
    content.textContent = message;

    toast.classList.remove("hidden");

    setTimeout(() => {
      toast.classList.add("hidden");
    }, 3000);
  }

  function showProvinceModal(province) {
    document.getElementById("modal-title").textContent =
      `${province} - 详细数据`;
    document.getElementById("province-modal").classList.add("show");

    if (!modalChart) {
      modalChart = echarts.init(document.getElementById("modal-chart"));
    }

    const labels = EggData.getLabels(data, currentPeriod);
    const priceData = EggData.getPriceData(data, province, currentPeriod);
    const stockData = EggData.getStockData(data, province, currentPeriod);
    const current = priceData.current;
    const lastYear = priceData.lastYear;

    const option = {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "axis",
        backgroundColor: "rgba(15, 23, 42, 0.95)",
        borderColor: "#f97316",
        textStyle: { color: "#fed7aa" },
      },
      legend: {
        data: ["本年价格", "去年同期", "恢复进度"],
        textStyle: { color: "#fdba74" },
        top: 0,
      },
      grid: {
        left: "3%",
        right: "4%",
        top: "12%",
        bottom: "3%",
        containLabel: true,
      },
      xAxis: {
        type: "category",
        data: labels,
        axisLine: { lineStyle: { color: "#f97316", opacity: 0.3 } },
        axisLabel: { color: "#fdba74" },
      },
      yAxis: [
        {
          type: "value",
          name: "元/斤",
          nameTextStyle: { color: "#a8a29e" },
          axisLine: { show: false },
          axisLabel: { color: "#a8a29e" },
          splitLine: { lineStyle: { color: "rgba(249, 115, 22, 0.1)" } },
        },
        {
          type: "value",
          name: "恢复率%",
          nameTextStyle: { color: "#a8a29e" },
          axisLine: { show: false },
          axisLabel: { color: "#a8a29e", formatter: "{value}%" },
          splitLine: { show: false },
          min: 0,
          max: 120,
        },
      ],
      series: [
        {
          name: "本年价格",
          type: "line",
          smooth: true,
          symbol: "circle",
          symbolSize: 10,
          lineStyle: { width: 3, color: "#f97316" },
          itemStyle: { color: "#f97316", borderColor: "#fff", borderWidth: 2 },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: "rgba(249, 115, 22, 0.4)" },
              { offset: 1, color: "rgba(249, 115, 22, 0.02)" },
            ]),
          },
          data: current,
          markPoint: {
            data: [
              { type: "max", name: "最高", itemStyle: { color: "#ef4444" } },
              { type: "min", name: "最低", itemStyle: { color: "#22c55e" } },
            ],
          },
        },
        {
          name: "去年同期",
          type: "line",
          smooth: true,
          symbol: "diamond",
          lineStyle: { width: 2, color: "#94a3b8", type: "dashed" },
          itemStyle: { color: "#94a29e" },
          data: lastYear,
        },
        {
          name: "恢复进度",
          type: "line",
          yAxisIndex: 1,
          smooth: true,
          lineStyle: { width: 2, color: "#8b5cf6" },
          itemStyle: { color: "#8b5cf6" },
          data: stockData.recovery,
        },
      ],
    };

    modalChart.setOption(option, true);

    setTimeout(() => modalChart.resize(), 100);

    const latest = current[current.length - 1];
    const avg = (current.reduce((a, b) => a + b, 0) / current.length).toFixed(
      2,
    );
    const mom =
      current.length > 1
        ? (
            ((current[current.length - 1] - current[current.length - 2]) /
              current[current.length - 2]) *
            100
          ).toFixed(2)
        : "0.00";
    const rec = stockData.recovery[stockData.recovery.length - 1];

    document.getElementById("modal-stats").innerHTML = `
            <div class="modal-stat-card">
                <div class="modal-stat-label">最新价格</div>
                <div class="modal-stat-value">${latest}</div>
                <div class="modal-stat-sub">元/斤</div>
            </div>
            <div class="modal-stat-card">
                <div class="modal-stat-label">周期均价</div>
                <div class="modal-stat-value">${avg}</div>
                <div class="modal-stat-sub">元/斤</div>
            </div>
            <div class="modal-stat-card">
                <div class="modal-stat-label">周环比</div>
                <div class="modal-stat-value" style="color: ${parseFloat(mom) >= 0 ? "#f87171" : "#4ade80"}">${parseFloat(mom) >= 0 ? "+" : ""}${mom}%</div>
                <div class="modal-stat-sub">${parseFloat(mom) >= 0 ? "上涨" : "下跌"}</div>
            </div>
            <div class="modal-stat-card">
                <div class="modal-stat-label">存栏恢复</div>
                <div class="modal-stat-value" style="color: ${parseFloat(rec) >= 100 ? "#22c55e" : "#f59e0b"}">${rec}%</div>
                <div class="modal-stat-sub">${parseFloat(rec) >= 100 ? "超额恢复" : "恢复中"}</div>
            </div>
        `;
  }

  return {
    init: init,
    showProvinceModal: showProvinceModal,
    selectProvince: selectProvince,
    openConfigModal: openConfigModal,
    openSnapshotSaveModal: openSnapshotSaveModal,
    openSnapshotManageModal: openSnapshotManageModal,
    openSnapshotImportModal: openSnapshotImportModal,
    getWarningConfig: () => warningConfig,
  };
})();

window.App = App;

function startApp() {
  if (typeof EggData !== "undefined" && typeof echarts !== "undefined") {
    App.init();
  } else {
    setTimeout(startApp, 50);
  }
}
startApp();
