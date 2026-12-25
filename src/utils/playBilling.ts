/**
 * Google Play Billing adapter for PWAs packaged as Trusted Web Activities (TWA)
 * using the W3C Digital Goods API + Payment Request API.
 *
 * No secret keys are stored client-side; purchases are handled natively by
 * Google Play when launched from the Play Store TWA shell.
 */

const PLAY_BILLING_METHOD = 'https://play.google.com/billing';

interface DigitalGoodsService {
  getDetails(itemIds: string[]): Promise<Array<{ itemId: string; title: string; price: { currency: string; value: string } }>>;
  listPurchases(): Promise<Array<{ itemId: string; purchaseToken: string }>>;
  consume(purchaseToken: string): Promise<void>;
}

declare global {
  interface Window {
    getDigitalGoodsService?: (serviceProvider: string) => Promise<DigitalGoodsService>;
  }
}

export function isPlayBillingSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.getDigitalGoodsService === 'function';
}

export async function checkPlayBillingEntitlement(sku: string): Promise<boolean> {
  if (!sku.trim() || !isPlayBillingSupported()) return false;
  try {
    const service = await window.getDigitalGoodsService!(PLAY_BILLING_METHOD);
    const purchases = await service.listPurchases();
    return purchases.some((p) => p.itemId === sku.trim());
  } catch {
    return false;
  }
}

export interface PlayPurchaseResult {
  ok: boolean;
  reason?: 'unavailable' | 'cancelled' | 'error';
  message?: string;
}

export async function purchaseViaPlayBilling(sku: string): Promise<PlayPurchaseResult> {
  const cleanSku = sku.trim();
  if (!cleanSku) {
    return {
      ok: false,
      reason: 'unavailable',
      message: 'Falta configurar el SKU de Google Play en el estudio.',
    };
  }

  if (!isPlayBillingSupported() || typeof PaymentRequest === 'undefined') {
    return {
      ok: false,
      reason: 'unavailable',
      message:
        'Google Play Billing se activa automáticamente cuando el libro se instala desde Google Play (TWA). En navegador web usa el código de acceso.',
    };
  }

  try {
    const service = await window.getDigitalGoodsService!(PLAY_BILLING_METHOD);
    // Verify SKU exists in Play Console catalog
    await service.getDetails([cleanSku]);

    const paymentMethods: PaymentMethodData[] = [
      {
        supportedMethods: PLAY_BILLING_METHOD,
        data: { sku: cleanSku },
      },
    ];

    const paymentDetails: PaymentDetailsInit = {
      total: {
        label: 'Edición completa',
        amount: { currency: 'USD', value: '0.00' },
      },
    };

    const request = new PaymentRequest(paymentMethods, paymentDetails);
    const response = await request.show();
    const { purchaseToken } = (response.details ?? {}) as { purchaseToken?: string };

    if (!purchaseToken) {
      await response.complete('fail');
      return {
        ok: false,
        reason: 'error',
        message: 'Google Play no devolvió token de compra.',
      };
    }

    await response.complete('success');
    return { ok: true };
  } catch (err) {
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    return {
      ok: false,
      reason: isAbort ? 'cancelled' : 'error',
      message: isAbort
        ? 'Compra cancelada.'
        : 'No fue posible iniciar Google Play Billing en este dispositivo.',
    };
  }
}
