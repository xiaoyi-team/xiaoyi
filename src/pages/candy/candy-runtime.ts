import { getApiBaseUrl } from '../../api/client';
import { createCandyApi, type CandyApiOptions } from './candy-api';

// Host login module must call configureCandyApi before rendering ArchivePage.
// No token is guessed, persisted or bundled by this module.
let options: CandyApiOptions = {
  baseUrl: getApiBaseUrl(),
  getToken: () => null,
  updateOwnPath: '/candy/goods/updateown',
};
export function configureCandyApi(value: Partial<CandyApiOptions>) { options = { ...options, ...value }; }
export const candyApi = createCandyApi({
  get baseUrl() { return options.baseUrl; },
  getToken: () => options.getToken(),
  get updateOwnPath() { return options.updateOwnPath; },
});
