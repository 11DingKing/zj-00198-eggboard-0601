const EggData = (function () {
  const STORAGE_KEY = "egg_market_data_v1";
  const CONFIG_STORAGE_KEY = "egg_warning_config_v1";
  const SNAPSHOT_STORAGE_KEY = "egg_snapshots_v1";
  const PROVINCES = [
    "北京",
    "天津",
    "河北",
    "山西",
    "内蒙古",
    "辽宁",
    "吉林",
    "黑龙江",
    "上海",
    "江苏",
    "浙江",
    "安徽",
    "福建",
    "江西",
    "山东",
    "河南",
    "湖北",
    "湖南",
    "广东",
    "广西",
    "海南",
    "重庆",
    "四川",
    "贵州",
    "云南",
    "西藏",
    "陕西",
    "甘肃",
    "青海",
    "宁夏",
    "新疆",
  ];

  const KEY_REGIONS = [
    "河北",
    "河南",
    "山东",
    "江苏",
    "辽宁",
    "湖北",
    "广东",
    "四川",
  ];

  function seededRandom(seed) {
    let s = seed;
    return function () {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
  }

  function generateWeekLabels(count) {
    const labels = [];
    const now = new Date();
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 7 * 24 * 60 * 60 * 1000);
      const month = d.getMonth() + 1;
      const day = d.getDate();
      labels.push(month + "月" + day + "日");
    }
    return labels;
  }

  function generateProvincePrice(basePrice, weeks, rand) {
    const prices = [];
    let current = basePrice;
    for (let i = 0; i < weeks; i++) {
      const change = (rand() - 0.48) * 0.5;
      current = Math.max(3.5, Math.min(8.5, current + change));
      prices.push(parseFloat(current.toFixed(2)));
    }
    return prices;
  }

  function generateLastYearPrices(thisYearPrices, rand) {
    return thisYearPrices.map(function (p) {
      return parseFloat((p * (0.92 + rand() * 0.12)).toFixed(2));
    });
  }

  function generateProvinceStock(baseStock, weeks, rand) {
    const stocks = [];
    let current = baseStock;
    for (let i = 0; i < weeks; i++) {
      const change = (rand() - 0.3) * 0.08;
      current = Math.max(0.5, Math.min(1.5, current + change));
      stocks.push(parseFloat(current.toFixed(3)));
    }
    return stocks;
  }

  function generateMockData() {
    const rand = seededRandom(Date.now() % 100000);
    const weeks13 = 13;
    const labels13 = generateWeekLabels(weeks13);
    const labels4 = labels13.slice(-4);

    const provinceData = {};
    PROVINCES.forEach(function (prov) {
      const basePrice = 4.8 + rand() * 1.8;
      const prices13 = generateProvincePrice(basePrice, weeks13, rand);
      const lastYear13 = generateLastYearPrices(prices13, rand);
      const baselineStock = 0.85 + rand() * 0.3;
      const stock13 = generateProvinceStock(baselineStock, weeks13, rand);
      const recovery13 = stock13.map(function (s) {
        return parseFloat(Math.min(100, (s / baselineStock) * 100).toFixed(1));
      });
      provinceData[prov] = {
        basePrice: parseFloat(basePrice.toFixed(2)),
        currentPrices: prices13,
        lastYearPrices: lastYear13,
        currentPricesMonth: prices13.slice(-4),
        lastYearPricesMonth: lastYear13.slice(-4),
        baselineStock: parseFloat(baselineStock.toFixed(3)),
        stock13: stock13,
        stock4: stock13.slice(-4),
        recovery13: recovery13,
        recovery4: recovery13.slice(-4),
      };
    });

    const nationalAvg = PROVINCES.reduce(function (acc, prov) {
      for (let i = 0; i < weeks13; i++) {
        acc[i] = (acc[i] || 0) + provinceData[prov].currentPrices[i];
      }
      return acc;
    }, []).map(function (v) {
      return parseFloat((v / PROVINCES.length).toFixed(2));
    });

    const nationalLastYear = PROVINCES.reduce(function (acc, prov) {
      for (let i = 0; i < weeks13; i++) {
        acc[i] = (acc[i] || 0) + provinceData[prov].lastYearPrices[i];
      }
      return acc;
    }, []).map(function (v) {
      return parseFloat((v / PROVINCES.length).toFixed(2));
    });

    const stockData = [];
    const supplementData = [];
    const eliminateData = [];
    let stock = 12.5;
    for (let i = 0; i < weeks13; i++) {
      const sup = 0.85 + rand() * 0.3;
      const elim = 0.8 + rand() * 0.3;
      stock = stock + sup - elim + (rand() - 0.5) * 0.2;
      stockData.push(parseFloat(stock.toFixed(2)));
      supplementData.push(parseFloat(sup.toFixed(2)));
      eliminateData.push(parseFloat(elim.toFixed(2)));
    }

    const nationalStock = PROVINCES.reduce(function (acc, prov) {
      for (let i = 0; i < weeks13; i++) {
        acc[i] = (acc[i] || 0) + provinceData[prov].stock13[i];
      }
      return acc;
    }, []);
    const nationalBaseline = PROVINCES.reduce(function (acc, prov) {
      return acc + provinceData[prov].baselineStock;
    }, 0);
    const nationalRecovery13 = nationalStock.map(function (s) {
      return parseFloat(Math.min(100, (s / nationalBaseline) * 100).toFixed(1));
    });

    const regionGap = {};
    PROVINCES.forEach(function (region) {
      const supply = 80 + rand() * 40;
      const demand = 75 + rand() * 45;
      regionGap[region] = {
        supply: parseFloat(supply.toFixed(1)),
        demand: parseFloat(demand.toFixed(1)),
        gap: parseFloat((demand - supply).toFixed(1)),
      };
    });

    return {
      generatedAt: Date.now(),
      labels13: labels13,
      labels4: labels4,
      provinceData: provinceData,
      national: {
        current13: nationalAvg,
        lastYear13: nationalLastYear,
        current4: nationalAvg.slice(-4),
        lastYear4: nationalLastYear.slice(-4),
        stock13: nationalStock,
        stock4: nationalStock.slice(-4),
        recovery13: nationalRecovery13,
        recovery4: nationalRecovery13.slice(-4),
        baselineStock: parseFloat(nationalBaseline.toFixed(3)),
        supplement13: supplementData,
        supplement4: supplementData.slice(-4),
        eliminate13: eliminateData,
        eliminate4: eliminateData.slice(-4),
      },
      regionGap: regionGap,
    };
  }

  function isDataValid(data) {
    if (!data || !data.generatedAt || !data.national) return false;
    const n = data.national;
    return (
      n.current13 &&
      n.lastYear13 &&
      n.current4 &&
      n.lastYear4 &&
      n.stock13 &&
      n.stock4 &&
      n.recovery13 &&
      n.recovery4 &&
      n.supplement13 &&
      n.supplement4 &&
      n.eliminate13 &&
      n.eliminate4 &&
      n.baselineStock !== undefined
    );
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (isDataValid(data)) {
          return data;
        }
      }
    } catch (e) {
      console.warn("Failed to load data from localStorage", e);
    }
    const data = generateMockData();
    saveData(data);
    return data;
  }

  function saveData(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.warn("Failed to save data to localStorage", e);
    }
  }

  function resetData() {
    localStorage.removeItem(STORAGE_KEY);
    return loadData();
  }

  function getWarnings(data) {
    const warnings = [];
    Object.keys(data.provinceData).forEach(function (prov) {
      const prices = data.provinceData[prov].currentPrices;
      let consecutiveUp = 0;
      let consecutiveDown = 0;
      for (let i = prices.length - 1; i >= 1; i--) {
        if (prices[i] > prices[i - 1]) {
          if (consecutiveDown > 0) break;
          consecutiveUp++;
        } else if (prices[i] < prices[i - 1]) {
          if (consecutiveUp > 0) break;
          consecutiveDown++;
        } else {
          break;
        }
      }
      const streak =
        consecutiveUp >= 3
          ? { weeks: consecutiveUp, direction: "up" }
          : consecutiveDown >= 3
            ? { weeks: consecutiveDown, direction: "down" }
            : null;
      if (streak) {
        warnings.push({
          province: prov,
          weeks: streak.weeks,
          direction: streak.direction,
          currentPrice: prices[prices.length - 1],
          change: parseFloat(
            (
              ((prices[prices.length - 1] - prices[prices.length - 2]) /
                prices[prices.length - 2]) *
              100
            ).toFixed(2),
          ),
        });
      }
    });
    return warnings.sort(function (a, b) {
      return b.weeks - a.weeks;
    });
  }

  function getPriceData(data, province, period, weekIndex) {
    const source = province ? data.provinceData[province] : data.national;
    let current =
      period === "month"
        ? province
          ? source.currentPricesMonth
          : source.current4
        : province
          ? source.currentPrices
          : source.current13;
    let lastYear =
      period === "month"
        ? province
          ? source.lastYearPricesMonth
          : source.lastYear4
        : province
          ? source.lastYearPrices
          : source.lastYear13;
    if (typeof weekIndex === "number" && weekIndex >= 0) {
      const end = weekIndex + 1;
      current = current.slice(0, end);
      lastYear = lastYear.slice(0, end);
    }
    return { current: current, lastYear: lastYear };
  }

  function getStockData(data, province, period, weekIndex) {
    if (province) {
      const prov = data.provinceData[province];
      let stock = period === "month" ? prov.stock4 : prov.stock13;
      let recovery = period === "month" ? prov.recovery4 : prov.recovery13;
      if (typeof weekIndex === "number" && weekIndex >= 0) {
        const end = weekIndex + 1;
        stock = stock.slice(0, end);
        recovery = recovery.slice(0, end);
      }
      return {
        stock: stock,
        recovery: recovery,
        baseline: prov.baselineStock,
      };
    } else {
      let stock =
        period === "month" ? data.national.stock4 : data.national.stock13;
      let recovery =
        period === "month" ? data.national.recovery4 : data.national.recovery13;
      let supplement =
        period === "month"
          ? data.national.supplement4
          : data.national.supplement13;
      let eliminate =
        period === "month"
          ? data.national.eliminate4
          : data.national.eliminate13;
      if (typeof weekIndex === "number" && weekIndex >= 0) {
        const end = weekIndex + 1;
        stock = stock.slice(0, end);
        recovery = recovery.slice(0, end);
        supplement = supplement.slice(0, end);
        eliminate = eliminate.slice(0, end);
      }
      return {
        stock: stock,
        recovery: recovery,
        baseline: data.national.baselineStock,
        supplement: supplement,
        eliminate: eliminate,
      };
    }
  }

  function getGapData(data, province) {
    return data.regionGap[province] || data.regionGap["河北"];
  }

  function getLabels(data, period, weekIndex) {
    let labels = period === "month" ? data.labels4 : data.labels13;
    if (typeof weekIndex === "number" && weekIndex >= 0) {
      labels = labels.slice(0, weekIndex + 1);
    }
    return labels;
  }

  function getRecoveryList(data, weekIndex) {
    const useIndex =
      typeof weekIndex === "number" && weekIndex >= 0
        ? Math.min(weekIndex, data.labels13.length - 1)
        : data.labels13.length - 1;
    return PROVINCES.map(function (prov) {
      return {
        name: prov,
        value: data.provinceData[prov].recovery13[useIndex] || 0,
      };
    }).sort(function (a, b) {
      return b.value - a.value;
    });
  }

  const DEFAULT_WARNING_CONFIG = {
    consecutiveUpWeeks: 3,
    consecutiveDownWeeks: 3,
    gapRateThreshold: 5,
  };

  function loadWarningConfig() {
    try {
      const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
      if (raw) {
        const config = JSON.parse(raw);
        return { ...DEFAULT_WARNING_CONFIG, ...config };
      }
    } catch (e) {
      console.warn("Failed to load warning config from localStorage", e);
    }
    return { ...DEFAULT_WARNING_CONFIG };
  }

  function saveWarningConfig(config) {
    try {
      const merged = { ...DEFAULT_WARNING_CONFIG, ...config };
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(merged));
      return merged;
    } catch (e) {
      console.warn("Failed to save warning config to localStorage", e);
      return null;
    }
  }

  function resetWarningConfig() {
    localStorage.removeItem(CONFIG_STORAGE_KEY);
    return { ...DEFAULT_WARNING_CONFIG };
  }

  function getWarnings(data, config) {
    const warningConfig = config || loadWarningConfig();
    const warnings = [];
    Object.keys(data.provinceData).forEach(function (prov) {
      const prices = data.provinceData[prov].currentPrices;
      let consecutiveUp = 0;
      let consecutiveDown = 0;
      for (let i = prices.length - 1; i >= 1; i--) {
        if (prices[i] > prices[i - 1]) {
          if (consecutiveDown > 0) break;
          consecutiveUp++;
        } else if (prices[i] < prices[i - 1]) {
          if (consecutiveUp > 0) break;
          consecutiveDown++;
        } else {
          break;
        }
      }
      const streak =
        consecutiveUp >= warningConfig.consecutiveUpWeeks
          ? { weeks: consecutiveUp, direction: "up" }
          : consecutiveDown >= warningConfig.consecutiveDownWeeks
            ? { weeks: consecutiveDown, direction: "down" }
            : null;

      const gapData = data.regionGap[prov];
      const gapRate = gapData
        ? parseFloat(((gapData.gap / gapData.supply) * 100).toFixed(2))
        : 0;
      const isGapWarning = Math.abs(gapRate) >= warningConfig.gapRateThreshold;

      if (streak || isGapWarning) {
        warnings.push({
          province: prov,
          weeks: streak ? streak.weeks : 0,
          direction: streak
            ? streak.direction
            : gapRate > 0
              ? "gap-up"
              : "gap-down",
          currentPrice: prices[prices.length - 1],
          change: parseFloat(
            (
              ((prices[prices.length - 1] - prices[prices.length - 2]) /
                prices[prices.length - 2]) *
              100
            ).toFixed(2),
          ),
          gapRate: gapRate,
          isGapWarning: isGapWarning,
          isStreakWarning: !!streak,
        });
      }
    });
    return warnings.sort(function (a, b) {
      return b.weeks - a.weeks || Math.abs(b.gapRate) - Math.abs(a.gapRate);
    });
  }

  function checkProvinceWarning(data, province, config) {
    const warningConfig = config || loadWarningConfig();
    const provData = data.provinceData[province];
    if (!provData) return null;

    const prices = provData.currentPrices;
    let consecutiveUp = 0;
    let consecutiveDown = 0;
    for (let i = prices.length - 1; i >= 1; i--) {
      if (prices[i] > prices[i - 1]) {
        if (consecutiveDown > 0) break;
        consecutiveUp++;
      } else if (prices[i] < prices[i - 1]) {
        if (consecutiveUp > 0) break;
        consecutiveDown++;
      } else {
        break;
      }
    }

    const gapData = data.regionGap[province];
    const gapRate = gapData
      ? parseFloat(((gapData.gap / gapData.supply) * 100).toFixed(2))
      : 0;

    return {
      isStreakUp: consecutiveUp >= warningConfig.consecutiveUpWeeks,
      isStreakDown: consecutiveDown >= warningConfig.consecutiveDownWeeks,
      streakWeeks: Math.max(consecutiveUp, consecutiveDown),
      isGapWarning: Math.abs(gapRate) >= warningConfig.gapRateThreshold,
      gapRate: gapRate,
      hasWarning:
        consecutiveUp >= warningConfig.consecutiveUpWeeks ||
        consecutiveDown >= warningConfig.consecutiveDownWeeks ||
        Math.abs(gapRate) >= warningConfig.gapRateThreshold,
    };
  }

  function saveSnapshot(snapshot) {
    try {
      const snapshots = loadSnapshots();
      const newSnapshot = {
        id: "snap_" + Date.now(),
        createdAt: Date.now(),
        ...snapshot,
      };
      snapshots.unshift(newSnapshot);
      const toSave = snapshots.slice(0, 20);
      localStorage.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(toSave));
      return newSnapshot;
    } catch (e) {
      console.warn("Failed to save snapshot", e);
      return null;
    }
  }

  function loadSnapshots() {
    try {
      const raw = localStorage.getItem(SNAPSHOT_STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch (e) {
      console.warn("Failed to load snapshots", e);
    }
    return [];
  }

  function deleteSnapshot(snapshotId) {
    try {
      const snapshots = loadSnapshots();
      const filtered = snapshots.filter((s) => s.id !== snapshotId);
      localStorage.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(filtered));
      return true;
    } catch (e) {
      console.warn("Failed to delete snapshot", e);
      return false;
    }
  }

  function exportSnapshotToShare(snapshot) {
    try {
      const dataStr = JSON.stringify(snapshot);
      const encoded = btoa(encodeURIComponent(dataStr));
      return encoded;
    } catch (e) {
      console.warn("Failed to export snapshot", e);
      return null;
    }
  }

  function importSnapshotFromShare(encodedStr) {
    try {
      const dataStr = decodeURIComponent(atob(encodedStr));
      const snapshot = JSON.parse(dataStr);
      return snapshot;
    } catch (e) {
      console.warn("Failed to import snapshot", e);
      return null;
    }
  }

  return {
    PROVINCES: PROVINCES,
    KEY_REGIONS: KEY_REGIONS,
    loadData: loadData,
    saveData: saveData,
    resetData: resetData,
    generateMockData: generateMockData,
    getWarnings: getWarnings,
    getPriceData: getPriceData,
    getStockData: getStockData,
    getGapData: getGapData,
    getLabels: getLabels,
    getRecoveryList: getRecoveryList,
    loadWarningConfig: loadWarningConfig,
    saveWarningConfig: saveWarningConfig,
    resetWarningConfig: resetWarningConfig,
    checkProvinceWarning: checkProvinceWarning,
    saveSnapshot: saveSnapshot,
    loadSnapshots: loadSnapshots,
    deleteSnapshot: deleteSnapshot,
    exportSnapshotToShare: exportSnapshotToShare,
    importSnapshotFromShare: importSnapshotFromShare,
    DEFAULT_WARNING_CONFIG: DEFAULT_WARNING_CONFIG,
  };
})();
