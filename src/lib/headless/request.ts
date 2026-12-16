import type { Config } from "@oclif/core";
import type { MittwaldAPIV2Client } from "@mittwald/api-client";
import {
  AxiosError,
  AxiosRequestConfig,
  OpenAPIOperation,
  Request,
} from "@mittwald/api-client-commons";
import { getRetryCondition } from "../apiutil/api_retry.js";
import { HEADLESS_MAX_CONTENT_LENGTH, isHeadlessConfig } from "./config.js";

function isMaxContentLengthError(error: AxiosError): boolean {
  return (
    error.code === AxiosError.ERR_BAD_RESPONSE &&
    error.message.startsWith("maxContentLength size of ")
  );
}

export type HeadlessOnBeforeRequest = <TOp extends OpenAPIOperation>(
  request: Request<TOp>,
) => void;

export function createHeadlessOnBeforeRequest(
  apiClient: MittwaldAPIV2Client,
  config: Config,
  configure?: (requestConfig: AxiosRequestConfig) => void,
): HeadlessOnBeforeRequest {
  const retryCondition = getRetryCondition(apiClient.axios);
  return (request) => {
    apiClient.defaultRequestOptions.onBeforeRequest?.(
      request as Request<OpenAPIOperation>,
    );
    if (isHeadlessConfig(config)) {
      request.requestConfig.maxContentLength = HEADLESS_MAX_CONTENT_LENGTH;
      request.requestConfig["axios-retry"] = {
        retryCondition: (error) =>
          !isMaxContentLengthError(error) && retryCondition(error),
      };
    }
    configure?.(request.requestConfig);
  };
}
