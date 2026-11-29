import { api, ApiError, tokenStore } from '../services/api';

afterEach(() => {
  vi.restoreAllMocks();
  tokenStore.clear();
});

describe('api client', () => {
  it('sends the bearer token and parses JSON', async () => {
    tokenStore.set('abc');
    const spy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    await expect(api.get('/health')).resolves.toEqual({ ok: true });
    const init = spy.mock.calls[0][1] as RequestInit;
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer abc');
  });

  it('turns server errors into ApiError with the server message', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({ message: 'Nope' }), { status: 403 }));
    await expect(api.get('/x')).rejects.toMatchObject({ status: 403, message: 'Nope' });
  });

  it('reports a friendly message when the network is down', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    const err = await api.get('/x').catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.message).toMatch(/Cannot reach the server/);
  });
});
