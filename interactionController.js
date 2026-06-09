const InteractionController = (function () {
  const state = {
    data: null,
    currentPeriod: "month",
    selectedProvince: null,
    currentWeekIndex: -1,
    isPlaying: false,
    currentCenterView: 0,
    warningConfig: null,
    parsedSnapshotData: null,
    confirmCallback: null,
  };

  const CENTER_VIEWS = [
    {
      id: 0,
      key: "price",
      title: "鸡蛋平均价周度走势",
      el: "center-chart",
      chartId: "centerChart",
    },
    {
      id: 1,
      key: "stock",
      title: "蛋鸡存栏量与补栏淘汰对比",
      el: "center-chart-2",
      chartId: "centerChart2",
    },
    {
      id: 2,
      key: "recovery",
      title: "存栏恢复进度走势",
      el: "center-chart-3",
      chartId: "centerChart3",
    },
  ];

  function getState() {
    return { ...state };
  }

  function setState(updates) {
    Object.assign(state, updates);
  }

  function resolveWeekIndex() {
    const maxIdx =
      (state.currentPeriod === "month" ? state.data.labels4 : state.data.labels13).length - 1;
    return state.currentWeekIndex < 0 ? maxIdx : Math.min(state.currentWeekIndex, maxIdx);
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
      state.selectedProvince || "全国";
    document
      .getElementById("btn-reset-province")
      .classList.toggle("hidden", !state.selectedProvince);
    document.getElementById("gauge-title").textContent =
      (state.selectedProvince || "河北") + "供需缺口";
  }

  function updateTimelineUI() {
    const slider = document.getElementById("timeline-slider");
    const max = parseInt(slider.max);
    const idx = resolveWeekIndex();
    const fullLabels = state.currentPeriod === "month" ? state.data.labels4 : state.data.labels13;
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

  function applyCenterView() {
    const v = CENTER_VIEWS[state.currentCenterView];
    const areaName = state.selectedProvince || "全国";
    document.getElementById("center-title").textContent = areaName + v.title;
    CENTER_VIEWS.forEach(function (vv) {
      const el = document.getElementById(vv.el);
      if (vv.id === state.currentCenterView) {
        el.classList.remove("hidden");
        el.classList.add("chart-highlight");
        setTimeout(() => ChartManager.resize(vv.chartId), 50);
        setTimeout(() => el.classList.remove("chart-highlight"), 600);
      } else {
        el.classList.add("hidden");
      }
    });
  }

  function startAutoSwitch() {
    function switchView() {
      state.currentCenterView = (state.currentCenterView + 1) % CENTER_VIEWS.length;
      applyCenterView();
      ChartRenderer.renderAll(getState(), { onProvinceClick: selectProvince });
    }

    applyCenterView();
    TimerManager.setInterval("autoSwitch", switchView, 8000);
  }

  function stopAutoSwitch() {
    TimerManager.clear("autoSwitch");
  }

  function selectProvince(province) {
    stopAutoPlay();
    state.selectedProvince = province || null;
    updateProvinceDisplay();
    ChartRenderer.renderAll(getState(), { onProvinceClick: selectProvince });
    updateTimelineUI();
  }

  function resetProvince() {
    state.selectedProvince = null;
    updateProvinceDisplay();
    ChartRenderer.renderAll(getState(), { onProvinceClick: selectProvince });
    updateTimelineUI();
  }

  function setWeekIndex(idx) {
    state.currentWeekIndex = idx;
    document.getElementById("timeline-slider").value = resolveWeekIndex();
    ChartRenderer.renderAll(getState(), { onProvinceClick: selectProvince });
    updateTimelineUI();
  }

  function startAutoPlay() {
    if (state.isPlaying) return;
    state.isPlaying = true;
    document.getElementById("play-icon").textContent = "⏸";
    const speed = parseInt(document.getElementById("play-speed").value);
    const maxIdx =
      (state.currentPeriod === "month" ? state.data.labels4 : state.data.labels13).length - 1;

    function step() {
      if (!state.isPlaying) return;
      let next = resolveWeekIndex() + 1;
      if (next > maxIdx) next = 0;
      setWeekIndex(next);
      TimerManager.setTimeout("playStep", step, speed);
    }
    TimerManager.setTimeout("playStep", step, speed);
  }

  function stopAutoPlay() {
    state.isPlaying = false;
    document.getElementById("play-icon").textContent = "▶";
    TimerManager.clear("playStep");
  }

  function togglePlay() {
    if (state.isPlaying) stopAutoPlay();
    else startAutoPlay();
  }

  function resetTimeline() {
    stopAutoPlay();
    setWeekIndex(-1);
  }

  function switchPeriod(period) {
    state.currentPeriod = period;
    document.getElementById("btn-month").classList.toggle("active", period === "month");
    document.getElementById("btn-quarter").classList.toggle("active", period === "quarter");

    const max = (period === "month" ? state.data.labels4 : state.data.labels13).length - 1;
    document.getElementById("timeline-slider").max = max;
    if (state.currentWeekIndex > max || state.currentWeekIndex < 0)
      state.currentWeekIndex = max;

    initTimelineTicks();
    ChartRenderer.renderAll(getState(), { onProvinceClick: selectProvince });
    updateTimelineUI();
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

    TimerManager.setTimeout("toast", () => {
      toast.classList.add("hidden");
    }, 3000);
  }

  function showConfirmModal(message, callback) {
    document.getElementById("confirm-message").textContent = message;
    state.confirmCallback = callback;
    document.getElementById("confirm-modal").classList.remove("hidden");
    document.getElementById("confirm-modal").classList.add("flex");
  }

  function handleConfirm(confirmed) {
    document.getElementById("confirm-modal").classList.add("hidden");
    document.getElementById("confirm-modal").classList.remove("flex");
    if (state.confirmCallback) {
      state.confirmCallback(confirmed);
      state.confirmCallback = null;
    }
  }

  function openConfigModal() {
    if (!state.warningConfig) state.warningConfig = EggData.loadWarningConfig();

    document.getElementById("config-up-weeks").value =
      state.warningConfig.consecutiveUpWeeks;
    document.getElementById("config-down-weeks").value =
      state.warningConfig.consecutiveDownWeeks;
    document.getElementById("config-gap-rate").value =
      state.warningConfig.gapRateThreshold;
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
      document.getElementById("config-down-weeks").value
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
      document.getElementById("config-down-weeks").value
    );
    const gapRate = parseInt(document.getElementById("config-gap-rate").value);

    const newConfig = {
      consecutiveUpWeeks: upWeeks,
      consecutiveDownWeeks: downWeeks,
      gapRateThreshold: gapRate,
    };

    const saved = EggData.saveWarningConfig(newConfig);
    if (saved) {
      state.warningConfig = saved;
      ChartRenderer.resetGaugeCache();
      ChartRenderer.renderAll(getState(), { onProvinceClick: selectProvince });
      updateTimelineUI();
      closeConfigModal();
      showToast("预警规则已更新，所有图表已重新计算", "success");
    } else {
      showToast("保存失败，请重试", "error");
    }
  }

  function openSnapshotSaveModal() {
    const now = new Date();
    const defaultName = `${state.selectedProvince || "全国"}_${state.currentPeriod === "month" ? "月" : "季"}度_${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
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
      state.data,
      state.selectedProvince,
      state.currentPeriod
    );
    const stockData = EggData.getStockData(
      state.data,
      state.selectedProvince,
      state.currentPeriod
    );
    const gapData = EggData.getGapData(state.data, state.selectedProvince || "河北");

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

    const stockVal = stockData.stock[stockData.stock.length - 1];

    const snapshotData = {
      name: name,
      note: note,
      viewState: {
        selectedProvince: state.selectedProvince,
        currentPeriod: state.currentPeriod,
        currentWeekIndex: state.currentWeekIndex,
        currentCenterView: state.currentCenterView,
      },
      warningConfig: { ...state.warningConfig },
      keyMetrics: {
        areaName: state.selectedProvince || "全国",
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
      warnings: EggData.getWarnings(state.data, state.warningConfig).slice(0, 10),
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
      state.selectedProvince = snapshot.viewState.selectedProvince;
      state.currentPeriod = snapshot.viewState.currentPeriod;
      state.currentWeekIndex = snapshot.viewState.currentWeekIndex;
      state.currentCenterView = snapshot.viewState.currentCenterView || 0;
    }

    if (snapshot.warningConfig) {
      state.warningConfig = EggData.saveWarningConfig(snapshot.warningConfig);
    }

    const max =
      state.data[state.currentPeriod === "month" ? "labels4" : "labels13"].length - 1;
    document.getElementById("timeline-slider").max = max;
    if (state.currentWeekIndex > max || state.currentWeekIndex < 0) state.currentWeekIndex = max;

    document
      .getElementById("btn-month")
      .classList.toggle("active", state.currentPeriod === "month");
    document
      .getElementById("btn-quarter")
      .classList.toggle("active", state.currentPeriod === "quarter");

    ChartRenderer.resetGaugeCache();
    initTimelineTicks();
    updateProvinceDisplay();
    applyCenterView();
    ChartRenderer.renderAll(getState(), { onProvinceClick: selectProvince });
    updateTimelineUI();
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
    state.parsedSnapshotData = null;

    document.getElementById("snapshot-import-modal").classList.remove("hidden");
    document.getElementById("snapshot-import-modal").classList.add("flex");
  }

  function closeSnapshotImportModal() {
    document.getElementById("snapshot-import-modal").classList.add("hidden");
    document.getElementById("snapshot-import-modal").classList.remove("flex");
    state.parsedSnapshotData = null;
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
      state.parsedSnapshotData = null;
      return;
    }

    state.parsedSnapshotData = snapshot;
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
    if (!state.parsedSnapshotData) {
      showToast("请先解析有效的分享码", "error");
      return;
    }

    const saved = EggData.saveSnapshot(state.parsedSnapshotData);
    if (!saved) {
      showToast("保存快照失败", "error");
      return;
    }

    if (state.parsedSnapshotData.viewState) {
      state.selectedProvince = state.parsedSnapshotData.viewState.selectedProvince;
      state.currentPeriod = state.parsedSnapshotData.viewState.currentPeriod;
      state.currentWeekIndex = state.parsedSnapshotData.viewState.currentWeekIndex;
      state.currentCenterView = state.parsedSnapshotData.viewState.currentCenterView || 0;
    }

    if (state.parsedSnapshotData.warningConfig) {
      state.warningConfig = EggData.saveWarningConfig(
        state.parsedSnapshotData.warningConfig
      );
    }

    const max =
      state.data[state.currentPeriod === "month" ? "labels4" : "labels13"].length - 1;
    document.getElementById("timeline-slider").max = max;
    if (state.currentWeekIndex > max || state.currentWeekIndex < 0) state.currentWeekIndex = max;

    document
      .getElementById("btn-month")
      .classList.toggle("active", state.currentPeriod === "month");
    document
      .getElementById("btn-quarter")
      .classList.toggle("active", state.currentPeriod === "quarter");

    ChartRenderer.resetGaugeCache();
    initTimelineTicks();
    updateProvinceDisplay();
    applyCenterView();
    ChartRenderer.renderAll(getState(), { onProvinceClick: selectProvince });
    updateTimelineUI();
    closeSnapshotImportModal();
    showToast(`快照「${state.parsedSnapshotData.name}」已应用`, "success");
    state.parsedSnapshotData = null;
  }

  function showProvinceModal(province) {
    state.selectedProvince = province;
    ChartRenderer.renderProvinceModal(getState());
  }

  function bindCoreEvents() {
    document.getElementById("btn-month").addEventListener("click", () => {
      switchPeriod("month");
    });

    document.getElementById("btn-quarter").addEventListener("click", () => {
      switchPeriod("quarter");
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
        state.currentWeekIndex = parseInt(e.target.value);
        ChartRenderer.renderAll(getState(), { onProvinceClick: selectProvince });
        updateTimelineUI();
      });

    document.getElementById("btn-play").addEventListener("click", togglePlay);
    document
      .getElementById("btn-reset-timeline")
      .addEventListener("click", resetTimeline);
    document
      .getElementById("play-speed")
      .addEventListener("change", function () {
        if (state.isPlaying) {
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

  function init(data) {
    state.data = data;
    state.warningConfig = EggData.loadWarningConfig();

    const max = state.data.labels4.length - 1;
    document.getElementById("timeline-slider").max = max;

    initTimelineTicks();
    bindCoreEvents();
    bindConfigEvents();
    bindSnapshotEvents();

    updateTime();
    TimerManager.setInterval("timeUpdate", updateTime, 1000);

    updateProvinceDisplay();
    updateTimelineUI();
  }

  function dispose() {
    TimerManager.clearAll();
  }

  return {
    init: init,
    dispose: dispose,
    getState: getState,
    setState: setState,
    resolveWeekIndex: resolveWeekIndex,
    updateProvinceDisplay: updateProvinceDisplay,
    updateTimelineUI: updateTimelineUI,
    initTimelineTicks: initTimelineTicks,
    applyCenterView: applyCenterView,
    startAutoSwitch: startAutoSwitch,
    stopAutoSwitch: stopAutoSwitch,
    selectProvince: selectProvince,
    resetProvince: resetProvince,
    setWeekIndex: setWeekIndex,
    startAutoPlay: startAutoPlay,
    stopAutoPlay: stopAutoPlay,
    togglePlay: togglePlay,
    resetTimeline: resetTimeline,
    switchPeriod: switchPeriod,
    showToast: showToast,
    showConfirmModal: showConfirmModal,
    handleConfirm: handleConfirm,
    openConfigModal: openConfigModal,
    closeConfigModal: closeConfigModal,
    saveConfig: saveConfig,
    openSnapshotSaveModal: openSnapshotSaveModal,
    openSnapshotManageModal: openSnapshotManageModal,
    openSnapshotImportModal: openSnapshotImportModal,
    showProvinceModal: showProvinceModal,
    renderAll: () => ChartRenderer.renderAll(getState(), { onProvinceClick: selectProvince }),
  };
})();
