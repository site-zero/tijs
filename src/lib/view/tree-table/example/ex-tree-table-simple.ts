import { ComPropExample } from '../../../../_type';
import { TreeTableProps } from '../ti-tree-table-types';
import { getListData } from './mock_data';


export default {
  name: 'simple',
  text: 'i18n:simple',
  comConf: {
    columns: [{ name: 'id', width: 80 }, { name: 'pid', width: 80 }, { name: 'text' }],
    isNodeOpen: 5,
    className: 'border-solid fit-parent',
    size: 'b',
    currentId: 3,
    checkedIds: {
      '3': true,
    },
    data: getListData({ icon: false, tip: false }),
  } as TreeTableProps,
} as ComPropExample;
