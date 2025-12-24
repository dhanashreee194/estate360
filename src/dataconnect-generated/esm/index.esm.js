import { queryRef, executeQuery, mutationRef, executeMutation, validateArgs } from 'firebase/data-connect';

export const connectorConfig = {
  connector: 'example',
  service: 'raut-estates',
  location: 'asia-east1'
};

export const createNewGameSessionRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'CreateNewGameSession', inputVars);
}
createNewGameSessionRef.operationName = 'CreateNewGameSession';

export function createNewGameSession(dcOrVars, vars) {
  return executeMutation(createNewGameSessionRef(dcOrVars, vars));
}

export const listTechnologiesRef = (dc) => {
  const { dc: dcInstance} = validateArgs(connectorConfig, dc, undefined);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'ListTechnologies');
}
listTechnologiesRef.operationName = 'ListTechnologies';

export function listTechnologies(dc) {
  return executeQuery(listTechnologiesRef(dc));
}

export const createColonyRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'CreateColony', inputVars);
}
createColonyRef.operationName = 'CreateColony';

export function createColony(dcOrVars, vars) {
  return executeMutation(createColonyRef(dcOrVars, vars));
}

export const getColonyRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'GetColony', inputVars);
}
getColonyRef.operationName = 'GetColony';

export function getColony(dcOrVars, vars) {
  return executeQuery(getColonyRef(dcOrVars, vars));
}

