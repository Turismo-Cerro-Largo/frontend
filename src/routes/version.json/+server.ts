import { json } from '@sveltejs/kit';
import { VERCEL_GIT_COMMIT_SHA, VERCEL_URL } from '$app/env/private';

export const GET = () => json({ commit: VERCEL_GIT_COMMIT_SHA, deployment: VERCEL_URL }, {
    status: /^[a-f0-9]{40}$/.test(VERCEL_GIT_COMMIT_SHA) && VERCEL_URL ? 200 : 503,
    headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' }
});
