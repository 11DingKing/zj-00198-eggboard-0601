const EggData = (function () {
  const STORAGE_KEY = "egg_market_data_v1";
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
      provinceData[prov] = {
        basePrice: parseFloat(basePrice.toFixed(2)),
        currentPrices: prices13,
        lastYearPrices: lastYear13,
        currentPricesMonth: prices13.slice(-4),
        lastYearPricesMonth: lastYear13.slice(-4),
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

    const regionGap = {};
    KEY_REGIONS.forEach(function (region) {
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
      },
      chicken: {
        labels13: labels13,
        labels4: labels13.slice(-4),
        stock13: stockData,
        stock4: stockData.slice(-4),
        supplement13: supplementData,
        supplement4: supplementData.slice(-4),
        eliminate13: eliminateData,
        eliminate4: eliminateData.slice(-4),
      },
      regionGap: regionGap,
    };
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (data && data.generatedAt) {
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
      let maxConsecutive = 0;
      for (let i = 1; i < prices.length; i++) {
        if (prices[i] > prices[i - 1]) {
          consecutiveUp++;
          maxConsecutive = Math.max(maxConsecutive, consecutiveUp);
        } else {
          consecutiveUp = 0;
        }
      }
      const recentUp = prices.slice(-3).filter(function (p, i, arr) {
        return i > 0 && p > arr[i - 1];
      }).length;
      if (maxConsecutive >= 3 || recentUp >= 2) {
        warnings.push({
          province: prov,
          weeks: Math.max(maxConsecutive, recentUp + 1),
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

  return {
    PROVINCES: PROVINCES,
    KEY_REGIONS: KEY_REGIONS,
    loadData: loadData,
    saveData: saveData,
    resetData: resetData,
    generateMockData: generateMockData,
    getWarnings: getWarnings,
  };
})();
