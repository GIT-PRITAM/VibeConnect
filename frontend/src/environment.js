const configuredUrl = import.meta.env.PROD
    ? import.meta.env.VITE_PROD_BACKEND_URL
    : import.meta.env.VITE_LOCAL_BACKEND_URL || "http://localhost:8000";

const server = typeof configuredUrl === "string"
    ? configuredUrl.trim().replace(/\/+$/, "")
    : "";

export default server;
