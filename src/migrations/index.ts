import * as migration_20261029_040346_initial from './20261029_040346_initial';
import * as migration_20261031_034818_add_access_code from './20261031_034818_add_access_code';

export const migrations = [
  {
    up: migration_20261029_040346_initial.up,
    down: migration_20261029_040346_initial.down,
    name: '20261029_040346_initial',
  },
  {
    up: migration_20261031_034818_add_access_code.up,
    down: migration_20261031_034818_add_access_code.down,
    name: '20261031_034818_add_access_code'
  },
];
