/**
 * Represents the blacklist status of the device.
 */
export enum BlacklistStatus {
  CLEAN = "CLEAN",
  BLACKLISTED = "BLACKLISTED"
}

/**
 * Detailed technical hardware specifications of the mobile device.
 */
export class Specifications {
  public cpu?: string;
  public ramGb?: number;
  public storageGb?: number;
  public screenSize?: string;

  constructor(init?: Partial<Specifications>) {
    Object.assign(this, init);
  }

  /**
   * Parses a raw JSON object into a Specifications instance.
   */
  public static fromDict(data: any): Specifications | null {
    if (!data || typeof data !== "object") {
      return null;
    }
    return new Specifications({
      cpu: data.cpu || undefined,
      ramGb: typeof data.ram_gb === "number" ? data.ram_gb : (typeof data.ramGb === "number" ? data.ramGb : undefined),
      storageGb: typeof data.storage_gb === "number" ? data.storage_gb : (typeof data.storageGb === "number" ? data.storageGb : undefined),
      screenSize: data.screen_size || data.screenSize || undefined
    });
  }

  /**
   * Serializes the object back into a standard dictionary.
   */
  public toDict(): Record<string, any> {
    return {
      cpu: this.cpu,
      ram_gb: this.ramGb,
      storage_gb: this.storageGb,
      screen_size: this.screenSize
    };
  }
}

/**
 * Full technical specification and blacklist lookup report for an IMEI number.
 */
export class ImeiCheckResponse {
  public imei: string;
  public brand: string;
  public model: string;
  public tac: string;
  public blacklistStatus: BlacklistStatus;
  public carrierLock: boolean;
  public originalCarrier?: string;
  public purchaseCountry?: string;
  public specifications?: Specifications | null;

  // Queue / Pending Metadata
  public status?: string;
  public historyId?: number;
  public ulid?: string;
  public message?: string;
  public httpCode?: number;

  constructor(init: Partial<ImeiCheckResponse> & {
    imei: string;
    brand: string;
    model: string;
    tac: string;
    blacklistStatus: BlacklistStatus;
    carrierLock: boolean;
  }) {
    this.imei = init.imei;
    this.brand = init.brand;
    this.model = init.model;
    this.tac = init.tac;
    this.blacklistStatus = init.blacklistStatus;
    this.carrierLock = init.carrierLock;
    this.originalCarrier = init.originalCarrier;
    this.purchaseCountry = init.purchaseCountry;
    this.specifications = init.specifications;
    this.status = init.status;
    this.historyId = init.historyId;
    this.ulid = init.ulid;
    this.message = init.message;
    this.httpCode = init.httpCode;
  }

  /**
   * Parses an API JSON object into an ImeiCheckResponse instance.
   */
  public static fromDict(data: any): ImeiCheckResponse {
    if (!data || typeof data !== "object") {
      throw new Error("Invalid API response data structure provided to parser.");
    }

    // Convert blacklist_status safely to Enum
    const blacklistRaw = String(data.blacklist_status || data.blacklistStatus || "CLEAN").toUpperCase();
    const blacklistStatus = blacklistRaw === "BLACKLISTED" ? BlacklistStatus.BLACKLISTED : BlacklistStatus.CLEAN;

    // Check nested result block for history queries
    const resultBlock = data.result && typeof data.result === "object" ? data.result : data;

    const specData = resultBlock.specifications;
    const specifications = specData ? Specifications.fromDict(specData) : null;

    // Determine status fallback
    let status = data.status || undefined;
    if (!status) {
      status = ("history_id" in data || "historyId" in data) ? "Pending" : "Done";
    }

    const historyId = typeof data.history_id === "number" ? data.history_id : (typeof data.historyId === "number" ? data.historyId : undefined);
    const carrierLock = !!(resultBlock.carrier_lock !== undefined ? resultBlock.carrier_lock : resultBlock.carrierLock);

    return new ImeiCheckResponse({
      imei: String(resultBlock.imei || ""),
      brand: String(resultBlock.brand || resultBlock.brand_name || ""),
      model: String(resultBlock.model || resultBlock.model_name || ""),
      tac: String(resultBlock.tac || ""),
      blacklistStatus,
      carrierLock,
      originalCarrier: resultBlock.original_carrier || resultBlock.originalCarrier || undefined,
      purchaseCountry: resultBlock.purchase_country || resultBlock.purchaseCountry || undefined,
      specifications,
      status,
      historyId,
      ulid: data.ulid || undefined,
      message: data.message || undefined,
      httpCode: typeof data.http_code === "number" ? data.http_code : (typeof data.httpCode === "number" ? data.httpCode : undefined)
    });
  }

  /**
   * Serializes the object back into a standard dictionary.
   */
  public toDict(): Record<string, any> {
    return {
      imei: this.imei,
      brand: this.brand,
      model: this.model,
      tac: this.tac,
      blacklist_status: this.blacklistStatus,
      carrier_lock: this.carrierLock,
      original_carrier: this.originalCarrier,
      purchase_country: this.purchaseCountry,
      specifications: this.specifications ? this.specifications.toDict() : null,
      status: this.status,
      history_id: this.historyId,
      ulid: this.ulid,
      message: this.message,
      http_code: this.httpCode
    };
  }
}
