import { createElement } from '../../workmate/admin/node_modules/react/index.js';
import { createRoot } from '../../workmate/admin/node_modules/react-dom/client.js';
import { MemoryRouter } from '../../workmate/admin/node_modules/react-router-dom/dist/index.mjs';
import { Preferences } from '../../workmate/admin/src/ui';
import { OperationalReadiness } from '../../workmate/admin/src/operational-readiness';
import '../../workmate/admin/src/style.css';
import '../../workmate/admin/src/admin.css';
createRoot(document.getElementById('root')!).render(createElement(Preferences,null,createElement(MemoryRouter,null,createElement(OperationalReadiness))));
