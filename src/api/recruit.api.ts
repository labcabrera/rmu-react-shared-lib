import { AuthContextProps } from 'react-oidc-context';
import { apiStrategicGameUrl } from '../config/config.service';
import callApi from './api';
import { Recruit } from './recruit.dto';

/** The recruits of a faction, oldest first (workspace spec 116). */
export async function fetchRecruits(factionId: string, auth: AuthContextProps): Promise<Recruit[]> {
  return await callApi(auth, `${apiStrategicGameUrl}/factions/${factionId}/recruits`, { method: 'GET' });
}

/** Buys a recruit with the gold of the faction: the server rolls its stats. */
export async function createRecruit(
  factionId: string,
  raceId: string,
  level: number,
  auth: AuthContextProps
): Promise<Recruit> {
  return await callApi(auth, `${apiStrategicGameUrl}/factions/${factionId}/recruits`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ raceId, level }),
  });
}

/** Rolls the ten stats of a recruit again, for the gold the game sets. */
export async function rerollRecruit(recruitId: string, auth: AuthContextProps): Promise<Recruit> {
  return await callApi(auth, `${apiStrategicGameUrl}/recruits/${recruitId}/reroll`, { method: 'POST' });
}

/** Discards a recruit; its gold is not given back. */
export async function discardRecruit(recruitId: string, auth: AuthContextProps): Promise<void> {
  await callApi(auth, `${apiStrategicGameUrl}/recruits/${recruitId}`, { method: 'DELETE' });
}
