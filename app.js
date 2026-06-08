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
    initCharts();
    initTimelineTicks();
    renderAll();
    bindEvents();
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
    document.getElementById("center-title").textContent =
      currentCenterView === 0
        ? areaName + "鸡蛋平均价周度走势"
        : currentCenterView === 1
          ? areaName + "蛋鸡存栏量与补栏淘汰对比"
          : areaName + "存栏恢复进度走势";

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
        return {
          name: prov,
          value: prices[idx],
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
        formatter: (params) =>
          `${params[0].name}：<b>${params[0].value}</b> 元/斤`,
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
            return params === selectedProvince ? "#fbbf24" : "#fdba74";
          },
          fontSize: 11,
          fontWeight: (params) =>
            params === selectedProvince ? "bold" : "normal",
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
            },
          })),
          label: {
            show: true,
            position: "right",
            color: "#fbbf24",
            fontSize: 10,
            fontWeight: "bold",
            formatter: "{c}",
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
    const currentKey = `${provName}|${region.gap}|${region.supply}`;
    if (currentKey === lastGaugeKey) {
      return;
    }
    lastGaugeKey = currentKey;

    const option = {
      backgroundColor: "transparent",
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
            color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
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
            itemStyle: { color: "#f97316" },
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
              color: "#f97316",
              borderColor: "#fff",
              borderWidth: 2,
            },
          },
          title: {
            show: true,
            offsetCenter: [0, "20%"],
            fontSize: 12,
            color: "#fdba74",
          },
          detail: {
            valueAnimation: false,
            fontSize: 20,
            fontWeight: "bold",
            offsetCenter: [0, "-5%"],
            color: region.gap > 0 ? "#f87171" : "#4ade80",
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
    );

    const option = {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "axis",
        backgroundColor: "rgba(15, 23, 42, 0.95)",
        borderColor: "#8b5cf6",
        textStyle: { color: "#fed7aa" },
        axisPointer: { type: "shadow" },
        formatter: (params) => `${params[0].name}：<b>${params[0].value}%</b>`,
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
          color: (params) =>
            params === selectedProvince ? "#a78bfa" : "#fdba74",
          fontSize: 10,
          fontWeight: (params) =>
            params === selectedProvince ? "bold" : "normal",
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
            },
          })),
          label: {
            show: true,
            position: "right",
            color: "#a78bfa",
            fontSize: 10,
            fontWeight: "bold",
            formatter: "{c}%",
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
    const warnings = EggData.getWarnings(data);
    const listEl = document.getElementById("warning-list");
    const items = warnings
      .map(
        (w) => `
            <div class="warning-item" data-province="${w.province}">
                <div class="warning-province">${w.province}</div>
                <div class="warning-info">
                    <span class="text-sm text-orange-200">${w.currentPrice}元/斤</span>
                    <span class="warning-badge ${w.direction === "up" ? (w.weeks >= 4 ? "badge-danger" : "badge-warning") : "badge-success"}">
                        ${w.direction === "up" ? "连涨" : "连跌"}${w.weeks}周
                    </span>
                </div>
            </div>
        `,
      )
      .join("");
    listEl.innerHTML = `<div class="warning-scroll-inner">${items}${items}</div>`;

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
