import { httpApi, type RatvicApi } from "./api";
import { createMockApi } from "./mock";

export { ApiError, tokenStore, createHttp, setTokenProvider } from "./http";
export type { RatvicApi } from "./api";
export { httpApi, createMockApi };

export type DataMode = "api" | "mock";

export const dataMode: DataMode = (import.meta.env.VITE_DATA_MODE as DataMode | undefined) ?? "api";

/**
 * Application entry point for data access. In "api" mode every call hits the Spring
 * Boot service; in "mock" mode it uses the in-memory demonstration adapter, which the
 * UI labels clearly. Production builds must use "api".
 */
export const api: RatvicApi = dataMode === "mock" ? createMockApi() : httpApi;
