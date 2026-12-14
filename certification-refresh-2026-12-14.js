// Recheck the live TurnTable and Music Canada registers. Keep their award dates
// distinct from this verification timestamp and leave inaccessible authorities dated.
(function refreshCertificationChecks(){
  const state=window.AFRI_EMBEDDED_STATE;
  if(!state)return;
  const checkedAt='2026-12-14T16:50:54.000Z';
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
      if(record.title==='Joro'){
        record.tier='Platinum';
        record.multiplier=1;
        record.certificationDate='2026-11-23';
      }
      if(record.title==='Fever')record.certificationDate='2026-11-20';
    }
  }
  state.meta.certificationsCheckedAt=checkedAt;
  state.meta.certificationsLastAttemptAt=checkedAt;
  state.meta.certificationProviderChecks={
    ...(state.meta.certificationProviderChecks||{}),
    'TurnTable Charts':{
      checkedAt,status:'revalidated',
      note:'Official register rechecked on 14 Dec. Its latest listed certification eligibility date remains 6 Feb 2026.'
    },
    'Music Canada':{
      checkedAt,status:'recent_rows_checked',newMatches:0,
      note:'Official artist registers rechecked on 14 Dec. Latest matched dates are 23 Nov for Joro and Brown Skin Girl and 20 Nov for other current Wizkid/Burna Boy matches.'
    }
  };
})();
