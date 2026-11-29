declare const __DESK_V__: string;

export const v = (url: string) => `${url}${url.includes('?') ? '&' : '?'}v=${__DESK_V__}`;
