# Generated TypeScript README
This README will guide you through the process of using the generated JavaScript SDK package for the connector `example`. It will also provide examples on how to use your generated SDK to call your Data Connect queries and mutations.

**If you're looking for the `React README`, you can find it at [`dataconnect-generated/react/README.md`](./react/README.md)**

***NOTE:** This README is generated alongside the generated SDK. If you make changes to this file, they will be overwritten when the SDK is regenerated.*

# Table of Contents
- [**Overview**](#generated-javascript-readme)
- [**Accessing the connector**](#accessing-the-connector)
  - [*Connecting to the local Emulator*](#connecting-to-the-local-emulator)
- [**Queries**](#queries)
  - [*ListTechnologies*](#listtechnologies)
  - [*GetColony*](#getcolony)
- [**Mutations**](#mutations)
  - [*CreateNewGameSession*](#createnewgamesession)
  - [*CreateColony*](#createcolony)

# Accessing the connector
A connector is a collection of Queries and Mutations. One SDK is generated for each connector - this SDK is generated for the connector `example`. You can find more information about connectors in the [Data Connect documentation](https://firebase.google.com/docs/data-connect#how-does).

You can use this generated SDK by importing from the package `@dataconnect/generated` as shown below. Both CommonJS and ESM imports are supported.

You can also follow the instructions from the [Data Connect documentation](https://firebase.google.com/docs/data-connect/web-sdk#set-client).

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig } from '@dataconnect/generated';

const dataConnect = getDataConnect(connectorConfig);
```

## Connecting to the local Emulator
By default, the connector will connect to the production service.

To connect to the emulator, you can use the following code.
You can also follow the emulator instructions from the [Data Connect documentation](https://firebase.google.com/docs/data-connect/web-sdk#instrument-clients).

```typescript
import { connectDataConnectEmulator, getDataConnect } from 'firebase/data-connect';
import { connectorConfig } from '@dataconnect/generated';

const dataConnect = getDataConnect(connectorConfig);
connectDataConnectEmulator(dataConnect, 'localhost', 9399);
```

After it's initialized, you can call your Data Connect [queries](#queries) and [mutations](#mutations) from your generated SDK.

# Queries

There are two ways to execute a Data Connect Query using the generated Web SDK:
- Using a Query Reference function, which returns a `QueryRef`
  - The `QueryRef` can be used as an argument to `executeQuery()`, which will execute the Query and return a `QueryPromise`
- Using an action shortcut function, which returns a `QueryPromise`
  - Calling the action shortcut function will execute the Query and return a `QueryPromise`

The following is true for both the action shortcut function and the `QueryRef` function:
- The `QueryPromise` returned will resolve to the result of the Query once it has finished executing
- If the Query accepts arguments, both the action shortcut function and the `QueryRef` function accept a single argument: an object that contains all the required variables (and the optional variables) for the Query
- Both functions can be called with or without passing in a `DataConnect` instance as an argument. If no `DataConnect` argument is passed in, then the generated SDK will call `getDataConnect(connectorConfig)` behind the scenes for you.

Below are examples of how to use the `example` connector's generated functions to execute each query. You can also follow the examples from the [Data Connect documentation](https://firebase.google.com/docs/data-connect/web-sdk#using-queries).

## ListTechnologies
You can execute the `ListTechnologies` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listTechnologies(): QueryPromise<ListTechnologiesData, undefined>;

interface ListTechnologiesRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListTechnologiesData, undefined>;
}
export const listTechnologiesRef: ListTechnologiesRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listTechnologies(dc: DataConnect): QueryPromise<ListTechnologiesData, undefined>;

interface ListTechnologiesRef {
  ...
  (dc: DataConnect): QueryRef<ListTechnologiesData, undefined>;
}
export const listTechnologiesRef: ListTechnologiesRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listTechnologiesRef:
```typescript
const name = listTechnologiesRef.operationName;
console.log(name);
```

### Variables
The `ListTechnologies` query has no variables.
### Return Type
Recall that executing the `ListTechnologies` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListTechnologiesData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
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
```
### Using `ListTechnologies`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listTechnologies } from '@dataconnect/generated';


// Call the `listTechnologies()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listTechnologies();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listTechnologies(dataConnect);

console.log(data.technologies);

// Or, you can use the `Promise` API.
listTechnologies().then((response) => {
  const data = response.data;
  console.log(data.technologies);
});
```

### Using `ListTechnologies`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listTechnologiesRef } from '@dataconnect/generated';


// Call the `listTechnologiesRef()` function to get a reference to the query.
const ref = listTechnologiesRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listTechnologiesRef(dataConnect);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.technologies);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.technologies);
});
```

## GetColony
You can execute the `GetColony` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
getColony(vars: GetColonyVariables): QueryPromise<GetColonyData, GetColonyVariables>;

interface GetColonyRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetColonyVariables): QueryRef<GetColonyData, GetColonyVariables>;
}
export const getColonyRef: GetColonyRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
getColony(dc: DataConnect, vars: GetColonyVariables): QueryPromise<GetColonyData, GetColonyVariables>;

interface GetColonyRef {
  ...
  (dc: DataConnect, vars: GetColonyVariables): QueryRef<GetColonyData, GetColonyVariables>;
}
export const getColonyRef: GetColonyRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the getColonyRef:
```typescript
const name = getColonyRef.operationName;
console.log(name);
```

### Variables
The `GetColony` query requires an argument of type `GetColonyVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface GetColonyVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `GetColony` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `GetColonyData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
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
```
### Using `GetColony`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, getColony, GetColonyVariables } from '@dataconnect/generated';

// The `GetColony` query requires an argument of type `GetColonyVariables`:
const getColonyVars: GetColonyVariables = {
  id: ..., 
};

// Call the `getColony()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await getColony(getColonyVars);
// Variables can be defined inline as well.
const { data } = await getColony({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await getColony(dataConnect, getColonyVars);

console.log(data.colony);

// Or, you can use the `Promise` API.
getColony(getColonyVars).then((response) => {
  const data = response.data;
  console.log(data.colony);
});
```

### Using `GetColony`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, getColonyRef, GetColonyVariables } from '@dataconnect/generated';

// The `GetColony` query requires an argument of type `GetColonyVariables`:
const getColonyVars: GetColonyVariables = {
  id: ..., 
};

// Call the `getColonyRef()` function to get a reference to the query.
const ref = getColonyRef(getColonyVars);
// Variables can be defined inline as well.
const ref = getColonyRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = getColonyRef(dataConnect, getColonyVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.colony);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.colony);
});
```

# Mutations

There are two ways to execute a Data Connect Mutation using the generated Web SDK:
- Using a Mutation Reference function, which returns a `MutationRef`
  - The `MutationRef` can be used as an argument to `executeMutation()`, which will execute the Mutation and return a `MutationPromise`
- Using an action shortcut function, which returns a `MutationPromise`
  - Calling the action shortcut function will execute the Mutation and return a `MutationPromise`

The following is true for both the action shortcut function and the `MutationRef` function:
- The `MutationPromise` returned will resolve to the result of the Mutation once it has finished executing
- If the Mutation accepts arguments, both the action shortcut function and the `MutationRef` function accept a single argument: an object that contains all the required variables (and the optional variables) for the Mutation
- Both functions can be called with or without passing in a `DataConnect` instance as an argument. If no `DataConnect` argument is passed in, then the generated SDK will call `getDataConnect(connectorConfig)` behind the scenes for you.

Below are examples of how to use the `example` connector's generated functions to execute each mutation. You can also follow the examples from the [Data Connect documentation](https://firebase.google.com/docs/data-connect/web-sdk#using-mutations).

## CreateNewGameSession
You can execute the `CreateNewGameSession` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createNewGameSession(vars: CreateNewGameSessionVariables): MutationPromise<CreateNewGameSessionData, CreateNewGameSessionVariables>;

interface CreateNewGameSessionRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateNewGameSessionVariables): MutationRef<CreateNewGameSessionData, CreateNewGameSessionVariables>;
}
export const createNewGameSessionRef: CreateNewGameSessionRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createNewGameSession(dc: DataConnect, vars: CreateNewGameSessionVariables): MutationPromise<CreateNewGameSessionData, CreateNewGameSessionVariables>;

interface CreateNewGameSessionRef {
  ...
  (dc: DataConnect, vars: CreateNewGameSessionVariables): MutationRef<CreateNewGameSessionData, CreateNewGameSessionVariables>;
}
export const createNewGameSessionRef: CreateNewGameSessionRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createNewGameSessionRef:
```typescript
const name = createNewGameSessionRef.operationName;
console.log(name);
```

### Variables
The `CreateNewGameSession` mutation requires an argument of type `CreateNewGameSessionVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreateNewGameSessionVariables {
  playerId: UUIDString;
  name: string;
  difficulty: string;
}
```
### Return Type
Recall that executing the `CreateNewGameSession` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreateNewGameSessionData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreateNewGameSessionData {
  gameSession_insert: GameSession_Key;
}
```
### Using `CreateNewGameSession`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createNewGameSession, CreateNewGameSessionVariables } from '@dataconnect/generated';

// The `CreateNewGameSession` mutation requires an argument of type `CreateNewGameSessionVariables`:
const createNewGameSessionVars: CreateNewGameSessionVariables = {
  playerId: ..., 
  name: ..., 
  difficulty: ..., 
};

// Call the `createNewGameSession()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createNewGameSession(createNewGameSessionVars);
// Variables can be defined inline as well.
const { data } = await createNewGameSession({ playerId: ..., name: ..., difficulty: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createNewGameSession(dataConnect, createNewGameSessionVars);

console.log(data.gameSession_insert);

// Or, you can use the `Promise` API.
createNewGameSession(createNewGameSessionVars).then((response) => {
  const data = response.data;
  console.log(data.gameSession_insert);
});
```

### Using `CreateNewGameSession`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createNewGameSessionRef, CreateNewGameSessionVariables } from '@dataconnect/generated';

// The `CreateNewGameSession` mutation requires an argument of type `CreateNewGameSessionVariables`:
const createNewGameSessionVars: CreateNewGameSessionVariables = {
  playerId: ..., 
  name: ..., 
  difficulty: ..., 
};

// Call the `createNewGameSessionRef()` function to get a reference to the mutation.
const ref = createNewGameSessionRef(createNewGameSessionVars);
// Variables can be defined inline as well.
const ref = createNewGameSessionRef({ playerId: ..., name: ..., difficulty: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createNewGameSessionRef(dataConnect, createNewGameSessionVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.gameSession_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.gameSession_insert);
});
```

## CreateColony
You can execute the `CreateColony` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createColony(vars: CreateColonyVariables): MutationPromise<CreateColonyData, CreateColonyVariables>;

interface CreateColonyRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateColonyVariables): MutationRef<CreateColonyData, CreateColonyVariables>;
}
export const createColonyRef: CreateColonyRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createColony(dc: DataConnect, vars: CreateColonyVariables): MutationPromise<CreateColonyData, CreateColonyVariables>;

interface CreateColonyRef {
  ...
  (dc: DataConnect, vars: CreateColonyVariables): MutationRef<CreateColonyData, CreateColonyVariables>;
}
export const createColonyRef: CreateColonyRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createColonyRef:
```typescript
const name = createColonyRef.operationName;
console.log(name);
```

### Variables
The `CreateColony` mutation requires an argument of type `CreateColonyVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreateColonyVariables {
  gameSessionId: UUIDString;
  playerId: UUIDString;
  name: string;
  xCoordinate: number;
  yCoordinate: number;
}
```
### Return Type
Recall that executing the `CreateColony` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreateColonyData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreateColonyData {
  colony_insert: Colony_Key;
}
```
### Using `CreateColony`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createColony, CreateColonyVariables } from '@dataconnect/generated';

// The `CreateColony` mutation requires an argument of type `CreateColonyVariables`:
const createColonyVars: CreateColonyVariables = {
  gameSessionId: ..., 
  playerId: ..., 
  name: ..., 
  xCoordinate: ..., 
  yCoordinate: ..., 
};

// Call the `createColony()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createColony(createColonyVars);
// Variables can be defined inline as well.
const { data } = await createColony({ gameSessionId: ..., playerId: ..., name: ..., xCoordinate: ..., yCoordinate: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createColony(dataConnect, createColonyVars);

console.log(data.colony_insert);

// Or, you can use the `Promise` API.
createColony(createColonyVars).then((response) => {
  const data = response.data;
  console.log(data.colony_insert);
});
```

### Using `CreateColony`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createColonyRef, CreateColonyVariables } from '@dataconnect/generated';

// The `CreateColony` mutation requires an argument of type `CreateColonyVariables`:
const createColonyVars: CreateColonyVariables = {
  gameSessionId: ..., 
  playerId: ..., 
  name: ..., 
  xCoordinate: ..., 
  yCoordinate: ..., 
};

// Call the `createColonyRef()` function to get a reference to the mutation.
const ref = createColonyRef(createColonyVars);
// Variables can be defined inline as well.
const ref = createColonyRef({ gameSessionId: ..., playerId: ..., name: ..., xCoordinate: ..., yCoordinate: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createColonyRef(dataConnect, createColonyVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.colony_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.colony_insert);
});
```

