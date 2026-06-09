const ChartManager = (function () {
  const charts = {};

  const CHART_CONFIGS = [
    { id: "centerChart", elementId: "center-chart" },
    { id: "centerChart2", elementId: "center-chart-2" },
    { id: "centerChart3", elementId: "center-chart-3" },
    { id: "barChart", elementId: "bar-chart" },
    { id: "gaugeChart", elementId: "gauge-chart" },
    { id: "recoveryChart", elementId: "recovery-chart" },
    { id: "modalChart", elementId: "modal-chart" },
  ];

  function init() {
    CHART_CONFIGS.forEach((config) => {
      const el = document.getElementById(config.elementId);
      if (el) {
        charts[config.id] = echarts.init(el);
      }
    });

    window.addEventListener("resize", handleResize);
  }

  function handleResize() {
    Object.values(charts).forEach((chart) => {
      if (chart && chart.resize) {
        chart.resize();
      }
    });
  }

  function get(chartId) {
    return charts[chartId];
  }

  function setOption(chartId, option, notMerge = true) {
    const chart = charts[chartId];
    if (chart) {
      chart.setOption(option, notMerge);
    }
  }

  function clear(chartId) {
    const chart = charts[chartId];
    if (chart) {
      chart.clear();
    }
  }

  function on(chartId, eventName, handler) {
    const chart = charts[chartId];
    if (chart) {
      chart.off(eventName);
      chart.on(eventName, handler);
    }
  }

  function resize(chartId, delay = 0) {
    const chart = charts[chartId];
    if (chart) {
      if (delay > 0) {
        setTimeout(() => chart.resize(), delay);
      } else {
        chart.resize();
      }
    }
  }

  function resizeAll(delay = 0) {
    if (delay > 0) {
      setTimeout(handleResize, delay);
    } else {
      handleResize();
    }
  }

  function dispose() {
    window.removeEventListener("resize", handleResize);
    Object.values(charts).forEach((chart) => {
      if (chart && chart.dispose) {
        chart.dispose();
      }
    });
    Object.keys(charts).forEach((key) => delete charts[key]);
  }

  return {
    init: init,
    get: get,
    setOption: setOption,
    clear: clear,
    on: on,
    resize: resize,
    resizeAll: resizeAll,
    dispose: dispose,
  };
})();
