import { CreateNewGameSessionData, CreateNewGameSessionVariables, ListTechnologiesData, CreateColonyData, CreateColonyVariables, GetColonyData, GetColonyVariables } from '../';
import { UseDataConnectQueryResult, useDataConnectQueryOptions, UseDataConnectMutationResult, useDataConnectMutationOptions} from '@tanstack-query-firebase/react/data-connect';
import { UseQueryResult, UseMutationResult} from '@tanstack/react-query';
import { DataConnect } from 'firebase/data-connect';
import { FirebaseError } from 'firebase/app';


export function useCreateNewGameSession(options?: useDataConnectMutationOptions<CreateNewGameSessionData, FirebaseError, CreateNewGameSessionVariables>): UseDataConnectMutationResult<CreateNewGameSessionData, CreateNewGameSessionVariables>;
export function useCreateNewGameSession(dc: DataConnect, options?: useDataConnectMutationOptions<CreateNewGameSessionData, FirebaseError, CreateNewGameSessionVariables>): UseDataConnectMutationResult<CreateNewGameSessionData, CreateNewGameSessionVariables>;

export function useListTechnologies(options?: useDataConnectQueryOptions<ListTechnologiesData>): UseDataConnectQueryResult<ListTechnologiesData, undefined>;
export function useListTechnologies(dc: DataConnect, options?: useDataConnectQueryOptions<ListTechnologiesData>): UseDataConnectQueryResult<ListTechnologiesData, undefined>;

export function useCreateColony(options?: useDataConnectMutationOptions<CreateColonyData, FirebaseError, CreateColonyVariables>): UseDataConnectMutationResult<CreateColonyData, CreateColonyVariables>;
export function useCreateColony(dc: DataConnect, options?: useDataConnectMutationOptions<CreateColonyData, FirebaseError, CreateColonyVariables>): UseDataConnectMutationResult<CreateColonyData, CreateColonyVariables>;

export function useGetColony(vars: GetColonyVariables, options?: useDataConnectQueryOptions<GetColonyData>): UseDataConnectQueryResult<GetColonyData, GetColonyVariables>;
export function useGetColony(dc: DataConnect, vars: GetColonyVariables, options?: useDataConnectQueryOptions<GetColonyData>): UseDataConnectQueryResult<GetColonyData, GetColonyVariables>;
