/* The site's public address. Change it here only: the build, the API and the browser all read this file.
   Browser: load before any script that builds share links, then use AfriSite.SITE_URL. Node: require('./site-url.js'). */
(function(){
 const SITE_URL='https://www.afriindex.ng';
 const site={SITE_URL,SITE_HOST:new URL(SITE_URL).host,
  // The address before the move. Requests from pages still open there are accepted.
  LEGACY_SITE_URL:'https://afrobeats-index.vercel.app',
  // Calendar event IDs, not links. They must never change, or saved reminders are duplicated.
  CALENDAR_UID_HOST:'afrobeats-index.vercel.app'};
 globalThis.AfriSite=site;
 if(typeof module==='object'&&module.exports)module.exports=site;
})();
