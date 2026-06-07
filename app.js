const App = (function () {
  let data;
  let currentPeriod = "month";
  let centerChart, centerChart2, barChart, gaugeChart, modalChart;
  let autoSwitchTimer = null;
  let currentCenterView = 0;

  function getLabels() {
    return currentPeriod === "month" ? data.labels4 : data.labels13;
  }

  function init() {
    data = EggData.loadData();
    initCharts();
    renderAll();
    bindEvents();
    startAutoSwitch();
    updateTime();
    setInterval(updateTime, 1000);
    window.addEventListener("resize", () => {
      centerChart && centerChart.resize();
      centerChart2 && centerChart2.resize();
      barChart && barChart.resize();
      gaugeChart && gaugeChart.resize();
    });
  }

  function initCharts() {
    centerChart = echarts.init(document.getElementById("center-chart"));
    centerChart2 = echarts.init(document.getElementById("center-chart-2"));
    barChart = echarts.init(document.getElementById("bar-chart"));
    gaugeChart = echarts.init(document.getElementById("gauge-chart"));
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

  function renderAll() {
    renderLineChart();
    renderStockChart();
    renderBarChart();
    renderGaugeChart();
    renderWarningList();
    renderStatsGrid();
  }

  function renderLineChart() {
    const labels = getLabels();
    const current =
      currentPeriod === "month"
        ? data.national.current4
        : data.national.current13;
    const lastYear =
      currentPeriod === "month"
        ? data.national.lastYear4
        : data.national.lastYear13;

    const latest = current[current.length - 1];
    const prev = current[current.length - 2];
    const prevYear = lastYear[lastYear.length - 1];
    const mom = (((latest - prev) / prev) * 100).toFixed(2);
    const yoy = (((latest - prevYear) / prevYear) * 100).toFixed(2);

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
          markPoint: {
            symbol: "pin",
            symbolSize: 50,
            label: { color: "#fff", fontSize: 11, fontWeight: "bold" },
            data: [
              { type: "max", name: "最高", itemStyle: { color: "#ef4444" } },
              { type: "min", name: "最低", itemStyle: { color: "#22c55e" } },
            ],
          },
          annotation: undefined,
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
                text: `环比 ${mom >= 0 ? "↑" : "↓"} ${Math.abs(mom)}%   |   同比 ${yoy >= 0 ? "↑" : "↓"} ${Math.abs(yoy)}%`,
                fill: mom >= 0 ? "#f87171" : "#4ade80",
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
    const supplement =
      currentPeriod === "month"
        ? data.chicken.supplement4
        : data.chicken.supplement13;
    const eliminate =
      currentPeriod === "month"
        ? data.chicken.eliminate4
        : data.chicken.eliminate13;
    const stock =
      currentPeriod === "month" ? data.chicken.stock4 : data.chicken.stock13;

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
        data: ["补栏量", "淘汰量", "存栏量"],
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
      yAxis: [
        {
          type: "value",
          name: "补栏/淘汰(亿只)",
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
      ],
      series: [
        {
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
        },
        {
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
        },
        {
          name: "存栏量",
          type: "line",
          yAxisIndex: 1,
          smooth: true,
          symbol: "circle",
          symbolSize: 8,
          lineStyle: { width: 3, color: "#fbbf24" },
          itemStyle: { color: "#fbbf24", borderColor: "#fff", borderWidth: 2 },
          data: stock,
        },
      ],
    };

    centerChart2.setOption(option, true);
  }

  function renderBarChart() {
    const provData = Object.keys(data.provinceData)
      .map((prov) => {
        const prices = data.provinceData[prov].currentPrices;
        return {
          name: prov,
          value: prices[prices.length - 1],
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
        axisLabel: { color: "#fdba74", fontSize: 11 },
        axisTick: { show: false },
      },
      series: [
        {
          type: "bar",
          barWidth: 10,
          data: provData.map((d, i) => ({
            value: d.value,
            itemStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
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
        showProvinceModal(params.name);
      }
    });
  }

  function renderGaugeChart() {
    const region =
      data.regionGap["河北"] || data.regionGap[EggData.KEY_REGIONS[0]];
    const gapPercent = Math.min(
      100,
      Math.max(0, (region.gap / region.supply) * 100 + 50),
    );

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
            valueAnimation: true,
            fontSize: 20,
            fontWeight: "bold",
            offsetCenter: [0, "-5%"],
            color: region.gap > 0 ? "#f87171" : "#4ade80",
            formatter: function (value) {
              return `${region.gap > 0 ? "缺口" : "盈余"} ${Math.abs(region.gap)}万吨`;
            },
          },
          data: [{ value: gapPercent, name: "河北供需状况" }],
        },
      ],
    };

    gaugeChart.setOption(option, true);

    let regionIdx = 0;
    setInterval(() => {
      regionIdx = (regionIdx + 1) % EggData.KEY_REGIONS.length;
      const r = data.regionGap[EggData.KEY_REGIONS[regionIdx]];
      const gp = Math.min(100, Math.max(0, (r.gap / r.supply) * 100 + 50));
      gaugeChart.setOption({
        series: [
          {
            data: [
              { value: gp, name: `${EggData.KEY_REGIONS[regionIdx]}供需状况` },
            ],
            detail: {
              color: r.gap > 0 ? "#f87171" : "#4ade80",
              formatter: function () {
                return `${r.gap > 0 ? "缺口" : "盈余"} ${Math.abs(r.gap)}万吨`;
              },
            },
          },
        ],
      });
    }, 4000);
  }

  function renderWarningList() {
    const warnings = EggData.getWarnings(data);
    const listEl = document.getElementById("warning-list");
    const items = warnings
      .map(
        (w) => `
            <div class="warning-item">
                <div class="warning-province">${w.province}</div>
                <div class="warning-info">
                    <span class="text-sm text-orange-200">${w.currentPrice}元/斤</span>
                    <span class="warning-badge ${w.weeks >= 4 ? "badge-danger" : "badge-warning"}">
                        连涨${w.weeks}周
                    </span>
                </div>
            </div>
        `,
      )
      .join("");
    listEl.innerHTML = `<div class="warning-scroll-inner">${items}${items}</div>`;
  }

  function renderStatsGrid() {
    const current =
      currentPeriod === "month"
        ? data.national.current4
        : data.national.current13;
    const lastYear =
      currentPeriod === "month"
        ? data.national.lastYear4
        : data.national.lastYear13;
    const latest = current[current.length - 1];
    const avg = (current.reduce((a, b) => a + b, 0) / current.length).toFixed(
      2,
    );
    const max = Math.max(...current).toFixed(2);
    const min = Math.min(...current).toFixed(2);
    const mom = (
      ((current[current.length - 1] - current[current.length - 2]) /
        current[current.length - 2]) *
      100
    ).toFixed(2);
    const yoy = (
      ((current[current.length - 1] - lastYear[lastYear.length - 1]) /
        lastYear[lastYear.length - 1]) *
      100
    ).toFixed(2);
    const stockLatest =
      currentPeriod === "month" ? data.chicken.stock4 : data.chicken.stock13;
    const stockVal = stockLatest[stockLatest.length - 1];

    const stats = [
      {
        label: "全国均价",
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
        change: "2.3",
        changeLabel: "周环比",
      },
      {
        label: "预警省份",
        value: `${EggData.getWarnings(data).length}`,
        unit: "个",
        change: null,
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
                    ? `<div class="stat-change ${parseFloat(s.change) >= 0 ? "stat-up" : "stat-down"}">
                    ${s.changeLabel} ${parseFloat(s.change) >= 0 ? "↑" : "↓"} ${Math.abs(s.change)}%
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
        title: "全国鸡蛋平均价周度走势",
        el1: "center-chart",
        el2: "center-chart-2",
      },
      {
        id: 1,
        title: "蛋鸡存栏量与补栏淘汰对比",
        el1: "center-chart-2",
        el2: "center-chart",
      },
    ];

    function switchView() {
      currentCenterView = (currentCenterView + 1) % views.length;
      const v = views[currentCenterView];
      document.getElementById("center-title").textContent = v.title;

      const showEl = document.getElementById(v.el1);
      const hideEl = document.getElementById(v.el2);
      hideEl.classList.add("hidden");
      showEl.classList.remove("hidden");
      showEl.classList.add("chart-highlight");

      if (v.id === 0) {
        centerChart.resize();
      } else {
        centerChart2.resize();
      }

      setTimeout(() => showEl.classList.remove("chart-highlight"), 600);
    }

    autoSwitchTimer = setInterval(switchView, 8000);
  }

  function bindEvents() {
    document.getElementById("btn-month").addEventListener("click", () => {
      currentPeriod = "month";
      document.getElementById("btn-month").classList.add("active");
      document.getElementById("btn-quarter").classList.remove("active");
      renderAll();
    });

    document.getElementById("btn-quarter").addEventListener("click", () => {
      currentPeriod = "quarter";
      document.getElementById("btn-quarter").classList.add("active");
      document.getElementById("btn-month").classList.remove("active");
      renderAll();
    });

    document.getElementById("close-modal").addEventListener("click", () => {
      document.getElementById("province-modal").classList.remove("show");
    });

    document.getElementById("province-modal").addEventListener("click", (e) => {
      if (e.target.id === "province-modal") {
        document.getElementById("province-modal").classList.remove("show");
      }
    });
  }

  function showProvinceModal(province) {
    document.getElementById("modal-title").textContent =
      `${province} - 鸡蛋价格明细`;
    document.getElementById("province-modal").classList.add("show");

    if (!modalChart) {
      modalChart = echarts.init(document.getElementById("modal-chart"));
    }

    const prov = data.provinceData[province];
    const labels = currentPeriod === "month" ? data.labels4 : data.labels13;
    const current =
      currentPeriod === "month" ? prov.currentPricesMonth : prov.currentPrices;
    const lastYear =
      currentPeriod === "month"
        ? prov.lastYearPricesMonth
        : prov.lastYearPrices;

    const option = {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "axis",
        backgroundColor: "rgba(15, 23, 42, 0.95)",
        borderColor: "#f97316",
        textStyle: { color: "#fed7aa" },
      },
      legend: {
        data: ["本年价格", "去年同期"],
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
          itemStyle: { color: "#94a3b8" },
          data: lastYear,
        },
      ],
    };

    modalChart.setOption(option, true);

    setTimeout(() => modalChart.resize(), 100);

    const latest = current[current.length - 1];
    const avg = (current.reduce((a, b) => a + b, 0) / current.length).toFixed(
      2,
    );
    const mom = (
      ((current[current.length - 1] - current[current.length - 2]) /
        current[current.length - 2]) *
      100
    ).toFixed(2);
    const yoy = (
      ((current[current.length - 1] - lastYear[lastYear.length - 1]) /
        lastYear[lastYear.length - 1]) *
      100
    ).toFixed(2);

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
                <div class="modal-stat-label">同比</div>
                <div class="modal-stat-value" style="color: ${parseFloat(yoy) >= 0 ? "#f87171" : "#4ade80"}">${parseFloat(yoy) >= 0 ? "+" : ""}${yoy}%</div>
                <div class="modal-stat-sub">${parseFloat(yoy) >= 0 ? "上涨" : "下跌"}</div>
            </div>
        `;
  }

  return { init: init, showProvinceModal: showProvinceModal };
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
