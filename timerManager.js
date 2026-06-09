const TimerManager = (function () {
  const timers = {};
  let timerIdCounter = 0;

  function setIntervalTimer(key, callback, delay) {
    clearIntervalTimer(key);
    timers[key] = {
      type: "interval",
      id: setInterval(callback, delay),
    };
    return key;
  }

  function setTimeoutTimer(key, callback, delay) {
    clearTimeoutTimer(key);
    timers[key] = {
      type: "timeout",
      id: setTimeout(callback, delay),
    };
    return key;
  }

  function clearIntervalTimer(key) {
    if (timers[key] && timers[key].type === "interval") {
      clearInterval(timers[key].id);
      delete timers[key];
    }
  }

  function clearTimeoutTimer(key) {
    if (timers[key] && timers[key].type === "timeout") {
      clearTimeout(timers[key].id);
      delete timers[key];
    }
  }

  function clear(key) {
    if (timers[key]) {
      if (timers[key].type === "interval") {
        clearInterval(timers[key].id);
      } else {
        clearTimeout(timers[key].id);
      }
      delete timers[key];
    }
  }

  function clearAll() {
    Object.keys(timers).forEach((key) => {
      clear(key);
    });
  }

  function has(key) {
    return !!timers[key];
  }

  function generateKey(prefix = "timer") {
    timerIdCounter++;
    return `${prefix}_${timerIdCounter}`;
  }

  return {
    setInterval: setIntervalTimer,
    setTimeout: setTimeoutTimer,
    clearInterval: clearIntervalTimer,
    clearTimeout: clearTimeoutTimer,
    clear: clear,
    clearAll: clearAll,
    has: has,
    generateKey: generateKey,
  };
})();
