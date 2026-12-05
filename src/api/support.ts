import { api } from './client';
import { createSupportApi } from './create-support-api';

export const supportApi = createSupportApi(api);
