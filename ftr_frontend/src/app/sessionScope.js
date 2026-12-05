let activeScope = null;

export const setActiveSessionScope = (scope) => { activeScope = scope || null; };
export const isActiveSessionScope = (scope) => Boolean(scope && activeScope === scope);
