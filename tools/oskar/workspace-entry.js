// Shares the workspace session. A pending import always checks the current account again.
let oskarAdminEntry, oskarAdminLoading;
function oskarAdminScope() {
  if (appEnvironment !== 'staging' || location.origin !== 'https://gradecrew-staging-2026.web.app' ||
      !state.user?.uid || !isAdmin() || guestTourRepo || extendedPreview ||
      document.body.classList.contains('gcOnlinePupilMode') || !$('studentView')?.classList.contains('hidden') ||
      new URLSearchParams(location.search).has('test')) return null;
  return {uid:state.user.uid,epoch:authStateGeneration};
}
function syncOskarAdmin() {
  if (oskarAdminEntry) return oskarAdminEntry.refresh();
  if (oskarAdminLoading || !oskarAdminScope()) return;
  oskarAdminLoading = import('./oskar-admin.mjs')
    .then(({installOskar}) => {
      if (oskarAdminScope()) oskarAdminEntry = installOskar({document,getScope:oskarAdminScope});
    })
    .catch(() => console.warn('Oskars Kreativlabor konnte nicht geladen werden.'))
    .finally(() => { oskarAdminLoading = null; });
}
