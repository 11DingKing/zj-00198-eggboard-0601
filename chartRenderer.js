const ChartRenderer = (function () {
  let lastGaugeKey = null;

  function getStateHelpers(state) {
    const { data, currentPeriod, currentWeekIndex } = state;

    function resolveWeekIndex() {
      const maxIdx =
        (currentPeriod === "month" ? data.labels4 : data.labels13).length - 1;
      return currentWeekIndex < 0 ? maxIdx : Math.min(currentWeekIndex, maxIdx);
    }

    function getLabels() {
      return EggData.getLabels(
        data,
        currentPeriod,
        currentWeekIndex < 0 ? undefined : resolveWeekIndex()
      );
    }

    return { resolveWeekIndex, getLabels };
  }

  function renderLineChart(state) {
    const { data, selectedProvince, currentPeriod, currentWeekIndex, currentCenterView, warningConfig } = state;
    const { getLabels } = getStateHelpers(state);

    const labels = getLabels();
    const priceData = EggData.getPriceData(
      data,
      selectedProvince,
      currentPeriod,
      currentWeekIndex < 0 ? undefined : getStateHelpers(state).resolveWeekIndex()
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
      warningConfig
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

    ChartManager.setOption("centerChart", option, true);
  }

  function renderStockChart(state) {
    const { data, selectedProvince, currentPeriod, currentWeekIndex } = state;
    const { getLabels } = getStateHelpers(state);

    const labels = getLabels();
    const stockData = EggData.getStockData(
      data,
      selectedProvince,
      currentPeriod,
      currentWeekIndex < 0 ? undefined : getStateHelpers(state).resolveWeekIndex()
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

    ChartManager.setOption("centerChart2", option, true);
  }

  function renderRecoveryTrendChart(state) {
    const { data, selectedProvince, currentPeriod, currentWeekIndex } = state;
    const { getLabels } = getStateHelpers(state);

    const labels = getLabels();
    const stockData = EggData.getStockData(
      data,
      selectedProvince,
      currentPeriod,
      currentWeekIndex < 0 ? undefined : getStateHelpers(state).resolveWeekIndex()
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

    ChartManager.setOption("centerChart3", option, true);
  }

  function renderBarChart(state, onProvinceClick) {
    const { data, selectedProvince, warningConfig } = state;
    const { resolveWeekIndex } = getStateHelpers(state);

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

    ChartManager.setOption("barChart", option, true);

    if (onProvinceClick) {
      ChartManager.on("barChart", "click", function (params) {
        if (params.name) {
          onProvinceClick(params.name);
        }
      });
    }
  }

  function renderGaugeChart(state) {
    const { data, selectedProvince, warningConfig } = state;

    const provName = selectedProvince || "河北";
    const region = EggData.getGapData(data, provName);
    const gapPercent = Math.min(
      100,
      Math.max(0, (region.gap / region.supply) * 100 + 50)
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

    ChartManager.clear("gaugeChart");
    ChartManager.setOption("gaugeChart", option);
  }

  function renderRecoveryChart(state, onProvinceClick) {
    const { data, currentWeekIndex, selectedProvince, warningConfig } = state;
    const { resolveWeekIndex } = getStateHelpers(state);

    const list = EggData.getRecoveryList(
      data,
      currentWeekIndex < 0 ? undefined : resolveWeekIndex()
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

    ChartManager.setOption("recoveryChart", option, true);

    if (onProvinceClick) {
      ChartManager.on("recoveryChart", "click", function (params) {
        if (params.name) {
          onProvinceClick(params.name);
        }
      });
    }
  }

  function renderWarningList(state, onProvinceClick) {
    const { data, warningConfig } = state;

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
        if (prov && onProvinceClick) onProvinceClick(prov);
      });
    });
  }

  function renderStatsGrid(state) {
    const { data, selectedProvince, currentPeriod, currentWeekIndex } = state;
    const { resolveWeekIndex } = getStateHelpers(state);

    const priceData = EggData.getPriceData(
      data,
      selectedProvince,
      currentPeriod,
      currentWeekIndex < 0 ? undefined : resolveWeekIndex()
    );
    const current = priceData.current;
    const lastYear = priceData.lastYear;
    const latest = current[current.length - 1];
    const avg = (current.reduce((a, b) => a + b, 0) / current.length).toFixed(
      2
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
      currentWeekIndex < 0 ? undefined : resolveWeekIndex()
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
        `
      )
      .join("");
  }

  function renderProvinceModal(state) {
    const { data, selectedProvince, currentPeriod } = state;

    document.getElementById("modal-title").textContent =
      `${selectedProvince} - 详细数据`;
    document.getElementById("province-modal").classList.add("show");

    const labels = EggData.getLabels(data, currentPeriod);
    const priceData = EggData.getPriceData(data, selectedProvince, currentPeriod);
    const stockData = EggData.getStockData(data, selectedProvince, currentPeriod);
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

    ChartManager.setOption("modalChart", option, true);
    ChartManager.resize("modalChart", 100);

    const latest = current[current.length - 1];
    const avg = (current.reduce((a, b) => a + b, 0) / current.length).toFixed(
      2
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

  function renderAll(state, callbacks) {
    renderLineChart(state);
    renderStockChart(state);
    renderRecoveryTrendChart(state);
    renderBarChart(state, callbacks && callbacks.onProvinceClick);
    renderGaugeChart(state);
    renderRecoveryChart(state, callbacks && callbacks.onProvinceClick);
    renderWarningList(state, callbacks && callbacks.onProvinceClick);
    renderStatsGrid(state);
  }

  function resetGaugeCache() {
    lastGaugeKey = null;
  }

  return {
    renderLineChart: renderLineChart,
    renderStockChart: renderStockChart,
    renderRecoveryTrendChart: renderRecoveryTrendChart,
    renderBarChart: renderBarChart,
    renderGaugeChart: renderGaugeChart,
    renderRecoveryChart: renderRecoveryChart,
    renderWarningList: renderWarningList,
    renderStatsGrid: renderStatsGrid,
    renderProvinceModal: renderProvinceModal,
    renderAll: renderAll,
    resetGaugeCache: resetGaugeCache,
  };
})();
