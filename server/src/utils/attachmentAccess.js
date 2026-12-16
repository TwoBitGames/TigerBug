const crypto = require('crypto');
const {Post, Comment} = require('../models/associations');
const {checkProjectPermission, canViewPrivatePost} = require('./permissions');

const WINDOW_MS = 24 * 60 * 60 * 1000;

const createSignature = (id, expires) => crypto
    .createHmac('sha256', process.env.JWT_SECRET)
    .update(`attachment:${id}:${expires}`)
    .digest('base64url');

const getSignedUrl = (id) => {
    const expires = (Math.floor(Date.now() / WINDOW_MS) + 2) * WINDOW_MS;
    return `/api/attachments/${id}?expires=${expires}&signature=${createSignature(id, expires)}`;
};

const hasValidSignature = (id, {expires, signature}) => {
    if (typeof expires !== 'string' || typeof signature !== 'string' || !(Number(expires) > Date.now())) return false;

    const expected = Buffer.from(createSignature(id, expires));
    const actual = Buffer.from(signature);
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
};

const toPublicAttachment = (attachment) => ({
    id: attachment.id,
    related_type: attachment.related_type,
    related_id: attachment.related_id,
    original_filename: attachment.original_filename,
    uploaded_at: attachment.uploaded_at,
    url: getSignedUrl(attachment.id),
});

const findPostOf = async (attachment) => {
    if (attachment.related_type === 'post') return Post.findByPk(attachment.related_id);
    const comment = await Comment.findByPk(attachment.related_id, {include: [{model: Post}]});
    return comment?.Post || null;
};

const canReadAttachment = async (attachment, req) => {
    const post = await findPostOf(attachment);
    if (!post) return false;
    if (!post.is_private || hasValidSignature(attachment.id, req.query)) return true;
    if (!req.user) return false;

    const {hasAccess} = await checkProjectPermission(req.user.id, post.project_id);
    return canViewPrivatePost(req.user, post, hasAccess, req.user.is_admin);
};

module.exports = {toPublicAttachment, canReadAttachment};
