// vite.config.ts
import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, loadEnv } from 'vite';
import adapter from '@sveltejs/adapter-vercel';
import adapterNode from '@sveltejs/adapter-node';

export default defineConfig(({ mode }) => ({
    server: {
        proxy: {
            '/api': {
                target: loadEnv(mode, '.', 'API_URL').API_URL?.trim() || 'http://127.0.0.1:4000',
                changeOrigin: true,
                proxyTimeout: 30000,
            },
        },
    },
    plugins: [
        tailwindcss(),
        sveltekit({
            csp: {
                mode: 'auto',
                directives: {
                    'base-uri': ['none'],
                    'object-src': ['none'],
                    'frame-ancestors': ['none'],
                    'form-action': ['self'],
                    'script-src':
                        mode === 'production'
                            ? [
                                  'self',
                                  'strict-dynamic',
                                  'https://challenges.cloudflare.com',
                                  'https://static.cloudflareinsights.com',
                              ]
                            : [
                                  'self',
                                  'unsafe-inline',
                                  'https://challenges.cloudflare.com',
                                  'https://static.cloudflareinsights.com',
                              ],
                    'worker-src': ['self', 'blob:'],
                    'frame-src': [
                        'self',
                        'https://challenges.cloudflare.com',
                        'https://www.youtube.com',
                        'https://www.youtube-nocookie.com',
                    ],
                },
            },
            compilerOptions: {
                // Force runes mode for the project, except for libraries. Can be removed in svelte 6.
                runes: ({ filename }) =>
                    filename.split(/[/\\]/).includes('node_modules') ? undefined : true,
            },

            // adapter-auto only supports some environments, see https://svelte.dev/docs/kit/adapter-auto for a list.
            // If your environment is not supported, or you settled on a specific environment, switch out the adapter.
            // See https://svelte.dev/docs/kit/adapters for more information about adapters.
            adapter: loadEnv(mode, '.', 'DOCKER_BUILD').DOCKER_BUILD === '1' ? adapterNode() : adapter(),
        }),
    ],
}));
