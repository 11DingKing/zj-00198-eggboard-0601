const App = (function () {
  function fixLayout() {
    const header = document.querySelector("header");
    if (header) {
      header.style.height = "auto";
      header.style.minHeight = "80px";
    }
    const h1 = document.querySelector("header h1");
    if (h1) {
      h1.style.height = "auto";
      h1.style.lineHeight = "1.4";
      h1.style.whiteSpace = "nowrap";
    }
    const p = document.querySelector("header p");
    if (p) {
      p.style.height = "auto";
      p.style.lineHeight = "1.4";
    }
    const headerChildren = document.querySelectorAll("header > div > div");
    headerChildren.forEach((el) => {
      el.style.height = "auto";
      el.style.display = "block";
    });
    const main = document.querySelector("main");
    if (main) {
      main.style.flex = "1 1 auto";
      main.style.minHeight = "0";
    }
  }

  function init() {
    const data = EggData.loadData();

    ChartManager.init();
    InteractionController.init(data);

    InteractionController.renderAll();
    InteractionController.startAutoSwitch();

    function applyFixAndResize() {
      fixLayout();
      setTimeout(() => {
        ChartManager.resizeAll();
      }, 50);
    }

    applyFixAndResize();
    setTimeout(applyFixAndResize, 100);
    setTimeout(applyFixAndResize, 500);
    setTimeout(applyFixAndResize, 1000);
  }

  return {
    init: init,
    showProvinceModal: InteractionController.showProvinceModal,
    selectProvince: InteractionController.selectProvince,
    openConfigModal: InteractionController.openConfigModal,
    openSnapshotSaveModal: InteractionController.openSnapshotSaveModal,
    openSnapshotManageModal: InteractionController.openSnapshotManageModal,
    openSnapshotImportModal: InteractionController.openSnapshotImportModal,
    getWarningConfig: () => InteractionController.getState().warningConfig,
  };
})();

window.App = App;

function startApp() {
  if (
    typeof EggData !== "undefined" &&
    typeof echarts !== "undefined" &&
    typeof ChartManager !== "undefined" &&
    typeof TimerManager !== "undefined" &&
    typeof ChartRenderer !== "undefined" &&
    typeof InteractionController !== "undefined"
  ) {
    App.init();
  } else {
    setTimeout(startApp, 50);
  }
}
startApp();
