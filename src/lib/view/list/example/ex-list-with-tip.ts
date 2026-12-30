import { ComPropExample } from '../../../../_type';
import { ListProps } from '../ti-list-types';
import { getListData } from './mock_data';


export default {
  name: 'with_tip',
  text: 'i18n:ti-list-example-with-tip',
  comConf: {
    className: 'tip-block fit-parent',
    size: 'm',
    currentId: null,
    checkedIds: {},
    data: getListData({icon:false, tip:true}),
  } as ListProps,
} as ComPropExample;
