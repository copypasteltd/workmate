import { createElement } from '../../workmate/admin/node_modules/react/index.js';
import { createRoot } from '../../workmate/admin/node_modules/react-dom/client.js';
import { MemoryRouter } from '../../workmate/admin/node_modules/react-router-dom/dist/index.mjs';
import { Preferences } from '../../workmate/admin/src/ui';
import { AdminUsageReports } from '../../workmate/admin/src/usage-reports';
import '../../workmate/admin/src/style.css';
import '../../workmate/admin/src/admin.css';
const query = new URLSearchParams({ period_from:'2026-01-01T16:00:00.000Z', period_to:'2026-01-02T16:00:00.000Z', time_basis:'ledger_posted_at', report_id:'synthetic-report-214', view:'day' });
createRoot(document.getElementById('root')!).render(createElement(Preferences,null,createElement(MemoryRouter,{initialEntries:['/usage?'+query]},createElement(AdminUsageReports,{access:{has:()=>false}}))));
