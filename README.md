# Official IMEI CHECK API Client for Node.js & TypeScript by IMEI.info 🚀

[![NPM Version](https://img.shields.io/npm/v/imei-info.svg?style=flat-square)](https://www.npmjs.com/package/imei-info)
[![NPM Downloads](https://img.shields.io/npm/dm/imei-info.svg?style=flat-square)](https://www.npmjs.com/package/imei-info)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](LICENSE)
[![Node Version](https://img.shields.io/badge/node-%3E%3D18.0.0-blue.svg?style=flat-square)](https://nodejs.org/)

The official, production-ready B2B Node.js & TypeScript integration library for the **IMEI.info API v5** — the ultimate global **IMEI checker API** for developers.

Integrate the industry-leading **IMEI check API** into your modern JavaScript/TypeScript backend, SaaS platforms, wholesale portals, or high-volume wholesale ERP solutions. Perform instant **IMEI check** and **IMEI lookup** requests to retrieve comprehensive device specifications from our global **TAC (Type Allocation Code)** and **TAC database**. Verify real-time **blacklist check** and **blacklist status (carrier lock, phone block)**, retrieve Find My iPhone **iCloud check** details, and identify **FRP bypass status (Google Factory Reset Protection)** instantly to automate your mobile trade-in, e-commerce, or recycling workflows.

---

## ⚡ Supported IMEI Check API Features & Services

In the modern mobile wholesale, recycling, and e-commerce industry, reliable **IMEI check** automation and live device verification are business-critical. This lightweight B2B library was engineered from the ground up to solve common integration headaches:

* **Instant Blacklist & Carrier Verification**: Query global databases to check GSMA status, perform a **blacklist check** or discover a device's exact **blacklist status (carrier lock, phone block)**.
* **Apple & Android Security Lock Checking**: Instantly execute an **iCloud check** to find Find My iPhone status, or verify **FRP bypass status (Google Factory Reset Protection)** to prevent locked device trade-ins.
* **TAC Identification**: Query our high-performance **TAC (Type Allocation Code)** catalog to match device model names, brands, and technical specs automatically from the official **TAC database**.
* **Strict TypeScript Support**: 100% strongly typed data models (`ImeiCheckResponse`) and Enums (`BlacklistStatus`). Zero `any` usage.
* **Modern Async/Await API**: Fully non-blocking, Promise-based I/O using high-performance `axios` underneath.
* **Dual Request Architecture**: 
  * **Instant Mode (`sync = true`)**: Executes blocking server-side polling in one method call—perfect for synchronous workflows.
  * **Queue Mode (`sync = false`)**: Returns queued order coordinates instantly, letting you poll asynchronously when needed.
* **Structured Exception Handling**: Maps backend HTTP statuses to specialized TypeScript error classes (e.g. credit exhaustion, validation checksum failures).
* **Local Sandbox Integration**: Effortless gateway routing to switch between local mock servers and production gateways.

---

## 📥 Installation

Install the package via **NPM**:

```bash
npm install imei-info
```

*(Works with Node.js >= 18.0.0, supporting both CommonJS and ES Module environments)*

---

## 🚀 Quick Start Guide

Generate your secure B2B API Token in your developer dashboard at **[dash.imei.info](https://dash.imei.info)**.

### Basic Integration Example (TypeScript / ES Module)

```typescript
import { 
  ImeiInfoClient, 
  ImeiAuthenticationError, 
  ImeiInsufficientCreditsError, 
  ImeiValidationError, 
  ImeiError 
} from "imei-info";

// Initialize the client with your secure Bearer Token
const apiKey = "YOUR_BEARER_API_KEY";
const client = new ImeiInfoClient(apiKey);

async function verifyDevice() {
  try {
    // Perform an instant synchronous lookup (Service ID 0 = Basic Check)
    const report = await client.checkImei("358742091234567", 0, true);
    
    console.log(`Device: ${report.brand} ${report.model}`);
    console.log(`Blacklist Status: ${report.blacklistStatus}`); // "CLEAN" or "BLACKLISTED"
    console.log(`Carrier Lock: ${report.carrierLock ? "LOCKED" : "UNLOCKED"}`);
    
    if (report.specifications) {
      console.log(`Hardware Specs: CPU ${report.specifications.cpu} | RAM ${report.specifications.ramGb}GB`);
    }
  } catch (error: any) {
    if (error instanceof ImeiAuthenticationError) {
      // Handle HTTP 401
      console.error("Authentication Failed: Verify your secure API Key.");
    } else if (error instanceof ImeiInsufficientCreditsError) {
      // Handle HTTP 402
      console.error("Billing Error: Low API credit balance. Top up on dash.imei.info.");
    } else if (error instanceof ImeiValidationError) {
      // Handle HTTP 422
      console.error(`Validation Error: Invalid format or checksum. Details: ${error.message}`);
    } else if (error instanceof ImeiError) {
      // Catch-all for network issues, server errors, or timeouts
      console.error(`IMEI.info SDK Error: ${error.message}`);
    }
  }
}

verifyDevice();
```

---

## 🧪 Free Sandbox Testing

Uster your software integration using our dedicated Sandbox test numbers without consuming paid API credits.

### 🎁 API Sandbox test IMEIs:
* `353541326469521` — Returns specs for an Apple iPhone 12 Pro Max (Status: `CLEAN`).
* `350545260771498` — Returns specs for a Samsung Galaxy S24 Ultra (Status: `CLEAN`).
* `355030794352540` — Returns specs with `BLACKLISTED` status (Google Pixel 8 Pro).
* Any other IMEI — Simulates a `Payment Required` credit exhaustion error (HTTP 402).

To query a local prototype mock server during integration testing, simply pass your local endpoint URL as the second argument to the constructor:

```typescript
const client = new ImeiInfoClient("test_token", "http://localhost:8000");
```

---

## 📈 Strategic Integration & Support

Need custom wholesale pricing, custom hardware specifications, webhooks, or enterprise high-volume feeds?

* **Documentation Portal**: [https://www.imei.info/api/imei/docs/](https://www.imei.info/api/imei/docs/)
* **Interactive OpenAPI Specs**: [https://dash.imei.info/swagger/](https://dash.imei.info/swagger/)
* **Developer Panel**: [dash.imei.info](https://dash.imei.info)
* **B2B Tech Support**: [api@imei.info](mailto:api@imei.info)

Licensed under the MIT License. Developed and maintained by the IMEI.info Team.
