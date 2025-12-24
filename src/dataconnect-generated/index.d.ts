import { ConnectorConfig, DataConnect, QueryRef, QueryPromise, MutationRef, MutationPromise } from 'firebase/data-connect';

export const connectorConfig: ConnectorConfig;

export type TimestampString = string;
export type UUIDString = string;
export type Int64String = string;
export type DateString = string;




export interface Building_Key {
  id: UUIDString;
  __typename?: 'Building_Key';
}

export interface ColonyResource_Key {
  colonyId: UUIDString;
  resourceId: UUIDString;
  __typename?: 'ColonyResource_Key';
}

export interface Colony_Key {
  id: UUIDString;
  __typename?: 'Colony_Key';
}

export interface CreateColonyData {
  colony_insert: Colony_Key;
}

export interface CreateColonyVariables {
  gameSessionId: UUIDString;
  playerId: UUIDString;
  name: string;
  xCoordinate: number;
  yCoordinate: number;
}

export interface CreateNewGameSessionData {
  gameSession_insert: GameSession_Key;
}

export interface CreateNewGameSessionVariables {
  playerId: UUIDString;
  name: string;
  difficulty: string;
}

export interface Faction_Key {
  id: UUIDString;
  __typename?: 'Faction_Key';
}

export interface GameSessionTechnology_Key {
  gameSessionId: UUIDString;
  technologyId: UUIDString;
  __typename?: 'GameSessionTechnology_Key';
}

export interface GameSession_Key {
  id: UUIDString;
  __typename?: 'GameSession_Key';
}

export interface GetColonyData {
  colony?: {
    id: UUIDString;
    name: string;
    population: number;
    xCoordinate: number;
    yCoordinate: number;
    buildings_on_colony: ({
      id: UUIDString;
      name: string;
      type: string;
      upgradeLevel?: number | null;
    } & Building_Key)[];
      colonyResources_on_colony: ({
        resource: {
          name: string;
          type: string;
          baseValue?: number | null;
        };
          quantity: number;
      })[];
  } & Colony_Key;
}

export interface GetColonyVariables {
  id: UUIDString;
}

export interface ListTechnologiesData {
  technologies: ({
    id: UUIDString;
    name: string;
    description?: string | null;
    researchCost: number;
    researchTime: number;
    unlocksBuildingType?: string | null;
    unlocksUnitType?: string | null;
  } & Technology_Key)[];
}

export interface Player_Key {
  id: UUIDString;
  __typename?: 'Player_Key';
}

export interface Resource_Key {
  id: UUIDString;
  __typename?: 'Resource_Key';
}

export interface Technology_Key {
  id: UUIDString;
  __typename?: 'Technology_Key';
}

interface CreateNewGameSessionRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateNewGameSessionVariables): MutationRef<CreateNewGameSessionData, CreateNewGameSessionVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateNewGameSessionVariables): MutationRef<CreateNewGameSessionData, CreateNewGameSessionVariables>;
  operationName: string;
}
export const createNewGameSessionRef: CreateNewGameSessionRef;

export function createNewGameSession(vars: CreateNewGameSessionVariables): MutationPromise<CreateNewGameSessionData, CreateNewGameSessionVariables>;
export function createNewGameSession(dc: DataConnect, vars: CreateNewGameSessionVariables): MutationPromise<CreateNewGameSessionData, CreateNewGameSessionVariables>;

interface ListTechnologiesRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListTechnologiesData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListTechnologiesData, undefined>;
  operationName: string;
}
export const listTechnologiesRef: ListTechnologiesRef;

export function listTechnologies(): QueryPromise<ListTechnologiesData, undefined>;
export function listTechnologies(dc: DataConnect): QueryPromise<ListTechnologiesData, undefined>;

interface CreateColonyRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateColonyVariables): MutationRef<CreateColonyData, CreateColonyVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: CreateColonyVariables): MutationRef<CreateColonyData, CreateColonyVariables>;
  operationName: string;
}
export const createColonyRef: CreateColonyRef;

export function createColony(vars: CreateColonyVariables): MutationPromise<CreateColonyData, CreateColonyVariables>;
export function createColony(dc: DataConnect, vars: CreateColonyVariables): MutationPromise<CreateColonyData, CreateColonyVariables>;

interface GetColonyRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetColonyVariables): QueryRef<GetColonyData, GetColonyVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: GetColonyVariables): QueryRef<GetColonyData, GetColonyVariables>;
  operationName: string;
}
export const getColonyRef: GetColonyRef;

export function getColony(vars: GetColonyVariables): QueryPromise<GetColonyData, GetColonyVariables>;
export function getColony(dc: DataConnect, vars: GetColonyVariables): QueryPromise<GetColonyData, GetColonyVariables>;

