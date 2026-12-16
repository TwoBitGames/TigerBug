import {useCallback, useRef} from 'react';
import {useAuth} from '../contexts/AuthContext';
import {useDialog} from '../contexts/DialogContext';
import {postsApi} from '../services/api';
import type {Post} from '../types';

export const toggleVoteOn = <T extends Post>(post: T): T => ({
    ...post,
    user_voted: !post.user_voted,
    vote_count: Math.max(0, (post.vote_count || 0) + (post.user_voted ? -1 : 1)),
});

export const useVote = (update: (postId: number, change: (post: Post) => Post) => void) => {
    const {isAuthenticated, setLoginOpen} = useAuth();
    const {toast} = useDialog();
    const pending = useRef(new Set<number>());

    return useCallback(async (post: Post) => {
        if (!isAuthenticated) {
            setLoginOpen(true);
            return;
        }
        if (pending.current.has(post.id)) return;

        pending.current.add(post.id);
        update(post.id, toggleVoteOn);
        try {
            await postsApi.toggleVote(post.project_id, post.id);
        } catch (error) {
            update(post.id, toggleVoteOn);
            toast(error instanceof Error ? error.message : 'Your vote could not be saved', {variant: 'destructive'});
        } finally {
            pending.current.delete(post.id);
        }
    }, [isAuthenticated, setLoginOpen, toast, update]);
};
