// RIAA artist searches for all Current 50 names and a full TurnTable register comparison, 22 December 2026.
// Left out on purpose: Tyla Yaweh (a different artist from Tyla) and RIAA Latin "Platino" awards for Bubalu,
// Dai Dai and Santa, which use a lower threshold than the standard Platinum shown here.
(function refreshCertificationChecks(){
  const state=window.AFRI_EMBEDDED_STATE;
  if(!state)return;
  const checkedAt='2026-12-22T15:00:00.000Z';
  const ledger=state.certifications||(state.certifications={});
  // [title, credited artist, format, multiplier (0 is Gold), date of the level shown]
  const riaa={
    'wizkid':[['One Dance','Drake feat. Wizkid & Kyla','song',15,'2026-10-23'],['Essence (feat. Tems)','Wizkid feat. Tems','song',5,'2025-06-02'],['Ginger','Wizkid feat. Burna Boy','song',0,'2024-11-22'],['Joro','Wizkid','song',0,'2024-11-22'],['Call Me Every Day','Chris Brown feat. Wizkid','song',1,'2024-11-12'],['Soco','StarBoy feat. Terri, Spotless, Ceeza Milli & Wizkid','song',0,'2024-09-19'],['Mood','Wizkid feat. BNXN','song',0,'2024-05-09'],['Come Closer','Wizkid feat. Drake','song',1,'2023-05-08'],['Made In Lagos','Wizkid','album',0,'2022-08-25'],['Brown Skin Girl','Beyoncé, Blue Ivy, SAINt JHN & Wizkid','song',0,'2022-08-08']],
    'rema':[['Calm Down (with Selena Gomez)','Rema','song',5,'2024-09-27'],['Rave & Roses Ultra','Rema','album',0,'2023-12-15']],
    'asake':[['Bandana','Fireboy DML & Asake','song',0,'2025-11-07']],
    'burna-boy':[['Alone','Burna Boy','song',0,'2026-01-22'],['City Boys','Burna Boy','song',0,'2025-10-29'],['Ginger','Wizkid feat. Burna Boy','song',0,'2024-11-22'],['Location','Dave feat. Burna Boy','song',0,'2024-07-23'],['Last Last','Burna Boy','song',1,'2023-03-07'],['Ye','Burna Boy','song',1,'2023-01-26'],['On The Low','Burna Boy','song',0,'2022-04-26']],
    'tems':[['Wait For U','Future feat. Drake & Tems','song',11,'2026-07-16'],['Essence','Wizkid feat. Tems','song',5,'2025-06-02'],['Found (feat. Brent Faiyaz)','Tems feat. Brent Faiyaz','song',0,'2025-02-07'],['Me & U','Tems','song',0,'2025-02-07'],['Higher','Tems','song',1,'2025-02-07'],['Free Mind','Tems','song',2,'2025-02-07'],['Move','Beyoncé feat. Grace Jones & Tems','song',0,'2024-12-17']],
    'bnxn':[['Finesse','Pheelz & BNXN','song',0,'2025-02-03'],['Mood','Wizkid feat. BNXN','song',0,'2024-05-09']],
    'davido':[['Blow My Mind','Davido & Chris Brown','song',0,'2025-07-16'],['Unavailable','Davido feat. Musa Keys','song',0,'2024-09-20'],['Fall','Davido','song',1,'2023-01-19'],['If','Davido','song',0,'2021-02-12']],
    'omah-lay':[['soso','Omah Lay','song',0,'2025-09-09']],
    'ayra-starr':[['Rush','Ayra Starr','song',1,'2026-11-05']],
    'kizz-daniel':[['Buga (Lo Lo Lo)','Kizz Daniel & Tekno','song',0,'2025-11-07']],
    'tekno':[['Buga (Lo Lo Lo)','Kizz Daniel & Tekno','song',0,'2025-11-07']],
    'victony':[['Soweto','Victony & Tempoe','song',0,'2025-09-15']],
    'fireboy-dml':[['Bandana','Fireboy DML & Asake','song',0,'2025-11-07'],['Peru','Fireboy DML','song',1,'2023-02-16']],
    'tyla':[['Water','Tyla','song',4,'2026-07-29'],['Push 2 Start','Tyla','song',1,'2026-07-29'],['ART','Tyla','song',0,'2026-07-29'],['Chanel','Tyla','song',0,'2026-04-22'],['Jump','Tyla, Gunna & Skillibeng','song',0,'2025-07-29'],['Truth or Dare','Tyla','song',0,'2024-12-09'],['TYLA','Tyla','album',0,'2024-11-29']],
    'moliy':[['Shake It to the Max (Fly) (Remix)','MOLIY, Shenseea, Skillibeng & Silent Addy','song',0,'2026-02-23'],['Sad Girlz Luv Money','Amaarae feat. Kali Uchis & MOLIY','song',1,'2024-05-06']],
    'amaarae':[['Sad Girlz Luv Money','Amaarae feat. Kali Uchis & MOLIY','song',1,'2024-05-06']],
    'ckay':[['Love Nwantiti (Ah Ah Ah)','CKay','song',8,'2024-03-27']],
    'oxlade':[['Ku Lo Sa','Oxlade','song',0,'2024-09-20']],
    'shatta-wale':[['Already','Beyoncé, Shatta Wale & Major Lazer','song',0,'2022-08-08']]
  };
  const search={'fireboy-dml':'fireboy dml'};
  let added=0,changed=0;
  for(const [slug,awards] of Object.entries(riaa)){
    const records=ledger[slug]||(ledger[slug]=[]);
    // The RIAA lists this album only under its Ultra title; the older undated row was the same award.
    const ultra=slug==='rema'&&records.find(r=>r.authority==='RIAA'&&r.title==='Rave & Roses');
    if(ultra)ultra.title='Rave & Roses Ultra';
    for(const [title,creditedArtist,format,level,certificationDate] of awards){
      const record={title,creditedArtist,format,tier:level===0?'Gold':level===1?'Platinum':'Multi-Platinum',multiplier:level||1,market:'United States',authority:'RIAA',certificationDate,sourceUrl:'https://www.riaa.com/gold-platinum/?tab_active=default-award&se='+encodeURIComponent(search[slug]||slug.replace(/-/g,' '))+'#search_section',lastVerifiedAt:checkedAt};
      const match=records.find(r=>r.authority==='RIAA'&&r.format===format&&r.title.toLowerCase()===title.toLowerCase());
      if(!match){records.push(record);added++;continue;}
      if(match.multiplier!==record.multiplier||match.tier!==record.tier||match.certificationDate!==certificationDate)changed++;
      Object.assign(match,record);
    }
  }
  for(const records of Object.values(ledger))for(const record of records)
    if(record.authority==='TurnTable Charts'&&record.market==='Nigeria')record.lastVerifiedAt=checkedAt;
  state.meta.certificationsCheckedAt=checkedAt;
  state.meta.certificationsLastAttemptAt=checkedAt;
  state.meta.certificationProviderChecks={
    ...(state.meta.certificationProviderChecks||{}),
    'TurnTable Charts':{checkedAt,status:'revalidated',newMatches:0,note:'All 500 register entries compared on 22 Dec. Every ledger record matches and none is missing. The latest listed certification date remains 6 Feb 2026.'},
    'RIAA':{checkedAt,status:'artist_searches_checked',newMatches:added,updated:changed,note:'All Current 50 names searched on 22 Dec. Standard awards are listed, including features; Latin Platino awards use a different threshold and are not shown.'}
  };
})();
