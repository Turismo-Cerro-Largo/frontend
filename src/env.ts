import { defineEnvVars } from '@sveltejs/kit/env';

/** Representa un campo vacio con el valor opcional que espera el formulario. */
const opcional = (value: string | undefined) => {
    return value?.trim() || '';
};

export const variables = defineEnvVars({
    API_URL: { schema: opcional },
    VERCEL_GIT_COMMIT_SHA: { schema: opcional },
    VERCEL_URL: { schema: opcional },
    GEOCODING_REVERSE_URL: { schema: opcional },
    PUBLIC_MAPBOX_TOKEN: { public: true, schema: opcional },
    PUBLIC_TURNSTILE_SITE_KEY: { public: true, schema: opcional },
});
