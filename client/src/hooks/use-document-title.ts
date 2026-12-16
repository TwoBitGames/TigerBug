import {useEffect} from 'react';
import {useBranding} from '../contexts/BrandingContext';

export const useDocumentTitle = (title?: string) => {
    const {brandingConfig} = useBranding();
    const appName = brandingConfig?.app_name || 'TigerBug';

    useEffect(() => {
        document.title = title ? `${title} · ${appName}` : appName;
    }, [title, appName]);
};
