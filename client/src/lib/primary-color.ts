export const DEFAULT_PRIMARY_COLOR = '#ff6f2b';

const STORAGE_KEY = 'primary-color';
const COLOR_VARIABLES = ['--primary', '--ring', '--sidebar-primary', '--sidebar-ring'];
const FOREGROUND_VARIABLES = ['--primary-foreground', '--sidebar-primary-foreground'];

export const isHexColor = (value: string): boolean => /^#[0-9a-f]{6}$/i.test(value);

export const getReadableForeground = (hex: string): string => {
    const [r, g, b] = [1, 3, 5].map((start) => {
        const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return (luminance + 0.05) / 0.05 >= 1.05 / (luminance + 0.05) ? '#0a0a0a' : '#ffffff';
};

export const previewPrimaryColor = (hex: string | null | undefined): void => {
    const style = document.documentElement.style;

    if (!hex || !isHexColor(hex)) {
        [...COLOR_VARIABLES, ...FOREGROUND_VARIABLES].forEach((name) => style.removeProperty(name));
        return;
    }

    const foreground = getReadableForeground(hex);
    COLOR_VARIABLES.forEach((name) => style.setProperty(name, hex));
    FOREGROUND_VARIABLES.forEach((name) => style.setProperty(name, foreground));
};

export const applyPrimaryColor = (hex: string | null | undefined): void => {
    previewPrimaryColor(hex);
    if (hex && isHexColor(hex)) localStorage.setItem(STORAGE_KEY, hex);
    else localStorage.removeItem(STORAGE_KEY);
};

export const restorePrimaryColor = (): void => previewPrimaryColor(localStorage.getItem(STORAGE_KEY));
