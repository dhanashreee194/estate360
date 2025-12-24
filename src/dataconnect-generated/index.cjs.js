const { queryRef, executeQuery, mutationRef, executeMutation, validateArgs } = require('firebase/data-connect');

const connectorConfig = {
  connector: 'example',
  service: 'raut-estates',
  location: 'asia-east1'
};
exports.connectorConfig = connectorConfig;

const createNewGameSessionRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'CreateNewGameSession', inputVars);
}
createNewGameSessionRef.operationName = 'CreateNewGameSession';
exports.createNewGameSessionRef = createNewGameSessionRef;

exports.createNewGameSession = function createNewGameSession(dcOrVars, vars) {
  return executeMutation(createNewGameSessionRef(dcOrVars, vars));
};

const listTechnologiesRef = (dc) => {
  const { dc: dcInstance} = validateArgs(connectorConfig, dc, undefined);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'ListTechnologies');
}
listTechnologiesRef.operationName = 'ListTechnologies';
exports.listTechnologiesRef = listTechnologiesRef;

exports.listTechnologies = function listTechnologies(dc) {
  return executeQuery(listTechnologiesRef(dc));
};

const createColonyRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'CreateColony', inputVars);
}
createColonyRef.operationName = 'CreateColony';
exports.createColonyRef = createColonyRef;

exports.createColony = function createColony(dcOrVars, vars) {
  return executeMutation(createColonyRef(dcOrVars, vars));
};

const getColonyRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'GetColony', inputVars);
}
getColonyRef.operationName = 'GetColony';
exports.getColonyRef = getColonyRef;

exports.getColony = function getColony(dcOrVars, vars) {
  return executeQuery(getColonyRef(dcOrVars, vars));
};
