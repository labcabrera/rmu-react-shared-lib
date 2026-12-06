import type { AuthContextProps } from 'react-oidc-context';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { deleteActor, deleteTacticalGameFaction } from './tactical-game.api';

const auth = { isAuthenticated: true, user: { access_token: 'token' } } as unknown as AuthContextProps;

const mockFetch = () => {
  const fetchMock = vi.fn().mockImplementation(async () => new Response(JSON.stringify({ id: 'g1' }), { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('tactical game api', () => {
  it('removes an actor naming it in the query, without a body', async () => {
    const fetchMock = mockFetch();
    await deleteActor('g1', 'actor 1', auth);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe('DELETE');
    expect(init.body).toBeUndefined();
    expect(String(url)).toMatch(/\/tactical-games\/g1\/actors\?actors=actor\+1$/);
  });

  it('removes a faction naming it in the query, without a body', async () => {
    const fetchMock = mockFetch();
    await deleteTacticalGameFaction('g1', 'environment', auth);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe('DELETE');
    expect(init.body).toBeUndefined();
    expect(String(url)).toMatch(/\/tactical-games\/g1\/factions\?factions=environment$/);
  });
});
