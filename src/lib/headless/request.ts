import type { Config } from "@oclif/core";
import type { MittwaldAPIV2Client } from "@mittwald/api-client";
import {
  AxiosRequestConfig,
  OpenAPIOperation,
  Request,
} from "@mittwald/api-client-commons";
import { HEADLESS_MAX_CONTENT_LENGTH, isHeadlessConfig } from "./config.js";

export type HeadlessOnBeforeRequest = <TOp extends OpenAPIOperation>(
  request: Request<TOp>,
) => void;

export function createHeadlessOnBeforeRequest(
  apiClient: MittwaldAPIV2Client,
  config: Config,
  configure?: (requestConfig: AxiosRequestConfig) => void,
): HeadlessOnBeforeRequest {
  return (request) => {
    apiClient.defaultRequestOptions.onBeforeRequest?.(
      request as Request<OpenAPIOperation>,
    );
    if (isHeadlessConfig(config)) {
      request.requestConfig.maxContentLength = HEADLESS_MAX_CONTENT_LENGTH;
    }
    configure?.(request.requestConfig);
  };
}
