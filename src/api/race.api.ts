import { AuthContextProps } from 'react-oidc-context';
import { apiCoreUrl } from '../config/config.service';
import callApi, { Page } from './api';
import { AddRaceTraitDto, CopyRaceDto, CreateRaceDto, Race, RaceSkillBonus, UpdateRaceDto } from './race.dto';

export async function fetchRace(raceId: string, auth: AuthContextProps): Promise<Race> {
  const url = `${apiCoreUrl}/races/${raceId}`;
  return await callApi(auth, url, { method: 'GET' });
}

export async function fetchRaces(
  rsql: string,
  page: number,
  size: number,
  auth: AuthContextProps
): Promise<Page<Race>> {
  const url = `${apiCoreUrl}/races?q=${rsql}&page=${page}&size=${size}`;
  return await callApi(auth, url, { method: 'GET' });
}

export async function createRace(data: CreateRaceDto, auth: AuthContextProps): Promise<Race> {
  const url = `${apiCoreUrl}/races`;
  return await callApi(auth, url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

/** Copies a race into a realm the user can change, with all its data (spec 074); answers the new race. */
export async function copyRace(raceId: string, data: CopyRaceDto, auth: AuthContextProps): Promise<Race> {
  const url = `${apiCoreUrl}/races/${raceId}/copy`;
  return await callApi(auth, url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

export async function updateRace(raceId: string, data: UpdateRaceDto, auth: AuthContextProps): Promise<Race> {
  const url = `${apiCoreUrl}/races/${raceId}`;
  return await callApi(auth, url, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

/** Sets or removes (null) the gold a warband pays for the race per level (spec 116). */
export async function updateRaceWarbandCosts(
  race: Pick<Race, 'id' | 'version'>,
  warbandCosts: number[] | null,
  auth: AuthContextProps
): Promise<Race> {
  const url = `${apiCoreUrl}/races/${race.id}`;
  return await callApi(auth, url, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ version: race.version, warbandCosts }),
  });
}

export async function deleteRace(raceId: string, auth: AuthContextProps): Promise<void> {
  const url = `${apiCoreUrl}/races/${raceId}`;
  return await callApi(auth, url, { method: 'DELETE' });
}

export async function addRaceTrait(raceId: string, dto: AddRaceTraitDto, auth: AuthContextProps): Promise<Race> {
  const url = `${apiCoreUrl}/races/${raceId}/traits`;
  return await callApi(auth, url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });
}

export async function deleteRaceTrait(raceId: string, traitId: string, auth: AuthContextProps): Promise<Race> {
  const url = `${apiCoreUrl}/races/${raceId}/traits/${traitId}`;
  return await callApi(auth, url, { method: 'DELETE' });
}

export async function addRaceSkillBonus(raceId: string, dto: RaceSkillBonus, auth: AuthContextProps): Promise<Race> {
  const url = `${apiCoreUrl}/races/${raceId}/skill-bonuses`;
  return await callApi(auth, url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dto),
  });
}

export async function deleteRaceSkillBonus(
  raceId: string,
  skillId: string,
  specialization: string | null,
  auth: AuthContextProps
): Promise<Race> {
  const url = `${apiCoreUrl}/races/${raceId}/skill-bonuses/${skillId}${specialization ? `?specialization=${encodeURIComponent(specialization)}` : ''}`;
  return await callApi(auth, url, { method: 'DELETE' });
}
