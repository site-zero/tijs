import { SideBarItem } from "@site0/tijs";
import { createLightChance } from "../../../_mock/light-chance";

const chance = createLightChance();

// 生成用户的函数
export function genItem(childCount = 0, depth = 0): SideBarItem {
  let id = chance.guid();

  let re: SideBarItem = {
    id,
    path: chance.string(),
    title: chance.word(),
  };
  if (childCount > 0) {
    re.items = [];
    for (let i = 0; i < childCount; i++) {
      re.items.push(genItem(0, depth + 1));
    }
  }

  return re;
}

export function genItems(N = 0): SideBarItem[] {
  let list = [] as SideBarItem[];
  for (let i = 0; i < N; i++) {
    list.push(genItem(3));
  }
  return list;
}
