import _ from "lodash";
import { computed, ref } from "vue";
import { toAspectBoxPad, toAspectFontSize, toLogicColor, Vars } from "../../_type";
import { CssUtils } from "../../core";
import { useFieldCom } from "../_features";
import { ToastBoxProps, ToastProps } from "./ti-toast-types";

/** 与 transition.scss 中 .ti-trans.speed-* 的过渡时长保持一致（ms），外加少量收尾余量 */
const EXIT_DURATION_MS: Record<NonNullable<ToastProps["tranSpeed"]>, number> = {
  fast: 330,
  normal: 530,
  slow: 830,
};

export function useToastApi(props: ToastBoxProps) {
  const _fcom = useFieldCom(props);
  const _isdead = ref(false);
  const _pined = ref(false);

  let _closeTimer: ReturnType<typeof setTimeout> | undefined;
  let _released = false;

  function clearCloseTimer() {
    if (_closeTimer !== undefined) {
      clearTimeout(_closeTimer);
      _closeTimer = undefined;
    }
  }

  //-----------------------------------------------------
  // 计算属性
  //-----------------------------------------------------
  const isDead = computed(() => _isdead.value);

  const TopClass = computed(() => {
    return `speed-${props.tranSpeed || "normal"}`;
  });

  const TransBoxClass = computed(() =>
    CssUtils.mergeClassName(
      props.className,
      `origin-${props.position}`,
      `is-${props.type}`,
      {
        "is-dead": _isdead.value,
        "is-pined": _pined.value,
      }
    )
  );

  const TransBoxStyle = computed(() => {
    const logicType = props.type;
    const cl = toLogicColor(logicType);
    const bg = toLogicColor(logicType, "r");
    const bb = toLogicColor(logicType, "b");
    const css: Vars = props.reverseColor
      ? { "--color": bg, "--bg": cl, "--border": bb }
      : { "--color": cl, "--bg": bg, "--border": bb };
    if (props.boxFontSize) {
      css["--fontsz"] = toAspectFontSize(props.boxFontSize);
    }
    if (props.boxPadding) {
      css["--padding"] = toAspectBoxPad(props.boxPadding);
    }
    _.assign(css, props.style);
    return css;
  });

  const ToastCom = computed(() => {
    return _fcom.autoGetCom(
      {},
      {
        content: props.content,
        contentType: props.contentType,
      },
      props.content
    );
  });

  //-----------------------------------------------------
  // 操作函数
  //-----------------------------------------------------
  function markReady() {
    _isdead.value = false;
  }

  function setPined(pined: boolean) {
    _pined.value = pined;
    clearCloseTimer();
    if (!pined) {
      deferCloseToast();
    }
  }

  function togglePined() {
    setPined(!_pined.value);
  }

  function closeToast(force = false) {
    if (_pined.value && !force) {
      return;
    }
    if (_isdead.value || _released) {
      return;
    }
    clearCloseTimer();
    _isdead.value = true;
    const exitMs = EXIT_DURATION_MS[props.tranSpeed ?? "normal"] ?? 530;
    // 等退场过渡播放完毕再移除 DOM 并释放实例（releaseDom 内部也有幂等保护）
    setTimeout(() => {
      if (_released) return;
      _released = true;
      props.releaseDom();
    }, exitMs);
  }

  function deferCloseToast() {
    if (_isdead.value || _released) {
      return;
    }
    clearCloseTimer();
    if (props.duration && props.duration > 0) {
      _closeTimer = setTimeout(() => {
        _closeTimer = undefined;
        closeToast();
      }, props.duration * 1000);
    }
  }

  return {
    isDead,
    TopClass,
    TransBoxClass,
    TransBoxStyle,
    ToastCom,
    markReady,
    setPined,
    togglePined,
    closeToast,
    deferCloseToast,
  };
}
