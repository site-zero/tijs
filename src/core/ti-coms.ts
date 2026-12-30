export {
  installTiComponents,
  updateInstalledComponentsLangs,
  installTiCoreI18n,
  tiPutComponents,
  tiGetComponent,
  tiCheckComponent,
  tiAllComponents,
  tiFindComponents,
  tiGetDefaultComPropValue,
  tiSetDefaultComPropValue,
} from "./registry-store";

import { installDefaultTiComs } from "./preload-default-coms";

// 老入口保持导入即预填全部 76 个默认组件的历史行为；按需入口 ./runtime 只依赖 ./registry-store，不经过本模块。
installDefaultTiComs();
