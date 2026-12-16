import {createContext, useContext, useState} from 'react';
import type {ReactNode} from 'react';

type ViewMode = 'list' | 'kanban';

interface ViewModeContextType {
    viewMode: ViewMode;
    setViewMode: (mode: ViewMode) => void;
}

const STORAGE_KEY = 'issue-view-mode';

const ViewModeContext = createContext<ViewModeContextType | undefined>(undefined);

export const useViewMode = () => {
    const context = useContext(ViewModeContext);
    if (!context) {
        throw new Error('useViewMode must be used within a ViewModeProvider');
    }
    return context;
};

export const ViewModeProvider = ({children}: {children: ReactNode}) => {
    const [viewMode, setViewModeState] = useState<ViewMode>(
        () => localStorage.getItem(STORAGE_KEY) === 'kanban' ? 'kanban' : 'list'
    );

    const setViewMode = (mode: ViewMode) => {
        localStorage.setItem(STORAGE_KEY, mode);
        setViewModeState(mode);
    };

    return (
        <ViewModeContext.Provider value={{viewMode, setViewMode}}>
            {children}
        </ViewModeContext.Provider>
    );
};
