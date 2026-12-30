import { ComPropExample } from '../../../../_type';
import { ListProps } from '../ti-list-types';
import { getListData } from './mock_data';


export default {
  name: 'simple',
  text: 'i18n:simple',
  comConf: {
    className: 'border-solid fit-parent',
    size: 'b',
    currentId: 3,
    checkedIds: [3],
    data: getListData({ icon: false, tip: false }),
  } as ListProps,
} as ComPropExample;
