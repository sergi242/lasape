import { config } from './config.ts';

export type MomoStatus = 'pending' | 'successful' | 'failed';
export interface Momo {
  requestToPay(reference: string, phone: string, amount: number, orderId: number): Promise<void>;
  status(reference: string): Promise<MomoStatus>;
}

// Simulation : un numéro finissant par 0000 échoue, les autres réussissent.
function mockMomo(): Momo {
  const phones = new Map<string, string>();
  return {
    async requestToPay(reference, phone) {
      phones.set(reference, phone);
    },
    async status(reference) {
      const phone = phones.get(reference);
      if (!phone) return 'failed';
      return phone.endsWith('0000') ? 'failed' : 'successful';
    },
  };
}

function mtnMomo(): Momo {
  const m = config.momo;
  for (const [k, v] of Object.entries({ MOMO_SUBSCRIPTION_KEY: m.subscriptionKey, MOMO_API_USER: m.apiUser, MOMO_API_KEY: m.apiKey }))
    if (!v) throw new Error(`${k} requis quand MOMO_MODE=mtn`);

  let token = { value: '', expires: 0 };
  async function bearer() {
    if (Date.now() < token.expires) return token.value;
    const res = await fetch(`${m.baseUrl}/collection/token/`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${m.apiUser}:${m.apiKey}`).toString('base64')}`,
        'Ocp-Apim-Subscription-Key': m.subscriptionKey,
      },
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`MoMo token: ${res.status}`);
    const body = (await res.json()) as { access_token: string; expires_in: number };
    token = { value: body.access_token, expires: Date.now() + (body.expires_in - 60) * 1000 };
    return token.value;
  }
  const headers = async () => ({
    Authorization: `Bearer ${await bearer()}`,
    'Ocp-Apim-Subscription-Key': m.subscriptionKey,
    'X-Target-Environment': m.targetEnv,
  });

  return {
    async requestToPay(reference, phone, amount, orderId) {
      const res = await fetch(`${m.baseUrl}/collection/v1_0/requesttopay`, {
        method: 'POST',
        headers: { ...(await headers()), 'X-Reference-Id': reference, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: String(amount),
          currency: m.currency,
          externalId: String(orderId),
          payer: { partyIdType: 'MSISDN', partyId: phone.replace(/\D/g, '') },
          payerMessage: `Commande ${orderId}`,
          payeeNote: `Commande ${orderId}`,
        }),
        signal: AbortSignal.timeout(15_000),
      });
      if (res.status !== 202) throw new Error(`MoMo requesttopay: ${res.status}`);
    },
    async status(reference) {
      const res = await fetch(`${m.baseUrl}/collection/v1_0/requesttopay/${reference}`, {
        headers: await headers(),
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new Error(`MoMo status: ${res.status}`);
      const { status } = (await res.json()) as { status: string };
      return status === 'SUCCESSFUL' ? 'successful' : status === 'PENDING' ? 'pending' : 'failed';
    },
  };
}

export const momo: Momo = config.momo.mode === 'mtn' ? mtnMomo() : mockMomo();
