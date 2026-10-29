import * as migration_20261029_040346_initial from './20261029_040346_initial';

export const migrations = [
  {
    up: migration_20261029_040346_initial.up,
    down: migration_20261029_040346_initial.down,
    name: '20261029_040346_initial'
  },
];
