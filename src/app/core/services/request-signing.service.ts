// src/app/core/services/request-signing.service.ts
import { Injectable } from '@angular/core';
import { environment } from '@env/environment';

/**
 * HMAC-SHA256 request signing service.
 *
 * Produces byte-identical signatures to Django's verify_signature():
 *   message  = f"{timestamp}.{json.dumps(body, sort_keys=True, separators=(',', ':'))}"
 *   signature = hmac.new(secret, message, sha256).hexdigest()
 *
 * FIX: Added comprehensive error handling and validation.
 *      Added support for undefined body (treated as empty object for signing).
 */
@Injectable({ providedIn: 'root' })
export class RequestSigningService {
  private readonly secret = environment.signingSecret;
  private keyPromise: Promise<CryptoKey> | null = null;

  constructor() {
    // Validate that we have a signing secret
    if (!this.secret || this.secret.length < 16) {
      console.error('[RequestSigningService] WARNING: Signing secret is missing or too short (< 16 chars)');
    }
  }

  /** Signs a payload. Returns signature and timestamp headers. */
  async signPayload(
    payload: Record<string, unknown> | undefined,
  ): Promise<{ signature: string; timestamp: string }> {
    // FIX: Treat undefined/null payload as empty object for signing consistency
    const bodyToSign = payload ?? {};
    
    const timestamp = Math.floor(Date.now() / 1000).toString();
    
    try {
      const serializedBody = this.pythonJsonDumps(bodyToSign);
      const message = `${timestamp}.${serializedBody}`;

      const key = await this.getKey();
      const sigBuffer = await crypto.subtle.sign(
        'HMAC',
        key,
        new TextEncoder().encode(message),
      );

      return {
        signature: this.bufferToHex(sigBuffer),
        timestamp,
      };
    } catch (error) {
      // FIX: Provide detailed error context
      console.error('[RequestSigningService] Signing failed:', error);
      if (error instanceof Error) {
        throw new Error(`Failed to sign request: ${error.message}`);
      }
      throw new Error('Failed to sign request: Unknown error');
    }
  }

  // ── Private helpers ─────────────────────────────────────────────────────────

  /**
   * Returns the cached CryptoKey, importing it on first call.
   * The key never changes for a given secret, so caching is safe.
   */
  private getKey(): Promise<CryptoKey> {
    if (!this.keyPromise) {
      if (!this.secret) {
        return Promise.reject(new Error('Signing secret not configured'));
      }
      
      this.keyPromise = crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(this.secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign'],
      ).catch(err => {
        this.keyPromise = null; // Reset so we can retry
        throw new Error(`Crypto key import failed: ${err.message}`);
      });
    }
    return this.keyPromise;
  }

  /**
   * Serializes exactly like Python's:
   *   json.dumps(obj, sort_keys=True, separators=(',', ':'))
   *
   * Rules:
   *   - Object keys sorted alphabetically (recursively)
   *   - No spaces after separators
   *   - Whole numbers serialized as integers (no trailing .0)
   *   - undefined/null values skipped (Python skips None at serializer level)
   *   - Empty objects serialize as '{}'
   */
  private pythonJsonDumps(obj: unknown): string {
    if (obj === null || obj === undefined) return 'null';
    if (typeof obj === 'boolean') return obj ? 'true' : 'false';

    if (typeof obj === 'number') {
      if (!Number.isFinite(obj)) {
        throw new Error('Cannot sign non-finite numbers (Infinity / NaN)');
      }
      return Number.isInteger(obj) ? String(obj | 0) : String(obj);
    }

    if (typeof obj === 'string') {
      return JSON.stringify(obj); // handles escaping correctly
    }

    if (Array.isArray(obj)) {
      return '[' + obj.map(i => this.pythonJsonDumps(i)).join(',') + ']';
    }

    if (typeof obj === 'object') {
      const pairs = Object.keys(obj as object)
        .sort()
        .filter(k => {
          const v = (obj as Record<string, unknown>)[k];
          return v !== undefined; // Skip undefined values
        })
        .map(k => {
          const v = (obj as Record<string, unknown>)[k];
          return `${JSON.stringify(k)}:${this.pythonJsonDumps(v)}`;
        });
      return '{' + pairs.join(',') + '}';
    }

    throw new Error(`Unsupported type for JSON serialization: ${typeof obj}`);
  }

  private bufferToHex(buffer: ArrayBuffer): string {
    return Array.from(new Uint8Array(buffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }
}