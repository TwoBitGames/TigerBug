const {body, validationResult} = require('express-validator');
const {Op, literal, fn, col} = require('sequelize');
const {Post, Project, User, PostVote, Comment, Attachment, ProjectMembership} = require('../models/associations');
const {sendPostNotification} = require('../utils/email');
const {deleteAttachmentsForPost} = require('../utils/attachmentCleanup');
const {trackPostChanges} = require('../middleware/activityTracker');
const {toPublicAttachment} = require('../utils/attachmentAccess');

const {
    checkProjectPermission,
    canCreatePost,
    canEditPost,
    canDeletePost,
    canViewPrivatePost,
    canChangePostStatus,
    canEditManagerFields,
    canCreateSubIssue
} = require('../utils/permissions');

const validatePost = [
    body('title').trim().isLength({min: 1}).withMessage('Title is required'),
    body('description').optional().trim(),
    body('is_private').optional().isBoolean(),
    body('priority').optional().isIn(['Low', 'Medium', 'High', 'Critical']),
    body('issue_type').optional().isIn(['Bug', 'Feature']),
    body('assignee_id').optional().isInt(),
    body('story_points').optional().isInt({min: 1, max: 100}),
    body('time_estimate').optional().isInt({min: 0, max: 999}),
    body('due_date').optional().isISO8601(),
    body('labels').optional().isArray(),
    body('parent_issue_id').optional().isInt(),
];

const validateUpdatePost = [
    body('title').optional().trim().isLength({min: 1}).withMessage('Title cannot be empty'),
    body('description').optional().trim(),
    body('is_private').optional().isBoolean(),
    body('status').optional().isIn(['Open', 'In Progress', 'Closed']),
    body('priority').optional().isIn(['Low', 'Medium', 'High', 'Critical']),
    body('issue_type').optional().isIn(['Bug', 'Feature']),
    body('assignee_id').optional().custom((value) => {
        if (value === null || value === undefined) return true;
        if (Number.isInteger(value) && value > 0) return true;
        throw new Error('assignee_id must be a positive integer or null');
    }),
    body('story_points').optional({values: 'null'}).isInt({min: 1, max: 100}),
    body('time_estimate').optional({values: 'null'}).isInt({min: 0, max: 999}),
    body('due_date').optional({values: 'null'}).isISO8601(),
    body('labels').optional().isArray(),
];

const PRIORITY_RANK = "CASE `Post`.`priority` WHEN 'Critical' THEN 4 WHEN 'High' THEN 3 WHEN 'Medium' THEN 2 ELSE 1 END";
const VOTE_COUNT = '(SELECT COUNT(*) FROM `post_votes` WHERE `post_votes`.`post_id` = `Post`.`id`)';

const buildPrivacyCondition = (user, isProjectMember) => {
    if (user && (user.is_admin || isProjectMember)) return null;
    if (!user) return {is_private: false};
    return {[Op.or]: [{is_private: false}, {author_id: user.id}]};
};

const buildSearchCondition = (search) => ({
    [Op.or]: ['title', 'description', 'labels'].map(field => ({[field]: {[Op.like]: `%${search}%`}})),
});

const listIncludes = (privacyCondition) => [
    {model: User, as: 'author', attributes: ['id', 'username', 'profile_picture']},
    {model: User, as: 'assignee', attributes: ['id', 'username', 'profile_picture']},
    {model: PostVote, as: 'votes', attributes: ['user_id', 'post_id'], separate: true},
    {model: Comment, as: 'comments', attributes: ['id', 'post_id'], separate: true},
    {
        model: Post,
        as: 'sub_issues',
        attributes: ['id', 'title', 'status', 'priority', 'issue_type', 'assignee_id', 'parent_issue_id', 'created_at'],
        where: privacyCondition || undefined,
        separate: true,
    },
];

const toListItem = (post, user, isProjectMember) => ({
    ...post.toJSON(),
    vote_count: post.votes.length,
    user_voted: user ? post.votes.some(vote => vote.user_id === user.id) : false,
    can_change_status: canChangePostStatus(user, post, isProjectMember, user?.is_admin),
    comment_count: post.comments.length,
    sub_issue_count: post.sub_issues.length,
    sub_issues_closed_count: post.sub_issues.filter(sub => sub.status === 'Closed').length,
});

const createPost = async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({error: 'Authentication required'});
        }

        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({errors: errors.array()});
        }

        const {projectId} = req.params;
        const {title, description, is_private = false, priority = 'Medium', issue_type = 'Bug', assignee_id, story_points, time_estimate, due_date, labels = [], parent_issue_id} = req.body;

        const project = await Project.findByPk(projectId);
        if (!project) {
            return res.status(404).json({error: 'Project not found'});
        }

        const permission = await checkProjectPermission(req.user.id, projectId);
        const isProjectMember = permission.hasAccess;

        if (!canCreatePost(req.user, project, isProjectMember)) {
            return res.status(403).json({error: 'Access denied. Only project members can create issues for this project.'});
        }
        const canEditMgrFields = canEditManagerFields(req.user, isProjectMember, req.user.is_admin);

        if (parent_issue_id) {
            const parentIssue = await Post.findOne({
                where: { id: parent_issue_id, project_id: projectId }
            });
            
            if (!parentIssue) {
                return res.status(404).json({error: 'Parent issue not found'});
            }

            if (!canCreateSubIssue(req.user, isProjectMember, req.user.is_admin)) {
                return res.status(403).json({error: 'Only administrators and project managers can create sub-issues'});
            }
        }

        const postData = {
            project_id: projectId,
            author_id: req.user.id,
            title,
            description,
            is_private,
        };

        if (parent_issue_id) {
            postData.parent_issue_id = parent_issue_id;
        }

        if (issue_type) postData.issue_type = issue_type;

        if (canEditMgrFields) {
            if (priority) postData.priority = priority;
            if (assignee_id !== undefined) postData.assignee_id = assignee_id;
            if (story_points !== undefined) postData.story_points = story_points;
            if (time_estimate !== undefined) postData.time_estimate = time_estimate;
            if (due_date) postData.due_date = due_date;
            if (labels) postData.labels = labels;
        }

        const post = await Post.create(postData);

        const fullPost = await Post.findByPk(post.id, {
            include: [
                {model: User, as: 'author', attributes: ['id', 'username', 'email', 'profile_picture']},
                {model: User, as: 'assignee', attributes: ['id', 'username', 'email', 'profile_picture']},
                {model: Project, attributes: ['id', 'name']},
            ],
        });

        setImmediate(async () => {
            try {
                const projectMembers = await ProjectMembership.findAll({
                    where: {
                        project_id: projectId,
                        user_id: {[Op.ne]: req.user.id}
                    },
                    include: [{
                        model: User,
                        attributes: ['email']
                    }]
                });

                const recipientEmails = projectMembers.map(member => member.User.email);
                
                if (recipientEmails.length > 0) {
                    await sendPostNotification(fullPost, 'Created', recipientEmails);
                }
            } catch (error) {
                console.error('Failed to send post creation notifications:', error);
            }
        });

        res.status(201).json({
            message: 'Post created successfully',
            post: fullPost,
        });
    } catch (error) {
        console.error('Create post error:', error);
        res.status(500).json({error: 'Internal server error'});
    }
};

const getKanbanPosts = async (req, res) => {
    try {
        const {projectId} = req.params;
        const {
            search,
            priority,
            issue_type,
            assignee_id,
            column_page = 1,
            column_limit = 20
        } = req.query;

        const project = await Project.findByPk(projectId);
        if (!project) {
            return res.status(404).json({error: 'Project not found'});
        }

        const baseWhere = {project_id: projectId, parent_issue_id: null};

        if (priority && priority !== 'all') {
            baseWhere.priority = priority;
        }

        if (issue_type && issue_type !== 'all') {
            baseWhere.issue_type = issue_type;
        }

        if (assignee_id && assignee_id !== 'all') {
            if (assignee_id === 'unassigned') {
                baseWhere.assignee_id = null;
            } else {
                baseWhere.assignee_id = parseInt(assignee_id);
            }
        }

        let isProjectMember = false;
        if (req.user) {
            const permission = await checkProjectPermission(req.user.id, projectId);
            isProjectMember = permission.hasAccess;
        }

        const privacyCondition = buildPrivacyCondition(req.user, isProjectMember);

        const buildWhereClause = (status, includeTimeFilter = false) => {
            const where = {...baseWhere, status};
            
            if (includeTimeFilter && status === 'Closed') {
                const thirtyDaysAgo = new Date();
                thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
                where.updated_at = {[Op.gte]: thirtyDaysAgo};
            }

            where[Op.and] = [privacyCondition, search && buildSearchCondition(search)].filter(Boolean);

            return where;
        };

        const includeOptions = listIncludes(privacyCondition);

        const [openCount, inProgressCount, closedCount, recentClosedCount] = await Promise.all([
            Post.count({where: buildWhereClause('Open')}),
            Post.count({where: buildWhereClause('In Progress')}),
            Post.count({where: buildWhereClause('Closed')}),
            Post.count({where: buildWhereClause('Closed', true)}),
        ]);

        const offset = (parseInt(column_page) - 1) * parseInt(column_limit);

        const [openPosts, inProgressPosts, closedPosts] = await Promise.all([
            Post.findAll({
                where: buildWhereClause('Open'),
                include: includeOptions,
                order: [['created_at', 'DESC'], ['id', 'DESC']],
                limit: parseInt(column_limit),
                offset: offset,
            }),
            Post.findAll({
                where: buildWhereClause('In Progress'),
                include: includeOptions,
                order: [['updated_at', 'DESC'], ['id', 'DESC']],
                limit: parseInt(column_limit),
                offset: offset,
            }),
            Post.findAll({
                where: buildWhereClause('Closed', true),
                include: includeOptions,
                order: [['updated_at', 'DESC'], ['id', 'DESC']],
                limit: parseInt(column_limit),
                offset: offset,
            })
        ]);

        const processPostsWithVotes = (posts) => posts.map(post => toListItem(post, req.user, isProjectMember));

        const response = {
            columns: {
                'Open': {
                    posts: processPostsWithVotes(openPosts),
                    total: openCount,
                    hasMore: openCount > offset + openPosts.length,
                },
                'In Progress': {
                    posts: processPostsWithVotes(inProgressPosts),
                    total: inProgressCount,
                    hasMore: inProgressCount > offset + inProgressPosts.length,
                },
                'Closed': {
                    posts: processPostsWithVotes(closedPosts),
                    total: closedCount,
                    totalShowing: recentClosedCount,
                    hasMore: recentClosedCount > offset + closedPosts.length,
                    note: recentClosedCount < closedCount ? `Showing ${recentClosedCount} recent items of ${closedCount} total` : null,
                }
            },
            pagination: {
                page: parseInt(column_page),
                limit: parseInt(column_limit),
            }
        };

        res.json(response);
    } catch (error) {
        console.error('Get kanban posts error:', error);
        res.status(500).json({error: 'Internal server error'});
    }
};

const getPosts = async (req, res) => {
    try {
        const {projectId} = req.params;
        const {
            page = 1,
            limit = 25,
            status,
            search,
            priority,
            issue_type,
            assignee_id,
            sort = 'created_at',
            order = 'DESC',
            view_mode = 'list'
        } = req.query;

        const project = await Project.findByPk(projectId);
        if (!project) {
            return res.status(404).json({error: 'Project not found'});
        }

        const offset = (page - 1) * limit;
        const where = {project_id: projectId, parent_issue_id: null};

        if (status && status !== 'all') {
            if (status.toLowerCase() === 'open') {
                where.status = 'Open';
            } else if (status.toLowerCase() === 'closed') {
                where.status = 'Closed';
            } else if (status.toLowerCase() === 'in progress') {
                where.status = 'In Progress';
            } else {
                where.status = status;
            }
        }

        if (priority && priority !== 'all') {
            where.priority = priority;
        }

        if (issue_type && issue_type !== 'all') {
            where.issue_type = issue_type;
        }

        if (assignee_id && assignee_id !== 'all') {
            if (assignee_id === 'unassigned') {
                where.assignee_id = null;
            } else {
                where.assignee_id = parseInt(assignee_id);
            }
        }

        let isProjectMember = false;
        if (req.user) {
            const permission = await checkProjectPermission(req.user.id, projectId);
            isProjectMember = permission.hasAccess;
        }

        const privacyCondition = buildPrivacyCondition(req.user, isProjectMember);
        const conditions = [privacyCondition, search && buildSearchCondition(search)].filter(Boolean);

        if (view_mode === 'kanban' && (!status || status === 'all' || status === 'Closed')) {
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            conditions.push({
                [Op.or]: [
                    {status: {[Op.ne]: 'Closed'}},
                    {updated_at: {[Op.gte]: thirtyDaysAgo}},
                ],
            });
        }

        where[Op.and] = conditions;

        const direction = String(order).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
        const orderClause = {
            vote_count: [[literal(VOTE_COUNT), direction]],
            priority: [[literal(PRIORITY_RANK), direction]],
            due_date: [[literal('`Post`.`due_date` IS NULL'), 'ASC'], ['due_date', direction]],
            title: [[fn('lower', col('Post.title')), direction]],
            updated_at: [['updated_at', direction]],
        }[sort] || [['created_at', direction]];

        const {count, rows: posts} = await Post.findAndCountAll({
            where,
            include: listIncludes(privacyCondition),
            order: [...orderClause, ['created_at', 'DESC'], ['id', 'DESC']],
            ...(view_mode === 'kanban' ? {limit: 1000} : {limit: parseInt(limit), offset}),
        });

        const postsWithVotes = posts.map(post => toListItem(post, req.user, isProjectMember));

        const response = {
            posts: postsWithVotes,
        };

        if (view_mode === 'list') {
            response.pagination = {
                total: count,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(count / limit),
                hasNext: page * limit < count,
                hasPrev: page > 1,
            };
        }

        if (view_mode === 'kanban') {
            const statusCounts = {
                'Open': postsWithVotes.filter(p => p.status === 'Open').length,
                'In Progress': postsWithVotes.filter(p => p.status === 'In Progress').length,
                'Closed': postsWithVotes.filter(p => p.status === 'Closed').length,
            };
            response.statusCounts = statusCounts;
            response.total = postsWithVotes.length;
        }

        res.json(response);
    } catch (error) {
        console.error('Get posts error:', error);
        res.status(500).json({error: 'Internal server error'});
    }
};

const getAssignees = async (req, res) => {
    try {
        const {projectId} = req.params;
        const isProjectMember = req.user ? (await checkProjectPermission(req.user.id, projectId)).hasAccess : false;

        const rows = await Post.findAll({
            where: {
                project_id: projectId,
                assignee_id: {[Op.ne]: null},
                ...buildPrivacyCondition(req.user, isProjectMember),
            },
            attributes: ['assignee_id'],
            group: ['assignee_id'],
            raw: true,
        });
        const assignees = await User.findAll({
            where: {id: rows.map(row => row.assignee_id)},
            attributes: ['id', 'username', 'profile_picture'],
            order: [['username', 'ASC']],
        });

        res.json({assignees});
    } catch (error) {
        console.error('Get assignees error:', error);
        res.status(500).json({error: 'Internal server error'});
    }
};

const getPost = async (req, res) => {
    try {
        const {projectId, id} = req.params;

        const project = await Project.findByPk(projectId);
        if (!project) {
            return res.status(404).json({error: 'Project not found'});
        }

        const post = await Post.findOne({
            where: {id, project_id: projectId},
            include: [
                {model: User, as: 'author', attributes: ['id', 'username', 'profile_picture']},
                {model: User, as: 'assignee', attributes: ['id', 'username', 'profile_picture']},
                {model: Project, attributes: ['id', 'name']},
                {model: PostVote, as: 'votes', attributes: ['user_id']},
                {
                    model: Post,
                    as: 'sub_issues',
                    include: [
                        {model: User, as: 'author', attributes: ['id', 'username']},
                        {model: User, as: 'assignee', attributes: ['id', 'username', 'profile_picture']}
                    ]
                },
                {
                    model: Post,
                    as: 'parent_issue',
                    attributes: ['id', 'title', 'is_private', 'author_id'],
                    include: [
                        {model: User, as: 'author', attributes: ['id', 'username']}
                    ]
                }
            ],
        });

        if (!post) {
            return res.status(404).json({error: 'Post not found'});
        }

        const attachments = await Attachment.findAll({
            where: {
                related_type: 'post',
                related_id: id
            },
            order: [['uploaded_at', 'ASC']],
        });

        let isProjectMember = false;
        if (req.user) {
            const permission = await checkProjectPermission(req.user.id, projectId);
            isProjectMember = permission.hasAccess;
        }

        if (!canViewPrivatePost(req.user, post, isProjectMember, req.user?.is_admin)) {
            return res.status(403).json({error: 'Access denied'});
        }

        const canView = (other) => canViewPrivatePost(req.user, other, isProjectMember, req.user?.is_admin);
        const subIssues = (post.sub_issues || []).filter(canView);

        const postWithVotes = {
            ...post.toJSON(),
            sub_issues: subIssues,
            parent_issue: post.parent_issue && canView(post.parent_issue) ? post.parent_issue : null,
            vote_count: post.votes.length,
            user_voted: req.user ? post.votes.some(vote => vote.user_id === req.user.id) : false,
            can_edit: req.user ? canEditPost(req.user, post, isProjectMember, req.user.is_admin) : false,
            can_delete: req.user ? canDeletePost(req.user, post, isProjectMember, req.user.is_admin) : false,
            can_change_status: req.user ? canChangePostStatus(req.user, post, isProjectMember, req.user.is_admin) : false,
            can_edit_manager_fields: req.user ? canEditManagerFields(req.user, isProjectMember, req.user.is_admin) : false,
            can_create_sub_issue: req.user ? canCreateSubIssue(req.user, isProjectMember, req.user.is_admin) : false,
            sub_issue_count: subIssues.length,
            sub_issues_closed_count: subIssues.filter(sub => sub.status === 'Closed').length,
            attachments: attachments.map(toPublicAttachment)
        };

        res.json({post: postWithVotes});
    } catch (error) {
        console.error('Get post error:', error);
        res.status(500).json({error: 'Internal server error'});
    }
};

const updatePost = async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({error: 'Authentication required'});
        }

        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({errors: errors.array()});
        }

        const {projectId, id} = req.params;
        const updates = req.body;

        const post = await Post.findOne({
            where: {id, project_id: projectId},
            include: [
                {model: User, as: 'author', attributes: ['id', 'username', 'email', 'profile_picture']},
                {model: User, as: 'assignee', attributes: ['id', 'username', 'email', 'profile_picture']},
                {model: Project, attributes: ['id', 'name']},
            ],
        });

        if (!post) {
            return res.status(404).json({error: 'Post not found'});
        }

        const permission = await checkProjectPermission(req.user.id, projectId);
        const isProjectMember = permission.hasAccess;

        const editPermission = canEditPost(req.user, post, isProjectMember, req.user.is_admin);
        const canEditMgrFields = canEditManagerFields(req.user, isProjectMember, req.user.is_admin);

        if (!editPermission) {
            return res.status(403).json({error: 'Access denied'});
        }

        if (editPermission === 'limited') {
            const allowedFields = ['title', 'description'];
            const filteredUpdates = {};

            for (const field of allowedFields) {
                if (updates[field] !== undefined) {
                    filteredUpdates[field] = updates[field];
                }
            }

            const attemptedFields = Object.keys(updates);
            const forbiddenFields = attemptedFields.filter(field => !allowedFields.includes(field));

            if (forbiddenFields.length > 0) {
                return res.status(403).json({
                    error: `You can only update title and description. Forbidden fields: ${forbiddenFields.join(', ')}`
                });
            }

            await trackPostChanges(post, filteredUpdates, req.user.id);
            await post.update(filteredUpdates);
        } else {
            const managerOnlyFields = ['priority', 'issue_type', 'assignee_id', 'story_points', 'time_estimate', 'due_date', 'labels'];
            const attemptedManagerFields = Object.keys(updates).filter(field => managerOnlyFields.includes(field));
            
            if (attemptedManagerFields.length > 0 && !canEditMgrFields) {
                return res.status(403).json({
                    error: `Only managers can update these fields: ${attemptedManagerFields.join(', ')}`
                });
            }

            await trackPostChanges(post, updates, req.user.id);
            await post.update(updates);
        }

        if (updates.status && post.parent_issue_id) {
            await checkAndCloseParentIssue(post.parent_issue_id);
        }

        setImmediate(async () => {
            try {
                if (updates.status) {
                    const projectMembers = await ProjectMembership.findAll({
                        where: {
                            project_id: projectId,
                            user_id: {[Op.ne]: req.user.id}
                        },
                        include: [{
                            model: User,
                            attributes: ['email']
                        }]
                    });

                    const recipientEmails = projectMembers.map(member => member.User.email);
                    
                    if (recipientEmails.length > 0) {
                        await sendPostNotification(post, 'Updated', recipientEmails);
                    }
                }
            } catch (error) {
                console.error('Failed to send post update notifications:', error);
            }
        });

        res.json({
            message: 'Post updated successfully',
            post,
        });
    } catch (error) {
        console.error('Update post error:', error);
        res.status(500).json({error: 'Internal server error'});
    }
};

const deletePost = async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({error: 'Authentication required'});
        }

        const {projectId, id} = req.params;

        const post = await Post.findOne({
            where: {id, project_id: projectId},
        });

        if (!post) {
            return res.status(404).json({error: 'Post not found'});
        }

        const permission = await checkProjectPermission(req.user.id, projectId);
        const isProjectMember = permission.hasAccess;

        if (!canDeletePost(req.user, post, isProjectMember, req.user.is_admin)) {
            return res.status(403).json({error: 'Access denied'});
        }

        try {
            const cleanupResult = await deleteAttachmentsForPost(id);
            console.log(`Cleaned up ${cleanupResult.deletedFiles} attachment files and ${cleanupResult.deletedRecords} database records for post ${id}`);
        } catch (cleanupError) {
            console.error('Failed to cleanup attachments for post:', cleanupError);
        }

        await post.destroy();

        res.json({
            message: 'Post deleted successfully',
        });
    } catch (error) {
        console.error('Delete post error:', error);
        res.status(500).json({error: 'Internal server error'});
    }
};

const toggleVote = async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({error: 'Authentication required'});
        }

        const {projectId, id} = req.params;

        const post = await Post.findOne({
            where: {id, project_id: projectId},
        });

        if (!post) {
            return res.status(404).json({error: 'Post not found'});
        }

        let isProjectMember = false;
        if (req.user) {
            const permission = await checkProjectPermission(req.user.id, projectId);
            isProjectMember = permission.hasAccess;
        }

        if (!canViewPrivatePost(req.user, post, isProjectMember, req.user.is_admin)) {
            return res.status(403).json({error: 'Access denied'});
        }

        const existingVote = await PostVote.findOne({
            where: {
                user_id: req.user.id,
                post_id: id,
            },
        });

        if (existingVote) {
            await existingVote.destroy();
            res.json({message: 'Vote removed', voted: false});
        } else {
            await PostVote.create({
                user_id: req.user.id,
                post_id: id,
            });
            res.json({message: 'Vote added', voted: true});
        }
    } catch (error) {
        console.error('Toggle vote error:', error);
        res.status(500).json({error: 'Internal server error'});
    }
};

const checkAndCloseParentIssue = async (parentIssueId) => {
    try {
        const subIssues = await Post.findAll({
            where: { parent_issue_id: parentIssueId }
        });

        const allClosed = subIssues.length > 0 && subIssues.every(subIssue => subIssue.status === 'Closed');
        
        if (allClosed) {
            await Post.update(
                { status: 'Closed' },
                { where: { id: parentIssueId } }
            );
        }
    } catch (error) {
        console.error('Error checking parent issue status:', error);
    }
};

module.exports = {
    validatePost,
    validateUpdatePost,
    createPost,
    getPosts,
    getKanbanPosts,
    getAssignees,
    getPost,
    updatePost,
    deletePost,
    toggleVote,
    checkAndCloseParentIssue,
};
