import * as migration_20261102_081314_initial from './20261102_081314_initial';

export const migrations = [
  {
    up: migration_20261102_081314_initial.up,
    down: migration_20261102_081314_initial.down,
    name: '20261102_081314_initial'
  },
];
