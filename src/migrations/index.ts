import * as migration_20261029_040346_initial from './20261029_040346_initial';
import * as migration_20261031_034818_add_access_code from './20261031_034818_add_access_code';
import * as migration_20261102_083618_allow_video_deletion from './20261102_083618_allow_video_deletion';
import * as migration_20261103_063637_login_lockout from './20261103_063637_login_lockout';
import * as migration_20261201_040008_multi_school from './20261201_040008_multi_school';

export const migrations = [
  {
    up: migration_20261029_040346_initial.up,
    down: migration_20261029_040346_initial.down,
    name: '20261029_040346_initial',
  },
  {
    up: migration_20261031_034818_add_access_code.up,
    down: migration_20261031_034818_add_access_code.down,
    name: '20261031_034818_add_access_code',
  },
  {
    up: migration_20261102_083618_allow_video_deletion.up,
    down: migration_20261102_083618_allow_video_deletion.down,
    name: '20261102_083618_allow_video_deletion',
  },
  {
    up: migration_20261103_063637_login_lockout.up,
    down: migration_20261103_063637_login_lockout.down,
    name: '20261103_063637_login_lockout',
  },
  {
    up: migration_20261201_040008_multi_school.up,
    down: migration_20261201_040008_multi_school.down,
    name: '20261201_040008_multi_school'
  },
];
