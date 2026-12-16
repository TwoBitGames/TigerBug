import {createContext, useCallback, useContext, useEffect, useMemo, useRef, useState} from 'react';
import type {ReactNode} from 'react';
import {authApi, projectsApi} from '../services/api';
import {useAuth} from './AuthContext';
import type {Project} from '../types';

interface ProjectsContextType {
    projects: Project[];
    memberProjectIds: number[];
    isLoading: boolean;
    hasError: boolean;
    refreshProjects: () => Promise<void>;
}

const ProjectsContext = createContext<ProjectsContextType | undefined>(undefined);

export const useProjects = () => {
    const context = useContext(ProjectsContext);
    if (!context) throw new Error('useProjects must be used within a ProjectsProvider');
    return context;
};

export const ProjectsProvider = ({children}: {children: ReactNode}) => {
    const {sessionId} = useAuth();
    const [projects, setProjects] = useState<Project[]>([]);
    const [memberProjectIds, setMemberProjectIds] = useState<number[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [hasError, setHasError] = useState(false);
    const latestRequest = useRef(0);

    const refreshProjects = useCallback(async () => {
        const request = ++latestRequest.current;
        const signedIn = Boolean(localStorage.getItem('auth_token'));

        const [projectsResult, membershipsResult] = await Promise.allSettled([
            projectsApi.getAll(),
            signedIn ? authApi.getUserProjectMemberships() : Promise.resolve({projectIds: []}),
        ]);
        if (request !== latestRequest.current) return;

        setHasError(projectsResult.status === 'rejected');
        if (projectsResult.status === 'fulfilled') setProjects(projectsResult.value);
        setMemberProjectIds(membershipsResult.status === 'fulfilled' ? membershipsResult.value.projectIds : []);
        setIsLoading(false);
    }, []);

    useEffect(() => {
        refreshProjects();
    }, [refreshProjects, sessionId]);

    const value = useMemo(
        () => ({projects, memberProjectIds, isLoading, hasError, refreshProjects}),
        [projects, memberProjectIds, isLoading, hasError, refreshProjects]
    );

    return <ProjectsContext.Provider value={value}>{children}</ProjectsContext.Provider>;
};
