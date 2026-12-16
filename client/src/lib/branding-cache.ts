import type {BrandingConfig} from '../types';

const CONFIG_KEY = 'branding-config';
const BANNER_KEY = 'banner-size';

interface BannerSize {
    url: string;
    width: number;
    height: number;
}

const read = <T, >(key: string): T | null => {
    try {
        return JSON.parse(localStorage.getItem(key) || 'null');
    } catch {
        return null;
    }
};

const write = (key: string, value: unknown) => {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        localStorage.removeItem(key);
    }
};

export const readBranding = (): BrandingConfig | null => {
    const config = read<BrandingConfig>(CONFIG_KEY);
    return typeof config?.app_name === 'string' ? config : null;
};

export const rememberBranding = (config: BrandingConfig) => write(CONFIG_KEY, config);

export const readBannerSize = (url: string): Pick<BannerSize, 'width' | 'height'> | undefined => {
    const size = read<BannerSize>(BANNER_KEY);
    return size?.url === url && size.width > 0 && size.height > 0 ? {width: size.width, height: size.height} : undefined;
};

export const rememberBannerSize = (url: string, {naturalWidth, naturalHeight}: HTMLImageElement) =>
    write(BANNER_KEY, {url, width: naturalWidth, height: naturalHeight});
