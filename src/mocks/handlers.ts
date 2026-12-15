import type { RequestHandler } from 'msw';
import { authAndUsersHandlers } from './handlers/authAndUsers';
import { dashboardHandlers } from './handlers/dashboard';
import { machinesHandlers } from './handlers/machines';
import { projectsHandlers } from './handlers/projects';
import { teamHandlers } from './handlers/team';
import { allocationsHandlers } from './handlers/allocations';
import { maintenancesHandlers } from './handlers/maintenances';
import { financialHandlers } from './handlers/financial';
import { documentsHandlers } from './handlers/documents';

export const handlers: RequestHandler[] = [
  ...authAndUsersHandlers,
  ...dashboardHandlers,
  ...machinesHandlers,
  ...projectsHandlers,
  ...teamHandlers,
  ...allocationsHandlers,
  ...maintenancesHandlers,
  ...financialHandlers,
  ...documentsHandlers,
];
