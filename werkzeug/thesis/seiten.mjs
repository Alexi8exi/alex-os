// Seitenumbruch für Druckansicht und PDF (Paged.js, MIT), wird zu thesis/paged.js. Geladen wird das erst, wenn die Druckansicht öffnet.
// Direkt aus den Quellen gebündelt, ohne die Polyfills im fertigen Paket.
import { Previewer, Handler, registerHandlers } from './node_modules/pagedjs/src/index.js';

globalThis.TCPaged = { Previewer, Handler, registerHandlers };
