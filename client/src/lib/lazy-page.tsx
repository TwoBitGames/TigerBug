import {lazy, useState} from 'react';
import type {ComponentType} from 'react';

export const lazyPage = (load: () => Promise<ComponentType>) => {
    let loaded: ComponentType | null = null;
    let pending: Promise<ComponentType> | null = null;

    const preload = () => {
        pending ??= load().then(
            (component) => {
                loaded = component;
                return component;
            },
            (error) => {
                pending = null;
                throw error;
            }
        );
        return pending;
    };

    const Deferred = lazy(() => preload().then((component) => ({default: component})));

    const Page = () => {
        const [Component] = useState<ComponentType>(() => loaded ?? Deferred);
        return <Component/>;
    };

    return Object.assign(Page, {preload});
};
