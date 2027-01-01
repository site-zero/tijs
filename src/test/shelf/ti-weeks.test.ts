// @vitest-environment happy-dom
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createApp, defineComponent, h, nextTick } from "vue";
import Sortable from "sortablejs";
import TiWeeks from "../../lib/shelf/weeks/TiWeeks.vue";
import TiTimeSlots from "../../lib/shelf/time-slots/TiTimeSlots.vue";
import { TiWeeksMeta } from "../../lib/shelf/weeks/ti-weeks-meta";
import { TiWeeksInfo } from "../../lib/shelf/weeks/ti-weeks-index";
import type {
  TiWeeksDayContext,
  TiWeeksEmitter,
  TiWeeksProps,
} from "../../lib/shelf/weeks/ti-weeks-types";
import {
  applyWeeksItemMoveModel,
  applyWeeksItemRemoveModel,
  applyWeeksTimeSlotsChangeModel,
  buildWeekDateKeys,
  formatWeeksEmitValue,
  groupWeeksItems,
  normalizeWeekBegin,
  resolveItemMoveFromSortable,
  revertSortableDom,
  shiftDayKey,
} from "../../lib/shelf/weeks/support";

beforeAll(() => {
  class ROStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  (globalThis as any).ResizeObserver = ROStub;
  (window as any).ResizeObserver = ROStub;
});

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

async function flush() {
  await nextTick();
  await new Promise((r) => setTimeout(r, 0));
  await nextTick();
}

type MountOptions = {
  slots?: Record<string, (...args: any[]) => any>;
  localComs?: Record<string, any>;
};

function mountWeeks(props: Record<string, any> = {}, opts: MountOptions = {}) {
  const el = document.createElement("div");
  document.body.appendChild(el);
  const emitted: Array<{ event: string; payload: any }> = [];
  const errors: unknown[] = [];
  const eventNames = [
    "change",
    "item-move",
    "item-remove",
    "time-slots-change",
  ];
  const listeners: Record<string, any> = {};
  for (const name of eventNames) {
    const camel =
      "on" +
      name
        .split("-")
        .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
        .join("");
    listeners[camel] = (payload: any) => {
      emitted.push({ event: name, payload });
      props[`on_${name}`]?.(payload);
    };
  }
  const renderProps = { ...props, ...listeners };
  const app = createApp({
    render: () => h(TiWeeks as any, renderProps, opts.slots),
  });
  app.config.errorHandler = (err) => errors.push(err);
  for (const [k, comp] of Object.entries(opts.localComs ?? {})) {
    app.component(k, comp);
  }
  app.mount(el);
  return {
    el,
    app,
    emitted,
    errors,
    done() {
      app.unmount();
      el.remove();
    },
  };
}

function dayDates(el: HTMLElement): string[] {
  return Array.from(el.querySelectorAll(".part-body > .part-day")).map(
    (d) => d.getAttribute("data-date") || ""
  );
}

function findChildInstances(
  vnode: any,
  type: any,
  out: any[] = [],
  seen = new Set()
): any[] {
  if (!vnode || typeof vnode !== "object" || seen.has(vnode)) {
    return out;
  }
  seen.add(vnode);
  if (vnode.type === type && vnode.component) {
    out.push(vnode.component);
  }
  if (vnode.component?.subTree) {
    findChildInstances(vnode.component.subTree, type, out, seen);
  }
  if (Array.isArray(vnode.children)) {
    for (const c of vnode.children) {
      findChildInstances(c, type, out, seen);
    }
  }
  return out;
}

function makeDomList(date: string, texts: string[]) {
  const list = document.createElement("div");
  list.className = "part-all-day-list";
  list.dataset.date = date;
  for (const t of texts) {
    const it = document.createElement("div");
    it.className = "part-all-day-item";
    it.textContent = t;
    list.appendChild(it);
  }
  return list;
}

function childTexts(el: HTMLElement): string[] {
  return Array.from(el.children).map(
    (c) => c.querySelector(".part-item-text")?.textContent ?? c.textContent ?? ""
  );
}

describe("TiWeeks 日期与 weekBegin 纯函数", () => {
  it("默认 weekBegin=0 周日开头，支持 0..6 任意一天", () => {
    expect(normalizeWeekBegin(undefined)).toBe(0);
    expect(normalizeWeekBegin(7)).toBe(0);
    expect(normalizeWeekBegin(-1)).toBe(0);
    // 2027-01-06 是周三
    expect(buildWeekDateKeys("2027-01-06", 0)).toEqual([
      "2027-01-03",
      "2027-01-04",
      "2027-01-05",
      "2027-01-06",
      "2027-01-07",
      "2027-01-08",
      "2027-01-09",
    ]);
    expect(buildWeekDateKeys("2027-01-06", 1)[0]).toBe("2027-01-04");
    for (let wb = 0; wb <= 6; wb++) {
      const keys = buildWeekDateKeys("2027-01-06", wb);
      expect(keys).toHaveLength(7);
      expect(keys[0]).toBe(shiftDayKey("2027-01-06", -((3 - wb + 7) % 7)));
      expect(keys[6]).toBe(shiftDayKey(keys[0], 6));
      expect(keys.includes("2027-01-06")).toBe(true);
    }
  });

  it("普通周、跨月周、跨年周与闰年 7 天日期键正确", () => {
    // 跨月：2027-02-01 周一，周日开头则前一月 1-31 起
    expect(buildWeekDateKeys("2027-02-01", 0)[0]).toBe("2027-01-31");
    expect(buildWeekDateKeys("2027-02-01", 0)[6]).toBe("2027-02-06");
    // 跨年：2027-01-01 周五，周一开始则 2026-12-28 起
    expect(buildWeekDateKeys("2027-01-01", 1)).toEqual([
      "2026-12-28",
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
      "2027-01-01",
      "2027-01-02",
      "2027-01-03",
    ]);
    // 闰年 2028-02-28 起跨 2-29
    const leapKeys = buildWeekDateKeys("2028-02-29", 0);
    expect(leapKeys[0]).toBe("2028-02-27");
    expect(leapKeys[6]).toBe("2028-03-04");
    expect(leapKeys).toContain("2028-02-29");
  });

  it("valueType 与 valueFormat 控制 change 输出格式", () => {
    expect(formatWeeksEmitValue("2027-01-08", "str", "yyyy-MM-dd")).toBe(
      "2027-01-08"
    );
    expect(formatWeeksEmitValue("2027-01-08", "str", "yyyy/MM/dd")).toBe(
      "2027/01/08"
    );
    const asDate = formatWeeksEmitValue("2027-01-08", "date") as Date;
    expect(asDate).toBeInstanceOf(Date);
    expect([asDate.getFullYear(), asDate.getMonth() + 1, asDate.getDate()]).toEqual([
      2027, 1, 8,
    ]);
    const asMs = formatWeeksEmitValue("2027-01-08", "ms") as number;
    expect(asMs).toBe(asDate.getTime());
  });

  it("事项按日分组、自定义 getItemDate、非本周事项不显示且不改原数组", () => {
    const items = [
      { id: 1, biz: "2027-01-04", label: "A" },
      { id: 2, biz: new Date(2027, 0, 4), label: "B" },
      { id: 3, biz: "2027-02-01", label: "Outside" },
      { id: 4, biz: "bad-date", label: "Bad" },
    ];
    const snapshot = items.map((it) => ({ ...it }));
    const grouped = groupWeeksItems(
      items,
      buildWeekDateKeys("2027-01-06", 0),
      (it) => it.biz
    );
    expect(grouped["2027-01-04"].map((x) => x.label)).toEqual(["A", "B"]);
    expect(Object.values(grouped).flat()).toHaveLength(2);
    expect(items).toEqual(snapshot);
  });
});

describe("TiWeeks 挂载、周导航与 value 契约", () => {
  it("默认周日开头、7 列渲染、showTimeSlots 默认 true 且 change 初始不发", async () => {
    const m = mountWeeks({ value: "2027-01-06" });
    await flush();
    const root = m.el.firstElementChild as HTMLElement;
    expect(root.classList.contains("ti-weeks")).toBe(true);
    expect(m.el.querySelectorAll(".part-body > .part-day")).toHaveLength(7);
    expect(dayDates(m.el)).toEqual(buildWeekDateKeys("2027-01-06", 0));
    expect(dayDates(m.el)[0]).toBe("2027-01-03");
    expect(m.el.querySelectorAll(".ti-time-slots")).toHaveLength(7);
    expect(root.textContent).not.toContain("This is TiWeeks");
    expect(m.emitted).toEqual([]);
    expect(m.errors).toEqual([]);
    m.done();
  });

  it.each([0, 1, 2, 3, 4, 5, 6])(
    "weekBegin=%i 时挂载出对应起始日的 7 列",
    async (wb) => {
      const m = mountWeeks({ value: "2027-01-06", weekBegin: wb });
      await flush();
      expect(dayDates(m.el)).toEqual(buildWeekDateKeys("2027-01-06", wb));
      m.done();
    }
  );

  it("消费 width/height/className/style，showTimeSlots=false 不渲染 TiTimeSlots", async () => {
    const m = mountWeeks({
      value: "2027-01-06",
      width: "840px",
      height: "480px",
      className: "my-weeks-cls",
      style: { borderTopWidth: "3px" },
      showTimeSlots: false,
    });
    await flush();
    const root = m.el.firstElementChild as HTMLElement;
    expect(root.className).toContain("my-weeks-cls");
    expect(root.style.width).toBe("840px");
    expect(root.style.height).toBe("480px");
    expect(root.style.borderTopWidth).toBe("3px");
    expect(m.el.querySelectorAll(".ti-time-slots")).toHaveLength(0);
    expect(m.el.querySelectorAll(".part-day-slots")).toHaveLength(0);
    expect(m.el.querySelectorAll(".part-all-day")).toHaveLength(7);
    m.done();
  });

  it("点日期头触发 change（同值去重）并更新选中高亮；切周与回今天正确", async () => {
    const m = mountWeeks({
      value: "2027-01-06",
      today: "2027-02-14",
      weekBegin: 0,
      valueFormat: "yyyy/MM/dd",
    });
    await flush();
    const heads = () =>
      m.el.querySelectorAll(".part-day-head") as NodeListOf<HTMLElement>;

    // 当前选中日再点一次不重复 emit
    heads()[3].click();
    await flush();
    expect(m.emitted).toEqual([]);

    heads()[5].click(); // 2027-01-08
    await flush();
    expect(m.emitted).toEqual([
      { event: "change", payload: "2027/01/08" },
    ]);
    const selectedCol = m.el.querySelector(".part-day.is-selected");
    expect(selectedCol?.getAttribute("data-date")).toBe("2027-01-08");

    (m.el.querySelector(".part-btn-next") as HTMLButtonElement).click();
    await flush();
    expect(m.emitted[1]).toEqual({ event: "change", payload: "2027/01/15" });

    (m.el.querySelector(".part-btn-prev") as HTMLButtonElement).click();
    await flush();
    expect(m.emitted[2]).toEqual({ event: "change", payload: "2027/01/08" });

    (m.el.querySelector(".part-btn-today") as HTMLButtonElement).click();
    await flush();
    expect(m.emitted[3]).toEqual({ event: "change", payload: "2027/02/14" });
    expect(dayDates(m.el)).toContain("2027-02-14");

    // 已回到今天，再点今天去重
    (m.el.querySelector(".part-btn-today") as HTMLButtonElement).click();
    await flush();
    expect(m.emitted).toHaveLength(4);
    expect(m.errors).toEqual([]);
    m.done();
  });

  it("valueType=date/ms/auto 的 change 输出与外部 value 变更同步视图", async () => {
    const state = { value: new Date(2027, 0, 6) as any };
    const chgs: any[] = [];
    const el = document.createElement("div");
    document.body.appendChild(el);
    const app = createApp({
      render: () =>
        h(TiWeeks as any, {
          value: state.value,
          valueType: "auto",
          onChange: (v: any) => {
            chgs.push(v);
            state.value = v;
          },
        }),
    });
    app.mount(el);
    await flush();
    // auto 由 Date 推断为 date
    const heads = el.querySelectorAll(".part-day-head");
    (heads[4] as HTMLElement).click();
    await flush();
    expect(chgs[0]).toBeInstanceOf(Date);
    // 父层回写后外部 value 变更同步选中与周列
    const nextCol = el.querySelector(".part-day.is-selected");
    expect(nextCol?.getAttribute("data-date")).toBe("2027-01-07");
    app.unmount();
    el.remove();

    const m2 = mountWeeks({ value: "2027-01-06", valueType: "ms" });
    await flush();
    (m2.el.querySelectorAll(".part-day-head")[0] as HTMLElement).click();
    await flush();
    expect(typeof m2.emitted[0].payload).toBe("number");
    expect(m2.emitted[0].payload).toBe(
      formatWeeksEmitValue("2027-01-03", "ms")
    );
    m2.done();

    // value 未传时回退 today 输出 str
    const m3 = mountWeeks({ today: "2027-03-10" });
    await flush();
    expect(dayDates(m3.el)[0]).toBe("2027-03-07");
    m3.done();
  });

  it("showHead=false 隐藏顶栏；#head 插槽收到 rangeText/prevWeek/nextWeek/goToday", async () => {
    const m = mountWeeks({ value: "2027-01-06", showHead: false });
    await flush();
    expect(m.el.querySelector(".part-head")).toBeNull();
    m.done();

    let scope: any = null;
    const m2 = mountWeeks(
      { value: "2027-01-06" },
      {
        slots: {
          head: (s: any) => {
            scope = s;
            return h(
              "button",
              { class: "my-custom-head", onClick: () => s.nextWeek() },
              s.rangeText
            );
          },
        },
      }
    );
    await flush();
    expect(scope).toBeTruthy();
    expect(scope.rangeText).toBe("2027-01-03 ~ 2027-01-09");
    expect(typeof scope.prevWeek).toBe("function");
    expect(typeof scope.goToday).toBe("function");
    expect(m2.el.querySelector(".part-btn-next")).toBeNull();
    (m2.el.querySelector(".my-custom-head") as HTMLButtonElement).click();
    await flush();
    expect(m2.emitted[0].event).toBe("change");
    expect(scope.rangeText).not.toBe("2027-01-03 ~ 2027-01-09");
    m2.done();
  });

  it("i18nPrefix 与 isToday/isWeekend 标记生效", async () => {
    const m = mountWeeks({
      value: "2027-01-06",
      today: "2027-01-04",
      i18nPrefix: "dt-w",
    });
    await flush();
    expect(m.el.querySelectorAll(".part-day.is-today")).toHaveLength(1);
    expect(
      (m.el.querySelector(".part-day.is-today") as HTMLElement).dataset.date
    ).toBe("2027-01-04");
    expect(m.el.querySelectorAll(".part-day.is-weekend").length).toBe(2);
    const firstWeekday = m.el.querySelector(".part-weekday")?.textContent || "";
    expect(firstWeekday.length).toBeGreaterThan(0);
    m.done();
  });
});

describe("TiWeeks 上半区：分组渲染、覆盖优先级、删除与只读", () => {
  const baseItems = [
    { id: "a", date: "2027-01-04", text: "Alpha", icon: "fas-star" },
    { id: "b", date: "2027-01-04", title: "BetaTitle" },
    { id: "c", date: "2027-01-06", text: "Gamma" },
    { id: "d", date: "2027-02-20", text: "OtherWeek" },
  ];

  it("默认行一项一行、text/title 回退与 icon、按 getItemDate/getItemText 自定义", async () => {
    const m = mountWeeks({
      value: "2027-01-06",
      items: baseItems,
    });
    await flush();
    const col0404 = m.el.querySelector('.part-day[data-date="2027-01-04"]')!;
    const rows = col0404.querySelectorAll(".part-all-day-item");
    expect(rows).toHaveLength(2);
    expect(rows[0].querySelector(".part-item-text")?.textContent).toBe("Alpha");
    expect(rows[1].querySelector(".part-item-text")?.textContent).toBe(
      "BetaTitle"
    );
    const iconWrap = rows[0].querySelector(".part-item-icon") as HTMLElement;
    expect(iconWrap).toBeTruthy();
    const iconEl = iconWrap.querySelector("i") as HTMLElement;
    expect(iconEl).toBeTruthy();
    expect(iconEl.className).toContain("fa-star");
    expect(m.el.textContent).not.toContain("OtherWeek");
    m.done();

    const m2 = mountWeeks({
      value: "2027-01-06",
      items: baseItems.map((it) => ({ ...it, bizDate: it.date, customText: `T-${it.id}` })),
      getItemDate: (it: any) => it.bizDate,
      getItemText: (it: any) => it.customText,
    });
    await flush();
    expect(
      m2.el.querySelector('.part-day[data-date="2027-01-04"]')?.textContent
    ).toContain("T-a");
    m2.done();
  });

  it("allDayCom（对象/函数 + comConf 合并上下文）覆盖默认列表", async () => {
    const received: any[] = [];
    const LocalCard = defineComponent({
      props: ["date", "items", "dayIndex", "isToday", "isSelected", "tag"],
      setup(props: any) {
        received.push(props);
        return () =>
          h(
            "div",
            { class: "local-card" },
            `${props.date}|${props.items.length}|${props.tag ?? ""}`
          );
      },
    });
    const m = mountWeeks(
      {
        value: "2027-01-06",
        items: baseItems,
        allDayCom: () => ({
          comType: "LocalCard",
          comConf: (c: TiWeeksDayContext) => ({
            tag: `n=${c.items.length}-d=${c.dayIndex}`,
          }),
        }),
      },
      { localComs: { LocalCard } }
    );
    await flush();
    expect(m.el.querySelectorAll(".part-all-day-list")).toHaveLength(0);
    expect(m.el.querySelectorAll(".local-card")).toHaveLength(7);
    expect(received.length).toBeGreaterThanOrEqual(7);
    expect(received[1].date).toBe("2027-01-04");
    expect(received[1].items).toHaveLength(2);
    expect(received[1].dayIndex).toBe(1);
    expect(received[1].tag).toContain("n=2");
    m.done();

    // 对象 comConf 覆盖补充上下文（默认上下文为基础、调用方 comConf 覆盖）
    const OverrideCard = defineComponent({
      props: ["date", "items"],
      setup(props: any) {
        return () =>
          h(
            "div",
            { class: "override-card" },
            `${props.date}:${Array.isArray(props.items) ? "arr" : String(props.items)}`
          );
      },
    });
    const m2 = mountWeeks(
      {
        value: "2027-01-06",
        items: baseItems,
        allDayCom: {
          comType: "OverrideCard",
          comConf: { items: "custom-override", tag: "=date" },
        },
      },
      { localComs: { OverrideCard } }
    );
    await flush();
    expect(m2.el.querySelectorAll(".override-card")[0].textContent).toBe(
      `${dayDates(m2.el)[0]}:custom-override`
    );
    m2.done();

    // 已注册内建组件 comType 走 tiGetComponent 解析
    const m3 = mountWeeks({
      value: "2027-01-06",
      items: baseItems,
      allDayCom: {
        comType: "TiLabel",
        comConf: (ctx: TiWeeksDayContext) => ({ value: `cnt=${ctx.items.length}` }),
      },
    });
    await flush();
    expect(m3.el.querySelectorAll(".part-all-day-list")).toHaveLength(0);
    expect(m3.el.querySelectorAll(".part-all-day .ti-label").length).toBe(7);
    expect(m3.el.querySelector('.part-day[data-date="2027-01-04"] .ti-label')?.textContent).toContain("cnt=2");
    m3.done();
  });

  it("#all-day 插槽优先级高于 allDayCom，且收到完整 DayContext", async () => {
    let gotCtx: any = null;
    const m = mountWeeks(
      {
        value: "2027-01-06",
        items: baseItems,
        allDayCom: { comType: "TiLabel", comConf: { value: "should-not-render" } },
      },
      {
        slots: {
          "all-day": (ctx: TiWeeksDayContext) => {
            if (ctx.date === "2027-01-04") gotCtx = ctx;
            return h("div", { class: "slot-day" }, `${ctx.date}=${ctx.items.length}`);
          },
        },
      }
    );
    await flush();
    expect(m.el.querySelectorAll(".slot-day")).toHaveLength(7);
    expect(m.el.querySelectorAll(".ti-label")).toHaveLength(0);
    expect(gotCtx).toMatchObject({
      date: "2027-01-04",
      dayIndex: 1,
      isToday: false,
      isSelected: false,
    });
    expect(gotCtx.items).toHaveLength(2);
    m.done();
  });

  it("删除按钮发 item-remove 正确载荷且不改 props.items；readonly/deletable=false 生效", async () => {
    const items = baseItems.map((it) => ({ ...it }));
    const snapshot = JSON.stringify(items);
    const m = mountWeeks({ value: "2027-01-06", items });
    await flush();
    const col = m.el.querySelector('.part-day[data-date="2027-01-04"]')!;
    const btn = col.querySelector(".part-item-remove") as HTMLButtonElement;
    expect(btn).toBeTruthy();
    expect(btn.getAttribute("aria-label")).toBeTruthy();
    btn.click();
    await flush();
    const removes = m.emitted.filter((e) => e.event === "item-remove");
    expect(removes).toHaveLength(1);
    expect(removes[0].payload).toEqual({
      item: items[0],
      date: "2027-01-04",
      index: 0,
    });
    expect(JSON.stringify(items)).toBe(snapshot);
    expect(m.emitted.filter((e) => e.event === "item-move")).toHaveLength(0);
    m.done();

    const ro = mountWeeks({ value: "2027-01-06", items, readonly: true });
    await flush();
    expect(ro.el.querySelectorAll(".part-item-remove")).toHaveLength(0);
    expect(ro.el.querySelector(".part-all-day-item")?.classList.contains("is-draggable")).toBe(false);
    ro.done();

    const nd = mountWeeks({ value: "2027-01-06", items, deletable: false });
    await flush();
    expect(nd.el.querySelectorAll(".part-item-remove")).toHaveLength(0);
    nd.done();
  });
});

describe("TiWeeks Sortable 还原、onEnd 接线与 exampleModel 回写", () => {


  it("跨天/同天 Sortable onEnd：先还原 DOM 再发 item-move，载荷精确且同位置不 emit", async () => {
    const itemsA = [
      { id: 0, date: "2027-01-04", text: "A0" },
      { id: 1, date: "2027-01-04", text: "A1" },
      { id: 2, date: "2027-01-04", text: "A2" },
    ];
    const itemsB = [{ id: 10, date: "2027-01-05", text: "B0" }];
    const all: Record<string, any[]> = { "2027-01-04": itemsA, "2027-01-05": itemsB };
    const getDayItems = (d: string) => all[d] ?? [];

    // 1) 纯 handler：跨天移动真实节点 A1 -> to
    const from = makeDomList("2027-01-04", ["A0", "A1", "A2"]);
    const to = makeDomList("2027-01-05", ["B0"]);
    document.body.append(from, to);
    const nodeA1 = from.children[1] as HTMLElement;
    to.appendChild(nodeA1);

    const movePayload = resolveItemMoveFromSortable(
      { from, to, item: nodeA1, oldIndex: 1, newIndex: 1 },
      getDayItems
    );
    expect(movePayload).toEqual({
      item: itemsA[1],
      fromDate: "2027-01-04",
      toDate: "2027-01-05",
      fromIndex: 1,
      toIndex: 1,
    });
    expect(childTexts(from)).toEqual(["A0", "A1", "A2"]);
    expect(childTexts(to)).toEqual(["B0"]);

    // 同天移动：A0 -> 索引 2
    const nodeA0 = from.children[0] as HTMLElement;
    from.appendChild(nodeA0);
    expect(childTexts(from)).toEqual(["A1", "A2", "A0"]);
    const samePayload = resolveItemMoveFromSortable(
      { from, to: from, item: nodeA0, oldIndex: 0, newIndex: 2 },
      getDayItems
    );
    expect(samePayload).toMatchObject({
      fromDate: "2027-01-04",
      toDate: "2027-01-04",
      fromIndex: 0,
      toIndex: 2,
    });
    expect(childTexts(from)).toEqual(["A0", "A1", "A2"]);

    // 同位置不动：不产出 payload 且 DOM 不变
    const noop = resolveItemMoveFromSortable(
      { from, to: from, item: from.children[1] as HTMLElement, oldIndex: 1, newIndex: 1 },
      getDayItems
    );
    expect(noop).toBeNull();
    expect(childTexts(from)).toEqual(["A0", "A1", "A2"]);
    revertSortableDom({ from, item: from.children[0] as HTMLElement, oldIndex: 0 });

    // 2) 组件真实 Sortable 实例的 options.onEnd 接线 + 实例 group 唯一 + 卸载清理
    const m = mountWeeks({
      value: "2027-01-06",
      items: [...itemsA, ...itemsB],
    });
    await flush();
    const list0404 = m.el.querySelector('.part-all-day-list[data-date="2027-01-04"]') as HTMLElement;
    const list0405 = m.el.querySelector('.part-all-day-list[data-date="2027-01-05"]') as HTMLElement;
    const s0404 = Sortable.get(list0404);
    const s0405 = Sortable.get(list0405);
    expect(s0404).toBeTruthy();
    expect(s0405).toBeTruthy();
    const optGroup: any = s0404!.option("group");
    const otherGroup: any = s0405!.option("group");
    // 同一 TiWeeks 实例共享 group 名；不同实例 group 名不同
    expect(optGroup?.name ?? optGroup).toBe(otherGroup?.name ?? otherGroup);

    const m2 = mountWeeks({ value: "2027-01-06", items: [...itemsA] });
    await flush();
    const m2List = m2.el.querySelector(".part-all-day-list") as HTMLElement;
    const m2Group: any = Sortable.get(m2List)!.option("group");
    expect(m2Group?.name ?? m2Group).not.toBe(optGroup?.name ?? optGroup);

    // 模拟 Sortable 已完成的 DOM 移动并调用 onEnd
    const dragEl = list0404.children[1] as HTMLElement;
    list0405.appendChild(dragEl);
    s0404!.options.onEnd?.({
      from: list0404,
      to: list0405,
      item: dragEl,
      oldIndex: 1,
      newIndex: 1,
    } as any);
    await flush();
    expect(childTexts(list0404)).toEqual(["A0", "A1", "A2"]);
    expect(childTexts(list0405)).toEqual(["B0"]);
    const evts = m.emitted.filter((e) => e.event === "item-move");
    expect(evts).toHaveLength(1);
    expect(evts[0].payload).toEqual({
      item: itemsA[1],
      fromDate: "2027-01-04",
      toDate: "2027-01-05",
      fromIndex: 1,
      toIndex: 1,
    });

    m.done();
    expect(Sortable.get(list0404)).toBeFalsy();
    m2.done();

    // readonly / draggable=false 联动 disabled
    const ro = mountWeeks({ value: "2027-01-06", items: itemsA, readonly: true });
    await flush();
    const roList = ro.el.querySelector(".part-all-day-list") as HTMLElement;
    expect(Sortable.get(roList)!.option("disabled")).toBe(true);
    ro.done();

    const nd = mountWeeks({ value: "2027-01-06", items: itemsA, draggable: false });
    await flush();
    const ndList = nd.el.querySelector(".part-all-day-list") as HTMLElement;
    expect(Sortable.get(ndList)!.option("disabled")).toBe(true);
    nd.done();
  });

  it("exampleModel 纯函数：item-move（同天/跨天/空目标天）不修改原 items 并正确换日期", () => {
    const items = [
      { id: "m1", date: "2027-01-04", text: "A1" },
      { id: "m2", date: "2027-01-04", text: "A2" },
      { id: "m3", date: "2027-01-04", text: "A3" },
      { id: "x1", date: "2027-01-06", text: "C1" },
    ];
    const nextConf = { items, keep: 7 };
    // 同天 0 -> 2
    const same = applyWeeksItemMoveModel(
      { item: items[0], fromDate: "2027-01-04", toDate: "2027-01-04", fromIndex: 0, toIndex: 2 },
      nextConf
    );
    expect(same.items.map((it) => it.id)).toEqual(["m2", "m3", "m1", "x1"]);

    // 跨天：m2 从 01-04 第 1 位移到 01-06 第 0 位
    const cross = applyWeeksItemMoveModel(
      { item: items[1], fromDate: "2027-01-04", toDate: "2027-01-06", fromIndex: 1, toIndex: 0 },
      nextConf
    );
    const targetDay = groupWeeksItems(cross.items, ["2027-01-06"] as string[])["2027-01-06"];
    expect(targetDay.map((it) => it.id)).toEqual(["m2", "x1"]);
    expect(cross.items.find((it) => it.id === "m2")?.date).toBe("2027-01-06");
    expect(items[1].date).toBe("2027-01-04"); // 原对象不被改
    expect(cross.items).not.toContain(items[1]);

    // 跨天到本周内无事项的日期（如 01-05 原本 0 项）
    const toEmpty = applyWeeksItemMoveModel(
      { item: items[2], fromDate: "2027-01-04", toDate: "2027-01-05", fromIndex: 2, toIndex: 0 },
      nextConf
    );
    expect(groupWeeksItems(toEmpty.items, ["2027-01-05"])["2027-01-05"].map((x) => x.id)).toEqual(["m3"]);
    expect(toEmpty.items.map((x) => x.id)).toContain("x1");
    expect(toEmpty.items).toHaveLength(4);
  });

  it("exampleModel 纯函数：item-remove 与 time-slots-change 正确生成副本", () => {
    const items = [
      { id: "r1", date: "2027-01-04" },
      { id: "r2", date: "2027-01-04" },
      { id: "r3", date: "2027-01-05" },
    ];
    const rem = applyWeeksItemRemoveModel(
      { item: items[1], date: "2027-01-04", index: 1 },
      { items }
    );
    expect(rem.items.map((it) => it.id)).toEqual(["r1", "r3"]);
    expect(items).toHaveLength(3);

    const oldDayConf = { value: [{ start: "09:00", end: "10:00" }], step: 30, startTime: "08:00" };
    const oldOtherConf = { value: [{ start: "11:00", end: "12:00" }] };
    const nextConf = {
      dayTimeSlots: {
        "2027-01-04": oldDayConf,
        "2027-01-05": oldOtherConf,
      },
    };
    const newBlocks = [{ id: "b9", start: "09:30", end: "10:30", text: "Moved" }];
    const ts = applyWeeksTimeSlotsChangeModel(
      { date: "2027-01-04", value: newBlocks as any },
      nextConf
    );
    expect(ts.dayTimeSlots["2027-01-04"].value).toEqual(newBlocks);
    expect((ts.dayTimeSlots["2027-01-04"] as any).step).toBe(30);
    expect((ts.dayTimeSlots["2027-01-04"] as any).startTime).toBe("08:00");
    expect(ts.dayTimeSlots["2027-01-05"]).toBe(oldOtherConf);
    expect(oldDayConf.value[0].start).toBe("09:00");
    expect(nextConf.dayTimeSlots["2027-01-04"]).toBe(oldDayConf);
  });

  it("meta 契约：无 scaffold、group/defaultProps/exampleModel 有效且示例 comConf 可挂载", async () => {
    expect(TiWeeksMeta.tags ?? []).not.toContain("scaffold");
    expect(TiWeeksMeta.group).toBe("schedule");
    const names = (TiWeeksMeta.exampleProps ?? []).map((e) => e.name);
    expect(names.length).toBeGreaterThanOrEqual(3);
    expect(names).toContain(TiWeeksMeta.defaultProps);
    expect(TiWeeksMeta.exampleModel).toMatchObject({ change: "value" });

    for (const ex of TiWeeksMeta.exampleProps ?? []) {
      const m = mountWeeks(ex.comConf as Record<string, any>);
      await flush();
      expect(m.errors).toEqual([]);
      expect(m.el.querySelectorAll(".part-day")).toHaveLength(7);
      if ((ex.comConf as any).showTimeSlots === false) {
        expect(m.el.querySelectorAll(".ti-time-slots")).toHaveLength(0);
      }
      m.done();
    }
  });
});

describe("TiWeeks 下半区：TiTimeSlots props 合并与 change 转发", () => {
  it("合并优先级 default < timeSlotsProps < dayTimeSlots[date]，不串上半区 items，readonly 最高优先", async () => {
    const m = mountWeeks({
      value: "2027-01-06",
      items: [{ id: "up1", date: "2027-01-04", text: "上半区事项不是时间块" }],
      timeSlotsProps: {
        step: 15,
        startTime: "08:00",
        endTime: "18:00",
        value: [{ start: "09:00", end: "10:00", text: "shared" }],
      },
      dayTimeSlots: {
        "2027-01-05": {
          step: 60,
          value: [{ start: "11:00", end: "12:00", text: "day-only" }],
        },
      },
    });
    await flush();
    const tsInsts = findChildInstances((m.app as any)._instance.subTree, TiTimeSlots);
    expect(tsInsts).toHaveLength(7);
    const byDate: Record<string, any> = {};
    for (const inst of tsInsts) {
      const colDate = (inst.vnode.el as HTMLElement)
        .closest(".part-day")
        ?.getAttribute("data-date") as string;
      byDate[colDate] = inst;
    }
    // 有单日配置：dayTimeSlots 覆盖 step/value，未覆盖 startTime 沿用 timeSlotsProps
    expect(byDate["2027-01-05"].props.step).toBe(60);
    expect(byDate["2027-01-05"].props.startTime).toBe("08:00");
    expect(byDate["2027-01-05"].props.value).toEqual([
      { start: "11:00", end: "12:00", text: "day-only" },
    ]);
    // 无单日配置：沿用共享 value，绝不串上半区 items
    expect(byDate["2027-01-04"].props.step).toBe(15);
    expect(byDate["2027-01-04"].props.value).toEqual([
      { start: "09:00", end: "10:00", text: "shared" },
    ]);
    expect(byDate["2027-01-06"].props.value).toEqual([
      { start: "09:00", end: "10:00", text: "shared" },
    ]);
    m.done();

    // 无共享 value 时默认 []
    const mDef = mountWeeks({ value: "2027-01-06" });
    await flush();
    const tsDef = findChildInstances((mDef.app as any)._instance.subTree, TiTimeSlots);
    expect(tsDef[0].props.value).toEqual([]);
    mDef.done();

    // readonly 强制覆盖单日 readonly:false
    const mRo = mountWeeks({
      value: "2027-01-06",
      readonly: true,
      timeSlotsProps: { readonly: false },
      dayTimeSlots: { "2027-01-05": { readonly: false } },
    });
    await flush();
    const tsRo = findChildInstances((mRo.app as any)._instance.subTree, TiTimeSlots);
    for (const inst of tsRo) {
      expect(inst.props.readonly).toBe(true);
    }
    mRo.done();
  });

  it("子 TiTimeSlots 发出 change 时向上转发 time-slots-change 且不修改 dayTimeSlots", async () => {
    const daySlots = {
      "2027-01-05": { value: [{ start: "09:00", end: "10:00", text: "old" }] },
    };
    const m = mountWeeks({
      value: "2027-01-06",
      dayTimeSlots: daySlots,
    });
    await flush();
    const tsInsts = findChildInstances((m.app as any)._instance.subTree, TiTimeSlots);
    const target = tsInsts.find(
      (inst) =>
        (inst.vnode.el as HTMLElement)
          .closest(".part-day")
          ?.getAttribute("data-date") === "2027-01-05"
    );
    const nextBlocks = [{ start: "10:00", end: "11:00", text: "new" }];
    target.emit("change", nextBlocks);
    await flush();
    const evts = m.emitted.filter((e) => e.event === "time-slots-change");
    expect(evts).toHaveLength(1);
    expect(evts[0].payload).toEqual({ date: "2027-01-05", value: nextBlocks });
    expect(daySlots["2027-01-05"].value[0].text).toBe("old");
    expect(m.errors).toEqual([]);
    m.done();
  });
});

describe("TiWeeks 类型导出快照", () => {
  it("TiWeeksInfo 组装 types/install/com 且 emitter 重载类型可用", () => {
    const emitter: TiWeeksEmitter = () => {};
    expect(emitter).toBeTruthy();
    expect(TiWeeksInfo.name).toBe("TiWeeks");
    expect(typeof TiWeeksInfo.install).toBe("function");
    const p: TiWeeksProps = { weekBegin: 2 };
    expect(p.weekBegin).toBe(2);
  });
});
