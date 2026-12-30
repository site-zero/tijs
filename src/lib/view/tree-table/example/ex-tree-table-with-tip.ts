import { ComPropExample } from '../../../../_type';
import {TreeTableProps } from '../ti-tree-table-types';
import { getListData } from './mock_data';


export default {
  name: 'with_tip',
  text: 'i18n:ti-tree-table-example-with-tip',
  comConf: {
    columns: [{ name: 'id', width: 80 }, { name: 'pid', width: 80 }, { name: 'text' }],
    isNodeOpen: 5,
    className: 'tip-block fit-parent',
    size: 'm',
    currentId: null,
    checkedIds: {},
    data: getListData({icon:false, tip:true}),
  } as TreeTableProps,
} as ComPropExample;
