<script setup lang="ts">
  import _ from "lodash";
  import { computed, nextTick, onMounted, onUnmounted, provide, ref, watch } from "vue";
  import {
    ActionBarItem,
    AppModalInitProps,
    AppModelActionHandler,
    AppModelApi,
    AppModelBinding,
    BUS_KEY,
    Callback,
    EmitAdaptor,
    Vars,
  } from "../../_type";
  import { CssUtils, I18n } from "../../core";
  import type {
    ActionBarEvent,
    BlockEvent,
    BlockProps,
  } from "../../lib";
  import {
    createAppBus,
    getAppModelListenEvents,
    makeAppModelDataProps,
    makeAppModelEventListeners,
    positionToTransName,
    watchAppResize,
  } from "../../lib";
  import TiBlock from "../../lib/shelf/block/TiBlock.vue";
  import TiActionBar from "../../lib/action/actionbar/TiActionBar.vue";
  import { Alert } from "./support/lib-app-alert";
  import {
    DEFAULT_MIN_HEIGHT,
    DEFAULT_MIN_WIDTH,
    MODAL_RESIZE_DIRS,
    EdgeFlags,
    ModalBox,
    ResizeDir,
    SizeLimits,
    ViewportSize,
    canResizeInDir,
    fitModalBoxToViewport,
    getInitialPositionEdges,
    getTouchedEdgesFromBox,
    moveModalBox,
    resizeModalBox,
    snapModalBox,
    toPxLimit,
  } from "./modal-geometry";
  import { makeModalKeep } from "./modal-keep";

  const props = withDefaults(defineProps<AppModalInitProps>(), {
    position: "center",
    textOk: "i18n:ok",
    textCancel: "i18n:cancel",
    minWidth: "200px",
    minHeight: "125px",
    showMask: true,
    // Boolean props 显式默认 true，避免 Vue 对未传 boolean 默认转 false
    movable: true,
    resizable: true,
    showCloser: true,
  });

  //---------------------------------------------------------
  // Global Bus（保持原有弹窗子树事件总线行为）
  //---------------------------------------------------------
  let bus = createAppBus(onUnmounted);
  provide(BUS_KEY, bus);
  watchAppResize(bus);

  const model: AppModelBinding = props.model || {
    event: "change",
    data: "value",
  };

  const _result = ref<any>(props.result);
  const _isdead = ref(false);
  let _closeStarted = false;
  const _close_callback = [] as Callback[];
  const _cus_com_conf = ref<Vars>({});

  //---------------------------------------------------------
  // 位置/大小几何状态与 keepName 持久化
  //---------------------------------------------------------
  const modalEl = ref<HTMLElement | null>(null);
  const iconMenuEl = ref<HTMLElement | null>(null);
  const _customBox = ref<ModalBox | null>(null);
  const modalKeep = makeModalKeep(props.keepName);

  const isMovable = computed(() => props.movable !== false);
  const isResizable = computed(() => props.resizable !== false);

  function getViewport(): ViewportSize {
    if (typeof window === "undefined") {
      return { width: 1024, height: 768 };
    }
    return {
      width: window.innerWidth || document.documentElement.clientWidth || 1024,
      height: window.innerHeight || document.documentElement.clientHeight || 768,
    };
  }

  function measureLimits(): SizeLimits {
    const minWFallback = toPxLimit(props.minWidth, DEFAULT_MIN_WIDTH);
    const minHFallback = toPxLimit(props.minHeight, DEFAULT_MIN_HEIGHT);
    let minWidth = minWFallback;
    let minHeight = minHFallback;
    let maxWidth = toPxLimit(props.maxWidth, Infinity);
    let maxHeight = toPxLimit(props.maxHeight, Infinity);

    const el = modalEl.value;
    if (el && typeof window !== "undefined" && typeof window.getComputedStyle === "function") {
      const cs = window.getComputedStyle(el);
      minWidth = toPxLimit(cs.minWidth, minWidth);
      minHeight = toPxLimit(cs.minHeight, minHeight);
      maxWidth = toPxLimit(cs.maxWidth, maxWidth);
      maxHeight = toPxLimit(cs.maxHeight, maxHeight);
    }

    const vp = getViewport();
    // 缩放的最大尺寸不超过当前视口（min 大于视口时以 min 为准）
    maxWidth = Math.max(minWidth, Math.min(maxWidth, vp.width));
    maxHeight = Math.max(minHeight, Math.min(maxHeight, vp.height));
    return { minWidth, minHeight, maxWidth, maxHeight };
  }

  // 打开时命中 keepName 记忆则同步恢复（首帧渲染即生效，不闪动）
  if (modalKeep && typeof window !== "undefined") {
    const saved = modalKeep.loadBox();
    if (saved) {
      _customBox.value = fitModalBoxToViewport(saved, getViewport(), measureLimits());
    }
  }

  //---------------------------------------------------------
  // 贴边状态：贴住视口边的角不显示圆角，贴边方向的 resize 句柄禁用
  //---------------------------------------------------------
  const _touchedEdges = ref<EdgeFlags>(
    _customBox.value
      ? getTouchedEdgesFromBox(_customBox.value, getViewport())
      : getInitialPositionEdges(props.position)
  );

  function refreshTouchedEdgesFromDom() {
    if (_customBox.value) {
      _touchedEdges.value = getTouchedEdgesFromBox(_customBox.value, getViewport());
      return;
    }
    const el = modalEl.value;
    if (!el || typeof el.getBoundingClientRect !== "function") {
      _touchedEdges.value = getInitialPositionEdges(props.position);
      return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      _touchedEdges.value = getInitialPositionEdges(props.position);
      return;
    }
    _touchedEdges.value = getTouchedEdgesFromBox(
      { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
      getViewport()
    );
  }

  watch(_customBox, (box) => {
    if (box) {
      _touchedEdges.value = getTouchedEdgesFromBox(box, getViewport());
    } else {
      nextTick(refreshTouchedEdgesFromDom);
    }
  });

  function isResizeDirDisabled(dir: ResizeDir): boolean {
    return !canResizeInDir(dir, _touchedEdges.value);
  }

  function measureCurrentBox(): ModalBox {
    const el = modalEl.value;
    const rect = el ? el.getBoundingClientRect() : { left: 0, top: 0, width: 0, height: 0 };
    return {
      left: rect.left,
      top: rect.top,
      width: rect.width > 0 ? rect.width : toPxLimit(props.width, 320),
      height: rect.height > 0 ? rect.height : toPxLimit(props.height, 240),
    };
  }

  //---------------------------------------------------------
  // Pointer Events 拖动/缩放（原生实现，不使用 useDragging）
  //---------------------------------------------------------
  type StopGesture = () => void;
  let _activeStop: StopGesture | undefined;
  let _activeChanged = false;

  // 吸边预览亮块（拖动过程中仅显示预览，松手时吸附到预览位置）
  const _snapPreviewBox = ref<ModalBox | null>(null);
  let _pendingSnapBox: ModalBox | null = null;

  const SnapPreviewStyle = computed(() => {
    const b = _snapPreviewBox.value;
    if (!b) return {};
    return {
      left: `${b.left}px`,
      top: `${b.top}px`,
      width: `${b.width}px`,
      height: `${b.height}px`,
    };
  });

  function updateSnapPreview(snappedBox: ModalBox | null) {
    _pendingSnapBox = snappedBox;
    _snapPreviewBox.value = snappedBox;
  }

  function clearSnapPreview() {
    _pendingSnapBox = null;
    _snapPreviewBox.value = null;
  }

  function applyPendingSnap() {
    if (_pendingSnapBox) {
      _customBox.value = _pendingSnapBox;
      _activeChanged = true;
    }
    clearSnapPreview();
  }

  function trackWindowPointer(
    onMove: (ev: PointerEvent | MouseEvent) => void,
    onEnd: () => void,
    pointerId?: number
  ) {
    _activeStop?.();
    _activeChanged = false;

    const handleMove = (e: Event) => {
      const pe = e as PointerEvent;
      if (pointerId !== undefined && pe.pointerId !== undefined && pe.pointerId !== pointerId) {
        return;
      }
      onMove(pe);
    };
    const cleanup = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleUp);
      if (_activeStop === cleanup) {
        _activeStop = undefined;
      }
    };
    const handleUp = (e: Event) => {
      const pe = e as PointerEvent;
      if (pointerId !== undefined && pe.pointerId !== undefined && pe.pointerId !== pointerId) {
        return;
      }
      cleanup();
      onEnd();
    };

    _activeStop = cleanup;
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleUp);
  }

  function persistGeometryIfChanged(changed: boolean) {
    if (changed && _customBox.value) {
      modalKeep?.saveBox(_customBox.value);
    }
  }

  const NO_DRAG_SELECTOR =
    ".as-icon, .ti-action-bar, button, a, input, select, textarea, .modal-icon-menu, .modal-resize-handle";

  function onModalPointerDown(ev: MouseEvent) {
    bringToFront();
    if (!isMovable.value || ev.button !== 0) {
      return;
    }
    const target = ev.target as HTMLElement | null;
    const boxEl = modalEl.value;
    if (!target || !boxEl) {
      return;
    }

    // 拖动把手仅在本弹窗顶层 TiBlock 的 header 非交互区（排除嵌套子组件 header）
    const headerEl = boxEl.querySelector(":scope > .ti-block > header") as HTMLElement | null;
    if (!headerEl || !headerEl.contains(target)) {
      return;
    }
    if (target.closest(NO_DRAG_SELECTOR)) {
      return;
    }

    ev.preventDefault();
    const startPointer = { x: ev.clientX, y: ev.clientY };
    const startBox = measureCurrentBox();
    const headerHeight = headerEl.getBoundingClientRect().height || 40;
    const pid = (ev as PointerEvent).pointerId;

    clearSnapPreview();
    trackWindowPointer(
      (pe) => {
        const dx = pe.clientX - startPointer.x;
        const dy = pe.clientY - startPointer.y;
        if (dx === 0 && dy === 0 && !_customBox.value) {
          return;
        }
        _activeChanged = true;
        const moved = moveModalBox(startBox, dx, dy, getViewport(), headerHeight);
        _customBox.value = moved;
        const snap = snapModalBox(moved, getViewport());
        updateSnapPreview(snap.hasSnap ? snap.box : null);
      },
      () => {
        applyPendingSnap();
        persistGeometryIfChanged(_activeChanged);
      },
      pid
    );
  }

  function onResizePointerDown(dir: ResizeDir, ev: MouseEvent) {
    bringToFront();
    if (!isResizable.value || isResizeDirDisabled(dir) || ev.button !== 0) {
      return;
    }
    ev.preventDefault();
    ev.stopPropagation();

    const startPointer = { x: ev.clientX, y: ev.clientY };
    const startBox = measureCurrentBox();
    const limits = measureLimits();
    const pid = (ev as PointerEvent).pointerId;

    clearSnapPreview();
    trackWindowPointer(
      (pe) => {
        const dx = pe.clientX - startPointer.x;
        const dy = pe.clientY - startPointer.y;
        if (dx === 0 && dy === 0 && !_customBox.value) {
          return;
        }
        _activeChanged = true;
        const resized = resizeModalBox(startBox, dir, dx, dy, limits);
        _customBox.value = resized;
        const snap = snapModalBox(resized, getViewport(), { resizeDir: dir });
        updateSnapPreview(snap.hasSnap ? snap.box : null);
      },
      () => {
        applyPendingSnap();
        persistGeometryIfChanged(_activeChanged);
      },
      pid
    );
  }

  function bringToFront() {
    const wrapper = modalEl.value?.closest(".app-modal-wrapper") as HTMLElement | null;
    if (!wrapper || typeof document === "undefined") {
      return;
    }
    const all = Array.from(document.querySelectorAll(".app-modal-wrapper"));
    if (all.length < 2 || typeof window === "undefined") {
      return;
    }
    let maxZ = 0;
    let myZ = 0;
    for (const el of all) {
      const z = parseInt(window.getComputedStyle(el).zIndex || "", 10);
      if (Number.isFinite(z)) {
        maxZ = Math.max(maxZ, z);
        if (el === wrapper) myZ = z;
      }
    }
    if (myZ <= maxZ) {
      wrapper.style.zIndex = String(maxZ + 1);
    }
  }

  function onWindowResize() {
    if (_customBox.value) {
      _customBox.value = fitModalBoxToViewport(_customBox.value, getViewport(), measureLimits());
    }
    nextTick(refreshTouchedEdgesFromDom);
  }

  //---------------------------------------------------------
  // 左上角图标 hover/click 菜单：重置位置和大小
  //---------------------------------------------------------
  const _iconMenuShow = ref(false);
  const _iconMenuPos = ref({ left: 8, top: 36 });
  let _iconMenuTimer: ReturnType<typeof setTimeout> | undefined;

  const resetMenuText = computed(() => I18n.text("i18n:reset-position-and-size"));

  function getModalIconEl(): HTMLElement | null {
    return (modalEl.value?.querySelector(":scope > .ti-block > header .as-icon") as HTMLElement | null) || null;
  }

  function cancelIconMenuHide() {
    if (_iconMenuTimer !== undefined) {
      clearTimeout(_iconMenuTimer);
      _iconMenuTimer = undefined;
    }
  }

  function closeIconMenu() {
    cancelIconMenuHide();
    _iconMenuShow.value = false;
  }

  function scheduleIconMenuHide(delayMs = 250) {
    cancelIconMenuHide();
    _iconMenuTimer = setTimeout(() => {
      _iconMenuTimer = undefined;
      _iconMenuShow.value = false;
    }, delayMs);
  }

  function openIconMenu() {
    const iconEl = getModalIconEl();
    const boxEl = modalEl.value;
    if (!iconEl || !boxEl) return;
    const ir = iconEl.getBoundingClientRect();
    const mr = boxEl.getBoundingClientRect();
    _iconMenuPos.value =
      mr.width > 0 || ir.left || ir.top
        ? { left: Math.round(ir.left - mr.left), top: Math.round(ir.bottom - mr.top + 4) }
        : { left: 8, top: 36 };
    cancelIconMenuHide();
    _iconMenuShow.value = true;
  }

  function resetModalGeometry() {
    modalKeep?.remove();
    _customBox.value = null;
    closeIconMenu();
  }

  function onRootMouseOver(ev: MouseEvent) {
    const iconEl = getModalIconEl();
    const target = ev.target as Node | null;
    if (iconEl && target && iconEl.contains(target)) {
      openIconMenu();
    }
  }

  function onRootMouseOut(ev: MouseEvent) {
    const iconEl = getModalIconEl();
    const target = ev.target as Node | null;
    const to = ev.relatedTarget as Node | null;
    if (!iconEl || !target || !iconEl.contains(target)) {
      return;
    }
    const intoMenu = !!(to && iconMenuEl.value && iconMenuEl.value.contains(to));
    if (!iconEl.contains(to) && !intoMenu) {
      scheduleIconMenuHide();
    }
  }

  function onIconMenuMouseEnter() {
    cancelIconMenuHide();
  }

  function onIconMenuMouseLeave(ev: MouseEvent) {
    const iconEl = getModalIconEl();
    const to = ev.relatedTarget as Node | null;
    if (!iconEl || !to || !iconEl.contains(to)) {
      scheduleIconMenuHide();
    }
  }

  function onWindowClickForMenu(ev: MouseEvent) {
    if (!_iconMenuShow.value) return;
    const target = ev.target as Node | null;
    if (!target) return;
    const iconEl = getModalIconEl();
    if ((iconMenuEl.value && iconMenuEl.value.contains(target)) || (iconEl && iconEl.contains(target))) {
      return;
    }
    closeIconMenu();
  }

  //---------------------------------------------------------
  // 原有 props 绑定 / 模型事件 / Action 处理
  //---------------------------------------------------------
  const BodyComConf = computed(() => {
    let comConf = _.cloneDeep(props.comConf ?? {});
    _.assign(comConf, _cus_com_conf.value);
    if (model.data) {
      _.assign(comConf, makeAppModelDataProps(model.data, () => _result.value));
    }
    return comConf;
  });

  const ModalApi = computed((): AppModelApi => {
    return {
      result: _result,
      getComConf: () => BodyComConf.value,
      assignComConf: (conf: Vars) => {
        _.assign(_cus_com_conf.value, conf);
      },
      mergeComConf: (conf: Vars) => {
        _.merge(_cus_com_conf.value, conf);
      },
      onClose: (callback: Callback) => {
        if (_close_callback.indexOf(callback) < 0) {
          _close_callback.push(callback);
        }
      },
      close: _do_close_modal,
    };
  });

  const TransName = computed(() => {
    let pos = props.position || "center";
    return positionToTransName(pos);
  });

  const TopClass = computed(() =>
    CssUtils.mergeClassName(
      {
        "show-mask": props.showMask,
        "hide-mask": !props.showMask,
      },
      `origin-${props.position}`
    )
  );

  const BlockConfig = computed(() => {
    let conf: BlockProps = _.pick(
      props,
      "icon",
      "title",
      "blockClass",
      "headStyle",
      "mainStyle",
      "comType"
    );
    // 保证顶层 header 始终渲染（无图标无标题的弹窗也有拖动把手与关闭按钮容器）
    conf.headClass = [props.headClass, "ti-modal-head"].filter(Boolean).join(" ");
    conf.overflowMode = "fit";
    conf.className = ["fit-parent"];
    if (props.type) {
      conf.className.push(`is-${props.type}`);
    }
    conf.actions =
      props.showCloser !== false
        ? [
            {
              icon: "zmdi-close",
              className: { "hover-rotate": true, "bg-transparent": true },
              action: () => _do_close_modal(false),
            },
          ]
        : [];
    return conf;
  });

  const Listeners = computed(() => {
    let modListeners = makeAppModelEventListeners({
      COM_TYPE: "TiAppModal",
      bindingEvent: model?.event,
      convertResult: async (result: any) => {
        let re = result;
        if (props.convertor) {
          re = props.convertor(result);
        }
        if (props.asyncConvertor) {
          re = await props.asyncConvertor(result);
        }
        return re;
      },
      setResult: async (result: any) => {
        _result.value = result;
      },
      assignResult: async (meta: any) => {
        _.assign(_result.value, meta);
      },
    });

    if (props.handleBlocks) {
      _.assign(modListeners, props.handleBlocks);
    }
    return modListeners;
  });

  function onBlockEvent(event: BlockEvent) {
    let { eventName, data } = event;
    let handler = Listeners.value[eventName];
    if (handler) {
      handler(ModalApi.value, data);
    }
  }

  const BlockEmitAdaptors = computed(() => {
    let re = {} as Record<string, EmitAdaptor>;
    let eventNames = getAppModelListenEvents(model.event);
    for (let event of eventNames) {
      re[event] = event;
    }
    if (props.handleBlocks) {
      _.forEach(props.handleBlocks, (__, k) => {
        re[k] = k;
      });
    }
    return re;
  });

  const ModalRightActions = computed(() => {
    let list = [] as ActionBarItem[];
    let className: string | undefined = undefined;
    if (props.type) {
      className = `is-${props.type}-r`;
    }
    if (props.textOk) {
      list.push({
        icon: props.iconOk,
        text: props.textOk,
        className,
        action: "ok",
      });
    }
    if (props.textCancel) {
      list.push({
        icon: props.iconCancel,
        text: props.textCancel,
        className,
        action: "cancel",
      });
    }
    return list;
  });

  const hasModalLeftActions = computed(() => !_.isEmpty(props.actions));
  const hasModalRightActions = computed(() => !_.isEmpty(ModalRightActions.value));

  const ModalClass = computed(() =>
    CssUtils.mergeClassName(props.className, `is-${props.type}`, {
      "show-footer": hasModalRightActions.value,
      "is-movable": isMovable.value,
      "is-resizable": isResizable.value,
    })
  );

  const ModalStyle = computed(() => {
    const base = CssUtils.toStyle(
      _.pick(
        props,
        "width",
        "height",
        "maxWidth",
        "maxHeight",
        "minWidth",
        "minHeight",
        "left",
        "right",
        "top",
        "bottom",
        "overflow"
      )
    );
    const ra = "var(--ti-measure-r-b)";
    const e = _touchedEdges.value;
    const zero = "0px";
    const cornerVars = {
      "--ti-modal-r-tl": e.left || e.top ? zero : ra,
      "--ti-modal-r-tr": e.right || e.top ? zero : ra,
      "--ti-modal-r-br": e.right || e.bottom ? zero : ra,
      "--ti-modal-r-bl": e.left || e.bottom ? zero : ra,
    };
    if (!_customBox.value) {
      return _.assign({}, base, cornerVars);
    }
    const b = _customBox.value;
    return _.assign({}, base, cornerVars, {
      position: "fixed",
      left: `${b.left}px`,
      top: `${b.top}px`,
      width: `${b.width}px`,
      height: `${b.height}px`,
      right: "auto",
      bottom: "auto",
    });
  });

  function runCloseCallbacks() {
    for (const cb of _close_callback.splice(0)) {
      try {
        cb();
      } catch (e) {
        console.warn("[TiAppModal] onClose callback failed:", e);
      }
    }
  }

  function _do_close_modal(withResult?: boolean) {
    if (_closeStarted || _isdead.value) {
      return;
    }
    _closeStarted = true;
    closeIconMenu();

    const finishClose = (passResult: boolean) => {
      runCloseCallbacks();
      _.delay(() => {
        _isdead.value = true;
        props.returnValue(passResult ? _result.value : undefined);
        _.delay(() => {
          props.releaseDom();
        }, 500);
      }, 0);
    };

    if (withResult && props.beforeClose) {
      props
        .beforeClose(ModalApi.value)
        .then((canClose) => {
          if (!canClose) {
            _closeStarted = false;
            return;
          }
          finishClose(true);
        })
        .catch((err) => {
          _closeStarted = false;
          console.warn("[TiAppModal] beforeClose rejected:", err);
        });
    } else {
      finishClose(!!withResult);
    }
  }

  function onActionFire(event: ActionBarEvent) {
    let { name, payload } = event;
    let actions: Record<string, AppModelActionHandler> = _.assign(
      {
        ok: async (api: AppModelApi) => {
          if (props.ok) {
            let continue_to_close = await props.ok(api.result.value);
            if (!continue_to_close) {
              return;
            }
          }
          _do_close_modal(true);
        },
        cancel: async (api: AppModelApi) => {
          if (props.cancel) {
            let continue_to_close = await props.cancel(api.result.value);
            if (!continue_to_close) {
              return;
            }
          }
          _do_close_modal(false);
        },
      },
      props.handleActions
    );

    let handler = actions[name];
    if (_.isFunction(handler)) {
      handler(ModalApi.value, payload);
    } else {
      Alert(`Fail to handle action [${name}]`, { type: "warn" });
    }
  }

  function onClickMask() {
    closeIconMenu();
    if (props.clickMaskToClose) {
      _do_close_modal(false);
    }
  }

  function onModalClick(ev: MouseEvent) {
    ev.stopPropagation();
    const iconEl = getModalIconEl();
    const target = ev.target as Node | null;
    if (iconEl && target && iconEl.contains(target)) {
      if (_iconMenuShow.value) {
        closeIconMenu();
      } else {
        openIconMenu();
      }
    } else if (_iconMenuShow.value && (!iconMenuEl.value || !iconMenuEl.value.contains(target!))) {
      closeIconMenu();
    }
  }

  function onKeyDown(ev: KeyboardEvent) {
    if (props.escToClose && ev.key === "Escape") {
      _do_close_modal(false);
    }
  }

  function onAfterAppear() {
    refreshTouchedEdgesFromDom();
    if (props.appear) {
      props.appear(ModalApi.value);
    }
  }

  function onAfterLeave() {
    if (props.leave) {
      props.leave();
    }
  }

  onMounted(() => {
    nextTick(refreshTouchedEdgesFromDom);
    window.addEventListener("resize", onWindowResize);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onWindowClickForMenu, true);
  });

  onUnmounted(() => {
    _activeStop?.();
    clearSnapPreview();
    cancelIconMenuHide();
    window.removeEventListener("resize", onWindowResize);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("mousedown", onWindowClickForMenu, true);
  });
</script>
<template>
  <Transition
    :name="TransName"
    @after-leave="onAfterLeave"
    @after-appear="onAfterAppear"
    appear>
    <div
      class="app-modal-mask trans-mask ti-trans"
      :class="TopClass"
      :modal-at="props.position"
      @click.left="onClickMask"
      v-if="!_isdead">
      <div
        v-if="_snapPreviewBox"
        class="modal-snap-preview"
        :style="SnapPreviewStyle"></div>
      <div
        ref="modalEl"
        class="ti-app-modal trans-box"
        :class="ModalClass"
        :style="ModalStyle"
        :pos-at="props.position"
        @pointerdown="onModalPointerDown"
        @mouseover="onRootMouseOver"
        @mouseout="onRootMouseOut"
        @click="onModalClick">
        <TiBlock
          v-bind="BlockConfig"
          :com-conf="BodyComConf"
          :events="BlockEmitAdaptors"
          @happen="onBlockEvent" />
        <footer v-if="hasModalLeftActions || hasModalRightActions">
          <div class="at-left" v-if="hasModalLeftActions && props.actions">
            <TiActionBar
              v-bind="props.actionBar"
              :items="props.actions"
              top-item-aspect-mode="button"
              @fire="onActionFire" />
          </div>
          <div class="at-right" v-if="hasModalRightActions">
            <TiActionBar
              :items="ModalRightActions"
              top-item-aspect-mode="button"
              top-item-min-width="6em"
              item-size="m"
              @fire="onActionFire" />
          </div>
        </footer>
        <!------------ 8 向 resize 句柄 ------------>
        <template v-if="isResizable">
          <div
            v-for="dir in MODAL_RESIZE_DIRS"
            :key="dir"
            class="modal-resize-handle"
            :class="['dir-' + dir, { 'is-disabled': isResizeDirDisabled(dir) }]"
            :data-dir="dir"
            @pointerdown.stop="onResizePointerDown(dir, $event)"></div>
        </template>
        <!------------ 图标 hover 菜单 ------------>
        <div
          v-if="_iconMenuShow"
          ref="iconMenuEl"
          class="modal-icon-menu"
          :style="{ left: _iconMenuPos.left + 'px', top: _iconMenuPos.top + 'px' }"
          @mouseenter="onIconMenuMouseEnter"
          @mouseleave="onIconMenuMouseLeave"
          @click.stop>
          <div class="modal-icon-menu-item" @click="resetModalGeometry">{{ resetMenuText }}</div>
        </div>
      </div>
      <!--------<.ti-app-modal>--------->
    </div>
  </Transition>
</template>
<style lang="scss">
  @use "./app-modal.scss";
  @use "./app-modal-mask.scss";
  @use "./app-modal-radius.scss";
</style>
