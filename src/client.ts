import axios, { AxiosInstance } from "axios";
import { ImeiCheckResponse } from "./models";
import { ImeiNetworkError, raiseForStatusCode } from "./exceptions";

export const DEFAULT_BASE_URL = "https://dash.imei.info";

export class ImeiInfoClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly client: AxiosInstance;

  /**
   * Initializes the IMEI.info B2B API Client.
   * 
   * @param apiKey Secure Bearer Token from dash.imei.info
   * @param baseUrl API Gateway URL (defaults to production dash.imei.info)
   * @param timeout Request timeout in milliseconds (defaults to 15.0 seconds)
   */
  constructor(apiKey: string, baseUrl?: string, timeout = 15000) {
    this.apiKey = apiKey.trim();
    this.baseUrl = (baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, "");

    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: timeout,
      headers: {
        "Authorization": `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      // Do not throw on non-2xx automatically; we handle this manually
      validateStatus: () => true
    });
  }

  /**
   * Performs a complete technical and blacklist check for a 15-digit IMEI number.
   * 
   * @param imei The 15-digit IMEI number
   * @param serviceId The Service ID to use for the check. Default is 0.
   * @param sync True to wait/block until the result is ready (server-side polling). False to return immediately with queued order.
   * @param syncTimeout Max seconds to wait in sync mode. Default is 25 seconds.
   */
  public async checkImei(
    imei: string,
    serviceId = 0,
    sync = false,
    syncTimeout = 25
  ): Promise<ImeiCheckResponse> {
    const cleanImei = imei.trim();
    const pathPrefix = sync ? "/api-sync/check" : "/api/check";
    const endpoint = `${pathPrefix}/${serviceId}/`;

    // The API requires API_KEY to be the first query parameter in the query string
    const params: Record<string, any> = {
      API_KEY: this.apiKey,
      format: "json",
      imei: cleanImei
    };

    try {
      const response = await this.client.get(endpoint, { params });
      
      // Handle non-success responses
      if (response.status < 200 || response.status >= 300) {
        const rawText = typeof response.data === "object" ? JSON.stringify(response.data) : String(response.data || "");
        raiseForStatusCode(response.status, rawText);
      }

      // Check for application-level auth errors disguised behind HTTP 200 (common on proxy boundaries)
      if (response.status === 200 && response.data && typeof response.data === "object" && response.data.detail) {
        const detail = String(response.data.detail);
        if (detail.toLowerCase().includes("token") || detail.toLowerCase().includes("invalid")) {
          raiseForStatusCode(401, JSON.stringify(response.data));
        }
      }

      const responseData = response.data;
      responseData.http_code = response.status;

      const report = ImeiCheckResponse.fromDict(responseData);

      // Async queue response (202 or explicit pending status)
      const statusText = String(report.status || "").toLowerCase();
      const isPending = response.status === 202 || ["pending", "processing", "running"].includes(statusText);

      if (!isPending) {
        return report;
      }

      const historyId = report.historyId || 0;
      if (!sync || historyId === 0) {
        if (!report.status) {
          report.status = "Pending";
        }
        return report;
      }

      // Blocking poll
      return await this.pollUntilDone(historyId, syncTimeout);
    } catch (error: any) {
      if (axios.isAxiosError(error)) {
        if (error.code === "ECONNABORTED" || error.message.includes("Network Error")) {
          throw new ImeiNetworkError(error.message, error);
        }
      }
      if (error.name && error.name.startsWith("Imei")) {
        throw error;
      }
      throw new ImeiNetworkError(error.message || "Unknown communication failure.", error);
    }
  }

  /**
   * Retrieves the status and result of a queued (asynchronous) IMEI check request.
   * 
   * @param historyId The historyId returned in the initial 202/Pending response.
   */
  public async getSearchResult(historyId: number): Promise<ImeiCheckResponse> {
    const endpoint = `/api/search_history/${historyId}/`;
    
    // Pass API_KEY first in query parameters
    const params = {
      API_KEY: this.apiKey,
      format: "json"
    };

    try {
      const response = await this.client.get(endpoint, { params });
      
      if (response.status < 200 || response.status >= 300) {
        const rawText = typeof response.data === "object" ? JSON.stringify(response.data) : String(response.data || "");
        raiseForStatusCode(response.status, rawText);
      }

      const responseData = response.data;
      responseData.http_code = response.status;

      return ImeiCheckResponse.fromDict(responseData);
    } catch (error: any) {
      if (axios.isAxiosError(error)) {
        if (error.code === "ECONNABORTED" || error.message.includes("Network Error")) {
          throw new ImeiNetworkError(error.message, error);
        }
      }
      if (error.name && error.name.startsWith("Imei")) {
        throw error;
      }
      throw new ImeiNetworkError(error.message || "Unknown communication failure.", error);
    }
  }

  /**
   * Blocks and polls /api/search_history/{id}/ until status is "Done" or the timeout is reached.
   * 
   * @param historyId The historyId from the initial pending check
   * @param maxSeconds Maximum seconds to wait before giving up
   */
  public async pollUntilDone(historyId: number, maxSeconds = 25): Promise<ImeiCheckResponse> {
    const deadline = Date.now() + maxSeconds * 1000;
    const pollIntervalMs = 2000;

    while (Date.now() < deadline) {
      // Delay before next check
      await new Promise(resolve => setTimeout(resolve, pollIntervalMs));

      try {
        const report = await this.getSearchResult(historyId);
        const statusText = String(report.status || "").toLowerCase();

        if (statusText === "done" || statusText === "completed") {
          report.httpCode = 200;
          return report;
        }

        if (["error", "failed", "cancelled"].includes(statusText)) {
          throw new Error(`Service returned error status: ${report.status || "failed"}`);
        }
      } catch (error: any) {
        if (error.name && error.name.startsWith("Imei")) {
          throw error;
        }
        // General wrapping
        throw new Error(`Error during background order polling: ${error.message}`);
      }
    }

    throw new Error(
      `Sync timeout: result for historyId=${historyId} was not ready within ${maxSeconds} seconds.`
    );
  }
}
