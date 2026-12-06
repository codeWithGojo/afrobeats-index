// Refresh visible certification registers while keeping each issue date intact.
(function refreshCertificationChecks(){
  const state=window.AFRI_EMBEDDED_STATE;
  if(!state)return;
  const checkedAt='2026-12-02T14:44:29.000Z';
  const turnTableUrl='https://www.turntablecharts.com/certification';
  const musicCanadaUrl='https://musiccanada.com/gold-platinum/';
  const ledger=state.certifications||(state.certifications={});
  for(const records of Object.values(ledger))for(const record of records){
    if(record.authority==='TurnTable Charts'&&record.market==='Nigeria'){
      record.lastVerifiedAt=checkedAt;
      record.sourceUrl=turnTableUrl;
    }
    if(record.authority==='Music Canada'&&record.market==='Canada'){
      record.lastVerifiedAt=checkedAt;
      record.sourceUrl=musicCanadaUrl;
    }
  }
  state.meta.certificationsCheckedAt=checkedAt;
  state.meta.certificationsLastAttemptAt=checkedAt;
  state.meta.certificationProviderChecks={
    ...(state.meta.certificationProviderChecks||{}),
    'TurnTable Charts':{
      checkedAt,status:'revalidated',
      note:'Current register checked; its latest listed certification date remains 6 Feb 2026.'
    },
    'RIAA':{
      checkedAt,status:'most_recent_rows_checked',
      note:'The Most Recent panel includes entries through 1 Dec 2026; no Current 50 or All-Time artist appears in the displayed latest rows. Historical roster records were not changed.'
    },
    'Music Canada':{
      checkedAt,status:'recent_rows_checked',newMatches:0,
      note:'Current register checked. The latest displayed matches for Afri Index artists remain Wizkid’s Brown Skin Girl and Joro rows dated 23 Nov, with other retained matches dated 19–20 Nov.'
    }
  };
})();
