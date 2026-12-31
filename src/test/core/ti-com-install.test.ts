// @vitest-environment happy-dom
import {
  createApp,
  h,
  nextTick,
  resolveComponent,
  type App,
  type Component,
} from "vue";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { TiComRace, type TiComInfo } from "../../_type";
import {
  installTiComponents,
  tiAllComponents,
  tiGetComponent,
} from "../../core/ti-coms";
import { useFieldCom } from "../../lib/_features/field/use-field-com";
import {
  BatchFormName,
  BatchFormNameInfo,
} from "../../lib/edit/batch-form/name/batch-form-name-index";
import {
  TiBatchForm,
  TiBatchFormInfo,
} from "../../lib/edit/batch-form/ti-batch-form-index";
import {
  TiEditRecords,
  TiEditRecordsInfo,
} from "../../lib/edit/edit-records/ti-edit-records-index";
import {
  TiEditPairs,
  TiEditPairsInfo,
} from "../../lib/edit/pair/ti-edit-pairs-index";
import {
  TiRichTinyMCEditor,
  TiRichTinyMCEditorInfo,
} from "../../lib/edit/rich/tinymce/ti-tiny-mc-editor-index";
import {
  TiInput,
  TiInputInfo,
} from "../../lib/input/box3/ti-input-box3-index";
import {
  TiInputCombo,
  TiInputComboInfo,
} from "../../lib/input/combo/ti-input-combo-index";
import {
  TiInputDateRange,
  TiInputDateRangeInfo,
} from "../../lib/input/date-range/ti-input-date-range-index";
import {
  TiInputLngLat,
  TiInputLngLatInfo,
} from "../../lib/input/lnglat/ti-input-lnglat-index";
import {
  TiInputMultiLines,
  TiInputMultiLinesInfo,
} from "../../lib/input/multi-lines/ti-input-multi-lines-index";
import {
  TiInputNumRange,
  TiInputNumRangeInfo,
} from "../../lib/input/num-range/ti-input-num-range-index";
import {
  TiCalendar,
  TiCalendarInfo,
} from "../../lib/shelf/calendar/ti-calendar-index";
import {
  TiTimeSlots,
  TiTimeSlotsInfo,
} from "../../lib/shelf/time-slots/ti-time-slots-index";
import { TiWeeks, TiWeeksInfo } from "../../lib/shelf/weeks/ti-weeks-index";
import { TiCrumb, TiCrumbInfo } from "../../lib/tile/crumb/ti-crumb-index";
import {
  TiHtmlFrame,
  TiHtmlFrameInfo,
} from "../../lib/tile/html-frame/ti-html-frame-index";

type InstallCase = {
  globalName: string;
  info: TiComInfo;
  sfc: unknown;
  inBatch: boolean;
};

const CASES: InstallCase[] = [
  {
    globalName: "BatchFormName",
    info: BatchFormNameInfo,
    sfc: BatchFormName,
    inBatch: true,
  },
  {
    globalName: "TiBatchForm",
    info: TiBatchFormInfo,
    sfc: TiBatchForm,
    inBatch: true,
  },
  {
    globalName: "TiEditRecords",
    info: TiEditRecordsInfo,
    sfc: TiEditRecords,
    inBatch: true,
  },
  {
    globalName: "TiEditPairs",
    info: TiEditPairsInfo,
    sfc: TiEditPairs,
    inBatch: true,
  },
  {
    globalName: "TiInput",
    info: TiInputInfo,
    sfc: TiInput,
    inBatch: true,
  },
  {
    globalName: "TiInputCombo",
    info: TiInputComboInfo,
    sfc: TiInputCombo,
    inBatch: true,
  },
  {
    globalName: "TiInputDateRange",
    info: TiInputDateRangeInfo,
    sfc: TiInputDateRange,
    inBatch: true,
  },
  {
    globalName: "TiInputLngLat",
    info: TiInputLngLatInfo,
    sfc: TiInputLngLat,
    inBatch: true,
  },
  {
    globalName: "TiInputMultiLines",
    info: TiInputMultiLinesInfo,
    sfc: TiInputMultiLines,
    inBatch: true,
  },
  {
    globalName: "TiInputNumRange",
    info: TiInputNumRangeInfo,
    sfc: TiInputNumRange,
    inBatch: true,
  },
  {
    globalName: "TiCalendar",
    info: TiCalendarInfo,
    sfc: TiCalendar,
    inBatch: true,
  },
  {
    globalName: "TiTimeSlots",
    info: TiTimeSlotsInfo,
    sfc: TiTimeSlots,
    inBatch: true,
  },
  {
    globalName: "TiWeeks",
    info: TiWeeksInfo,
    sfc: TiWeeks,
    inBatch: true,
  },
  {
    globalName: "TiCrumb",
    info: TiCrumbInfo,
    sfc: TiCrumb,
    inBatch: true,
  },
  {
    globalName: "TiHtmlFrame",
    info: TiHtmlFrameInfo,
    sfc: TiHtmlFrame,
    inBatch: true,
  },
  {
    globalName: "TiRichTinyMCEditor",
    info: TiRichTinyMCEditorInfo,
    sfc: TiRichTinyMCEditor,
    inBatch: false,
  },
];

const batchCases = CASES.filter((c) => c.inBatch);
const onDemandCases = CASES.filter((c) => !c.inBatch);

beforeAll(() => {
  if (!(globalThis as any).ResizeObserver) {
    (globalThis as any).ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  const DocCtor = (globalThis as any).Document;
  if (!DocCtor || !(document instanceof DocCtor)) {
    (globalThis as any).Document = (document as any).constructor;
  }
});

type MountedHandle = {
  app: App;
  root: HTMLDivElement;
  warnings: string[];
  errors: unknown[];
};

const mountedHandles: MountedHandle[] = [];
const cleanApps: App[] = [];

async function flush() {
  await nextTick();
  await Promise.resolve();
  await nextTick();
  await Promise.resolve();
  await nextTick();
}

async function mountRegistered(
  globalName: string,
  props: Record<string, unknown>,
  setup: (app: App) => void
): Promise<MountedHandle> {
  const root = document.createElement("div");
  document.body.appendChild(root);
  const handle: MountedHandle = {
    app: undefined as unknown as App,
    root,
    warnings: [],
    errors: [],
  };
  const app = createApp({
    render: () => h(resolveComponent(globalName) as Component, props),
  });
  handle.app = app;
  app.config.warnHandler = (msg) => handle.warnings.push(msg);
  app.config.errorHandler = (err) => handle.errors.push(err);
  setup(app);
  app.mount(root);
  mountedHandles.push(handle);
  await flush();
  return handle;
}

function expectCleanWarnings(handle: MountedHandle) {
  expect(
    handle.warnings.filter((m) =>
      m.includes("missing template or render function")
    )
  ).toEqual([]);
  expect(
    handle.warnings.filter((m) => m.includes("Failed to resolve component"))
  ).toEqual([]);
  expect(handle.errors).toEqual([]);
  expect(handle.root.innerHTML.trim()).not.toBe("");
  expect(handle.root.innerHTML.trim()).not.toBe("<!---->");
}

afterEach(() => {
  for (const handle of mountedHandles.splice(0)) {
    handle.app.unmount();
    handle.root.remove();
  }
  for (const app of cleanApps.splice(0)) {
    if ((app as any)._instance) {
      app.unmount();
    }
  }
  delete (globalThis as any).tinymce;
  vi.restoreAllMocks();
});

function makeCleanApp(): App {
  const app = createApp({ render: () => null });
  cleanApps.push(app);
  return app;
}

describe("T-INSTALL: 16 个组件 install 注册真实 SFC", () => {
  it("批量注册 15 项满足全局名字面量与 app.component(name) === info.com", () => {
    const batchApp = makeCleanApp();
    installTiComponents(batchApp);

    for (const { globalName, info, sfc } of batchCases) {
      expect(info.name, `info.name of ${globalName}`).toBe(globalName);
      expect(info.com, `info.com of ${globalName}`).toBe(sfc);
      expect(batchApp.component(globalName), `global ${globalName}`).toBe(
        info.com
      );
      expect(batchApp.component(globalName)).toBe(sfc);
      expect(
        typeof (info.com as any).setup === "function" ||
          typeof (info.com as any).render === "function"
      ).toBe(true);
    }

    // box3 公开别名是 TiInput/TiInputInfo，不额外注册 TiInputBox3 别名
    expect(TiInputInfo.com).toBe(TiInput);
    expect(batchApp.component("TiInputBox3")).toBeUndefined();
    expect(batchApp.component("TiInputBox3Info")).toBeUndefined();

    // TinyMCE 不在批量集合中，不被擅自纳入批量安装
    expect(batchApp.component("TiRichTinyMCEditor")).toBeUndefined();
  });

  it.each(onDemandCases)(
    "$globalName 按需安装（app.use 与直接 install）都注册真实 SFC 且不污染注册表",
    ({ globalName, info, sfc }) => {
      expect(info.name).toBe(globalName);
      const appUseApp = makeCleanApp();
      appUseApp.use(info.install);
      expect(appUseApp.component(globalName)).toBe(info.com);
      expect(appUseApp.component(globalName)).toBe(sfc);

      const directApp = makeCleanApp();
      info.install(directApp);
      expect(directApp.component(globalName)).toBe(info.com);
      expect(directApp.component(globalName)).toBe(sfc);
    }
  );

  it("TiRichTinyMCEditor 不在 ALL_TI_COMS / tiGetComponent 中", () => {
    expect(tiGetComponent("TiRichTinyMCEditor", "")).toBeUndefined();
    expect(tiAllComponents().has("ti-rich-tiny-m-c-editor")).toBe(false);
  });

  it("按需注册通用形态与 TiComImpl 透传兼容", () => {
    const app1 = makeCleanApp();
    TiInputInfo.install(app1);
    expect(app1.component("TiInput")).toBe(TiInputInfo.com);
    expect(app1.component("TiInput")).toBe(TiInput);

    const app2 = makeCleanApp();
    app2.use(TiInputInfo.install);
    expect(app2.component("TiInput")).toBe(TiInputInfo.com);

    for (const { globalName, info } of batchCases) {
      const wrapped = tiGetComponent(info.name, "");
      expect(wrapped, globalName).toBeDefined();
      expect(wrapped!.com).toBe(info.com);
      expect(wrapped!.install).toBe(info.install);
      expect(wrapped!.name).toBe(info.name);
    }
    expect(tiGetComponent("ti-input", "")?.com).toBe(TiInputInfo.com);
  });

  it("ALL_TI_COMS 76 键与内部项清单不变（基线 f559501b）", () => {
    const keysBefore = [...tiAllComponents().keys()].sort();
    expect(tiAllComponents().size).toBe(76);
    expect(keysBefore).toHaveLength(76);

    const app = makeCleanApp();
    installTiComponents(app);
    expect([...tiAllComponents().keys()].sort()).toEqual(keysBefore);

    const inner = tiGetComponent("BatchFormName", "");
    expect(inner?.asInner).toBe(true);
    expect(inner?.race).toBe(TiComRace.INNER);
    expect(tiAllComponents().has("batch-form-name")).toBe(true);
  });

  it.each(batchCases)(
    "useFieldCom().autoGetCom({}, {}) 对 $globalName 返回原 SFC",
    ({ globalName, info, sfc }) => {
      const field = useFieldCom(
        { comType: globalName, comConf: { marker: globalName } },
        { defaultComType: "TiLabel" }
      );
      const got = field.autoGetCom({}, {});
      expect(got.comType).toBe(tiGetComponent(globalName, ""));
      expect(got.rawCom).toBe(info.com);
      expect(got.rawCom).toBe(sfc);
      expect(got.comConf.marker).toBe(globalName);
    }
  );

  it("TinyMCE schema 侧 info.com 路径仍是同一个 SFC", () => {
    expect(TiRichTinyMCEditorInfo.com).toBe(TiRichTinyMCEditor);
  });
});

describe("T-INSTALL: 代表性真实 SFC 全局挂载 smoke", () => {
  it("TiInput 输入框挂载非空且无 missing render 警告", async () => {
    const h0 = await mountRegistered(
      "TiInput",
      { value: "abc" },
      (app) => installTiComponents(app)
    );
    expectCleanWarnings(h0);
    expect(h0.root.querySelector("input")).not.toBeNull();
  });

  it("TiInputNumRange 字符串区间模板渲染非空文本", async () => {
    const h0 = await mountRegistered(
      "TiInputNumRange",
      { value: "[1,23]" },
      (app) => installTiComponents(app)
    );
    expectCleanWarnings(h0);
    expect(h0.root.querySelector(".ti-input-range-box.as-num")).not.toBeNull();
    expect(
      h0.root.querySelector(".for-val")?.textContent?.trim().length
    ).toBeGreaterThan(0);
  });

  it("TiInputDateRange 日期区间字符串模板渲染非空文本", async () => {
    const h0 = await mountRegistered(
      "TiInputDateRange",
      { value: "[2026-03-01,2026-03-31]", valueType: "str" },
      (app) => installTiComponents(app)
    );
    expectCleanWarnings(h0);
    expect(h0.root.querySelector(".ti-input-range-box.as-date")).not.toBeNull();
    expect(
      h0.root.querySelector(".for-val")?.textContent?.trim().length
    ).toBeGreaterThan(0);
  });

  it("TiCalendar 日历网格渲染非空 DOM", async () => {
    const h0 = await mountRegistered(
      "TiCalendar",
      { value: "2025-08-16", width: "280px", height: "260px" },
      (app) => installTiComponents(app)
    );
    expectCleanWarnings(h0);
    const cal = h0.root.querySelector(".ti-calendar");
    expect(cal).not.toBeNull();
    expect((cal?.innerHTML ?? "").length).toBeGreaterThan(50);
  });

  it("TiCrumb 列表项 tile 映射渲染 2 项", async () => {
    const h0 = await mountRegistered(
      "TiCrumb",
      { data: [{ id: "a", text: "甲" }, { id: "b", text: "乙" }], value: "b" },
      (app) => installTiComponents(app)
    );
    expectCleanWarnings(h0);
    expect(h0.root.querySelector(".ti-crumb")).not.toBeNull();
    expect(h0.root.querySelectorAll(".crumb-item")).toHaveLength(2);
    expect(h0.root.textContent).toContain("甲");
  });

  it("TiHtmlFrame 渲染 iframe 容器", async () => {
    const h0 = await mountRegistered(
      "TiHtmlFrame",
      { value: "<p>smoke-ok</p>" },
      (app) => installTiComponents(app)
    );
    expectCleanWarnings(h0);
    expect(h0.root.querySelector(".ti-html-frame iframe")).not.toBeNull();
  });

  it("TiWeeks 空配置渲染真实周日程视图", async () => {
    const w = await mountRegistered(
      "TiWeeks",
      {},
      (app) => installTiComponents(app)
    );
    expectCleanWarnings(w);
    expect(w.root.querySelector(".ti-weeks")).not.toBeNull();
    expect(w.root.querySelectorAll(".part-body > .part-day")).toHaveLength(7);
    expect(w.root.querySelectorAll(".part-day-head")).toHaveLength(7);
    expect(w.root.querySelectorAll(".ti-time-slots")).toHaveLength(7);
    expect(w.root.querySelector(".ti-weeks")?.textContent).not.toContain(
      "This is TiWeeks"
    );
  });

  it("TiTimeSlots 空配置渲染时间轨道", async () => {
    const t = await mountRegistered(
      "TiTimeSlots",
      {},
      (app) => installTiComponents(app)
    );
    expectCleanWarnings(t);
    expect(t.root.querySelector(".ti-time-slots")).not.toBeNull();
    expect(t.root.querySelector(".part-track")).not.toBeNull();
    expect(t.root.querySelector(".ti-time-slots")?.textContent).not.toContain(
      "This is TiTimeSlots"
    );
  });

  it("BatchFormName（INNER 但原已批量注册）渲染标题与勾选态", async () => {
    const h0 = await mountRegistered(
      "BatchFormName",
      { title: "字段A", name: "a", checkedNames: { a: true } },
      (app) => installTiComponents(app)
    );
    expectCleanWarnings(h0);
    expect(h0.root.querySelector(".batch-form-name .as-text")?.textContent).toBe(
      "字段A"
    );
    expect(
      h0.root.querySelector(".batch-form-name.is-checked")
    ).not.toBeNull();
  });

  it("TiRichTinyMCEditor 按需安装挂载并用外部 tinymce stub 初始化", async () => {
    const tinymceInitMock = vi.fn();
    (globalThis as any).tinymce = { init: tinymceInitMock };
    vi.spyOn(console, "log").mockImplementation(() => {});

    const h0 = await mountRegistered(
      "TiRichTinyMCEditor",
      {},
      (app) => app.use(TiRichTinyMCEditorInfo.install)
    );
    expectCleanWarnings(h0);
    expect(h0.root.querySelector(".ti-tiny-mce-editor")).not.toBeNull();
    expect(tinymceInitMock).toHaveBeenCalledTimes(1);
  });
});
