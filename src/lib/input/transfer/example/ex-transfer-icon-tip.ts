import { ComPropExample } from '../../../../_type';
import { TransferProps } from '../ti-transfer-types';

export default {
  name: 'icon_tip',
  text: 'i18n:ti-transfer-example-icon-tip',
  comConf: {
    value: ['cow'],
    options: [
      { value: 'hippo', text: 'Hippo', icon: 'fas-hippo', tip: 'River horse' },
      { value: 'cow', text: 'Cow', icon: 'fas-cow', tip: 'Domestic animal' },
      { value: 'spider', text: 'Spider', icon: 'fas-spider', tip: 'Eight legs' },
    ],
  } as TransferProps,
} as ComPropExample;
