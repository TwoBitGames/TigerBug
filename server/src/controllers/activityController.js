const {Activity, Post, User} = require('../models/associations');
const {checkProjectPermission, canViewPrivatePost} = require('../utils/permissions');

const parseValue = (value) => {
    try {
        return JSON.parse(value);
    } catch {
        return null;
    }
};

const repairAssigneeNames = async (activities) => {
    const broken = activities.filter(activity => activity.activity_type === 'assignee_changed'
        && typeof parseValue(activity.new_value)?.username === 'number');
    if (broken.length === 0) return;

    const ids = broken.map(activity => parseValue(activity.new_value).username);
    const users = await User.findAll({where: {id: ids}, attributes: ['id', 'username']});
    const names = new Map(users.map(user => [user.id, user.username]));

    for (const activity of broken) {
        const value = parseValue(activity.new_value);
        activity.new_value = JSON.stringify({...value, username: names.get(value.username) || 'Deleted user'});
    }
};

const getPostActivities = async (req, res) => {
    try {
        const {projectId, postId} = req.params;

        const post = await Post.findOne({
            where: {id: postId, project_id: projectId}
        });

        if (!post) {
            return res.status(404).json({error: 'Post not found'});
        }

        const permission = await checkProjectPermission(req.user?.id, projectId);
        if (!canViewPrivatePost(req.user, post, permission.hasAccess, req.user?.is_admin)) {
            return res.status(403).json({error: 'Access denied'});
        }

        const activities = await Activity.findAll({
            where: {post_id: postId},
            include: [
                {
                    model: User,
                    as: 'user',
                    attributes: ['id', 'username', 'profile_picture']
                }
            ],
            order: [['created_at', 'DESC']]
        });

        await repairAssigneeNames(activities);

        res.json(activities);
    } catch (error) {
        console.error('Failed to fetch activities:', error);
        res.status(500).json({error: 'Failed to fetch activities'});
    }
};

const createActivity = async (postId, userId, activityType, oldValue = null, newValue = null) => {
    try {
        return await Activity.create({
            post_id: postId,
            user_id: userId,
            activity_type: activityType,
            old_value: oldValue ? JSON.stringify(oldValue) : null,
            new_value: newValue ? JSON.stringify(newValue) : null
        });
    } catch (error) {
        console.error('Failed to create activity:', error);
        throw error;
    }
};

module.exports = {
    getPostActivities,
    createActivity
};