export const jsonLd = (data: unknown) => JSON.stringify(data).replaceAll("<", "\\u003c");
