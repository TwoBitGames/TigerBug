import {createContext, useCallback, useContext, useEffect, useMemo, useRef, useState} from 'react';
import type {ReactNode} from 'react';
import type {User} from '../types';
import {authApi} from '../services/api';
import {setAuthToken, removeAuthToken, RequestError} from '../lib/request';

export interface PendingVerification {
    email: string;
    emailSent?: boolean;
}

interface AuthContextType {
    user: User | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    needsOnboarding: boolean;
    sessionId: number;
    isLoginOpen: boolean;
    setLoginOpen: (open: boolean) => void;
    login: (identifier: string, password: string) => Promise<PendingVerification | null>;
    register: (username: string, email: string, password: string) => Promise<PendingVerification | null>;
    setupFirstAdmin: (email: string, password: string) => Promise<void>;
    updateProfile: (username: string) => Promise<void>;
    uploadProfilePicture: (file: File) => Promise<void>;
    deleteProfilePicture: () => Promise<void>;
    startSession: (token: string, user: User) => void;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export const AuthProvider = ({children}: {children: ReactNode}) => {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [needsOnboarding, setNeedsOnboarding] = useState(false);
    const [sessionId, setSessionId] = useState(0);
    const [isLoginOpen, setLoginOpen] = useState(false);
    const hasCheckedAuth = useRef(false);

    const startSession = useCallback((token: string, newUser: User) => {
        setAuthToken(token);
        setUser(newUser);
        setSessionId((id) => id + 1);
    }, []);

    const logout = useCallback(() => {
        removeAuthToken();
        setUser(null);
        setSessionId((id) => id + 1);
    }, []);

    useEffect(() => {
        if (hasCheckedAuth.current) return;
        hasCheckedAuth.current = true;

        const restoreSession = async () => {
            if (!localStorage.getItem('auth_token')) return;
            try {
                setUser(await authApi.getProfile());
            } catch (error) {
                if (error instanceof RequestError && (error.status === 401 || error.status === 403)) {
                    logout();
                }
            }
        };

        const checkOnboarding = async () => {
            try {
                setNeedsOnboarding((await authApi.checkOnboardingStatus()).needsOnboarding);
            } catch (error) {
                console.error('Failed to check onboarding status:', error);
            }
        };

        Promise.all([restoreSession(), checkOnboarding()]).finally(() => setIsLoading(false));
    }, [logout]);

    const login = useCallback(async (identifier: string, password: string) => {
        try {
            const response = await authApi.login({identifier, password});
            startSession(response.token, response.user);
            return null;
        } catch (error) {
            if (error instanceof RequestError && error.response?.requiresVerification) {
                return {email: error.response.user.email};
            }
            throw error;
        }
    }, [startSession]);

    const register = useCallback(async (username: string, email: string, password: string) => {
        const response = await authApi.register({username, email, password});
        if (response.requiresVerification) {
            return {email: response.user.email, emailSent: response.emailSent};
        }
        startSession(response.token, response.user);
        return null;
    }, [startSession]);

    const setupFirstAdmin = useCallback(async (email: string, password: string) => {
        const response = await authApi.setupFirstAdmin({username: 'admin', email, password});
        setNeedsOnboarding(false);
        startSession(response.token, response.user);
    }, [startSession]);

    const updateProfile = useCallback(async (username: string) => setUser(await authApi.updateProfile({username})), []);
    const uploadProfilePicture = useCallback(async (file: File) => setUser(await authApi.uploadProfilePicture(file)), []);
    const deleteProfilePicture = useCallback(async () => setUser(await authApi.deleteProfilePicture()), []);

    const value = useMemo<AuthContextType>(() => ({
        user,
        isLoading,
        isAuthenticated: !!user,
        needsOnboarding,
        sessionId,
        isLoginOpen,
        setLoginOpen,
        login,
        register,
        setupFirstAdmin,
        updateProfile,
        uploadProfilePicture,
        deleteProfilePicture,
        startSession,
        logout,
    }), [user, isLoading, needsOnboarding, sessionId, isLoginOpen, login, register, setupFirstAdmin, updateProfile,
        uploadProfilePicture, deleteProfilePicture, startSession, logout]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
