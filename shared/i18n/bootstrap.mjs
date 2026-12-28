import { workspaceMessages, workspacePatterns } from './workspace-messages.mjs';
import { restorePacks, installBrowserI18n, registerCatalog, registerSourcePatterns } from "./browser-runtime.mjs?v=4";
import { deDEMessages } from "./messages-de-DE.mjs?v=4";
import { enGBMessages, enGBSourcePatterns } from "./messages-en-GB.mjs?v=4";
import { enGBCrewMessages, enGBCrewSourcePatterns } from "./extensions-en-GB-crew.mjs?v=4";

registerCatalog("de-DE", deDEMessages);
registerCatalog("en-GB", enGBMessages);
registerCatalog("en-GB", enGBCrewMessages);
registerSourcePatterns("en-GB", enGBSourcePatterns);
registerSourcePatterns("en-GB", enGBCrewSourcePatterns);

registerCatalog("en-GB", workspaceMessages);
registerSourcePatterns("en-GB", workspacePatterns);

export const gradeCrewI18n = installBrowserI18n({
  defaultLocale: "de-DE",
});

if (globalThis.document) void restorePacks();
