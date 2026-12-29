import { ComPropExample } from '../../../../_type';
import { InputDatetimeProps } from '../../datetime/ti-input-datetime-types';

export default {
  name: 'quickinput',
  text: 'i18n:ti-input-datetime-example-quickinput',
  comConf: {
    value: '2024-05-01 00:00:00',
    format: 'yyyy-MM-dd HH:mm:ss',
    quickInputMode: 'dmy',
  } as InputDatetimeProps,
} as ComPropExample;
