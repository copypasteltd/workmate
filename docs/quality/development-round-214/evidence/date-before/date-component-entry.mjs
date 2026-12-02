import {createElement} from '../../workmate/admin/node_modules/react/index.js';
import {renderToStaticMarkup} from '../../workmate/admin/node_modules/react-dom/server.node.js';
import {DateText} from '../../workmate/admin/src/ui.tsx';
const iso='2026-01-01T16:30:00Z';
console.log(JSON.stringify({process_timezone:process.env.TZ,effective_timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,iso,component_html:renderToStaticMarkup(createElement(DateText,{value:iso})),business_HK:new Date(iso).toLocaleString('en-HK',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Hong_Kong'})}));
